/**
 * The v1 demo path (BUILD_PLAN Phase 5 acceptance), with a scripted model and the real database:
 * new user → brand with demo data → hire → morning brief from the correct numbers → low stock → reorder proposal
 * → PO approval (digest sent) → approve → run resumes and completes → every step is in Runs.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { personalWorkspace } from "@baseunicorn/core/brand";
import { fileContent } from "@baseunicorn/core/content";
import { db } from "@baseunicorn/core/db";
import { entitlements } from "@baseunicorn/core/plans";
import { registry } from "@baseunicorn/core/tools";
import { hasTestDb, resetDb } from "./db";
import { addMember, CockpitError, createBrand, hireTeam, runTriggerNow, sendDigests, useDemoData } from "../src/cockpit";
import { call, ScriptedModel, say, type Message } from "../src/model";
import { decideApproval, resumeRun, runTask, type EngineDeps } from "../src/loop";
import type { EnqueueInput } from "../src/queue";
import { processEvent, tick } from "../src/triggers";

const content = fileContent();
const NOW = new Date("2026-12-04T02:30:00Z"); // 08:00 IST
const toolResults = (model: ScriptedModel) =>
  model.requests.flatMap((r) => (r.messages as Message[]).flatMap((m) => (Array.isArray(m.content) ? m.content : []))).filter((b) => (b as { type: string }).type === "tool_result") as { content: string }[];

describe.skipIf(!hasTestDb)("cockpit: the v1 demo path", () => {
  beforeEach(resetDb);

  it("demo brand → hire → brief → low stock → PO approval → approve → done", async () => {
    const user = await db().user.create({ data: { email: "founder@example.test" } });
    const ws = await personalWorkspace(user.id);
    const brand = await createBrand(ws.id, { name: "Vitalo", country: "IN", category: "supplements" }, { caps: { billing: false } });
    const jobs: EnqueueInput[] = [];
    const enqueue = async (j: EnqueueInput) => void jobs.push(j);
    const demo = await useDemoData(brand.id, { now: NOW, enqueue });
    expect(demo.events).toContain("inventory.low_cover");

    const hired = await hireTeam(brand.id, "founder", { content, caps: { billing: false }, enqueue, now: NOW });
    expect(hired.hired).toContain("chief-of-staff");
    expect(hired.kickoffTaskId).toBeTruthy();
    expect(jobs.some((j) => j.kind === "run_task" && j.payload?.taskId === hired.kickoffTaskId)).toBe(true);
    expect((await hireTeam(brand.id, "founder", { content, caps: { billing: false }, enqueue, now: NOW })).kickoffTaskId).toBe(hired.kickoffTaskId); // kickoff once

    // Next tick at 08:00 IST: the morning brief routine fires (scheduler sets the slot first, then fires on time)
    await tick({ now: new Date(NOW.getTime() - 60_000), caps: { catchUp: false }, enqueue });
    jobs.length = 0;
    const t = await tick({ now: new Date(NOW.getTime() + 20_000), caps: { catchUp: false }, enqueue, notify: async () => {} });
    expect(t.fired).toBeGreaterThanOrEqual(1);
    const brief = await db().task.findFirstOrThrow({ where: { brandId: brand.id, title: "Morning brief" } });
    expect(jobs).toContainEqual(expect.objectContaining({ kind: "run_task", payload: { taskId: brief.id } }));

    const deps = (model: ScriptedModel): EngineDeps => ({ model, tools: registry, content, enqueue, now: () => NOW, notify: async () => {} });
    const briefModel = new ScriptedModel([call("get_kpis", {}), call("list_approvals", {}), say("Yesterday: revenue …, CM2 …, RTO …")]);
    expect((await runTask(brief.id, deps(briefModel))).status).toBe("done");
    const snap = await db().kpiSnapshot.findUniqueOrThrow({ where: { brandId_period: { brandId: brand.id, period: "2026-12-03" } } });
    const kpis = JSON.parse(toolResults(briefModel)[0].content);
    expect(kpis).toMatchObject({ period: "2026-12-03", revenue: (snap.data as { revenue: number }).revenue, cm2: (snap.data as { cm2: number }).cm2, source: "ops" });

    // Low stock → the inventory planner's reorder check
    const low = await db().event.findFirstOrThrow({ where: { brandId: brand.id, type: "inventory.low_cover" } });
    const [reorder] = await processEvent(low.id, enqueue);
    expect(reorder.title).toBe("Reorder check for WPI-1KG-CHOC");
    const planner = new ScriptedModel([
      call("query_inventory", { low_only: true }),
      call("draft_po", { supplier: "Acme Contract Manufacturing", lines: [{ sku: "WPI-1KG-CHOC", quantity: 400, unit_cost_minor: 115000 }], note: "6 weeks of cover" }),
      say("Drafted PO for 400 units (₹4,60,000)."),
    ]);
    const parked = await runTask(reorder.id, deps(planner));
    expect(parked.status).toBe("waiting_approval");
    const approval = await db().approval.findFirstOrThrow({ where: { taskId: reorder.id } });
    expect(approval).toMatchObject({ tool: "draft_po", amountMinor: 46_000_000, status: "pending" }); // ₹4.6 lakh > ₹25,000 threshold

    // Digest: batched, sent once, to the owner
    const notices: { to?: string; title: string; body: string }[] = [];
    expect((await sendDigests({ now: new Date(NOW.getTime() + 60_000), notify: async (n) => void notices.push(n) })).sent).toBe(0); // still settling
    await sendDigests({ now: new Date(NOW.getTime() + 5 * 60_000), notify: async (n) => void notices.push(n) });
    await sendDigests({ now: new Date(NOW.getTime() + 6 * 60_000), notify: async (n) => void notices.push(n) });
    expect(notices).toHaveLength(1);
    expect(notices[0]).toMatchObject({ to: "founder@example.test", title: "Vitalo: 1 decision waiting for you" });
    expect(notices[0].body).toContain("₹4,60,000");

    // Approve → resume → done; PO drafted; the whole run is recorded
    await decideApproval(approval.id, { decision: "approved", by: "founder@example.test", note: "Go", brandId: brand.id }, { enqueue });
    expect(jobs).toContainEqual(expect.objectContaining({ kind: "resume_run", payload: { runId: approval.runId } }));
    expect((await resumeRun(approval.runId, deps(planner))).status).toBe("done");
    expect(await db().purchaseOrder.findFirstOrThrow({ where: { brandId: brand.id } })).toMatchObject({ totalMinor: 46_000_000, status: "draft" });
    const run = await db().run.findUniqueOrThrow({ where: { id: approval.runId } });
    expect(run.status).toBe("done");
    expect(JSON.stringify(run.messages)).toContain("draft_po");
    expect(await db().task.findUniqueOrThrow({ where: { id: reorder.id } })).toMatchObject({ status: "done", result: "Drafted PO for 400 units (₹4,60,000)." });
  });

  it("run a routine now; plan limits on brands and seats; trial = Growth for 14 days", async () => {
    const ws = await db().workspace.create({ data: { name: "W", plan: "starter" } });
    const brand = await createBrand(ws.id, { name: "One", country: "IN", category: "supplements" }, { caps: { billing: true } });
    await expect(createBrand(ws.id, { name: "Two", country: "IN", category: "supplements" }, { caps: { billing: true } })).rejects.toThrow(CockpitError);
    await db().membership.create({ data: { workspaceId: ws.id, userId: (await db().user.create({ data: { email: "o@example.test" } })).id, role: "owner" } });
    await expect(addMember(ws.id, "two@example.test", "member", { caps: { billing: true } })).rejects.toThrow(/1 seat/);
    await addMember(ws.id, "two@example.test", "member", { caps: { billing: false } });

    const now = new Date("2026-12-04T00:00:00Z");
    expect(entitlements({ plan: "free", trialEndsAt: new Date("2026-12-18T00:00:00Z") }, { billing: true, now })).toMatchObject({ plan: "growth", trial: true, seats: 3, agents: true });
    expect(entitlements({ plan: "free", trialEndsAt: new Date("2026-12-01T00:00:00Z") }, { billing: true, now })).toMatchObject({ plan: "free", trial: false, agents: false });
    expect(entitlements({ plan: "free", trialEndsAt: null }, { billing: false, now })).toMatchObject({ plan: "scale", brands: null });

    await hireTeam(brand.id, "o@example.test", { content, caps: { billing: true }, enqueue: async () => {} });
    const cron = await db().trigger.findFirstOrThrow({ where: { brandId: brand.id, agentSlug: "chief-of-staff", kind: "cron" } });
    const a = await runTriggerNow(brand.id, cron.id, "o@example.test", { now, enqueue: async () => {} });
    const b = await runTriggerNow(brand.id, cron.id, "o@example.test", { now, enqueue: async () => {} });
    expect(b.id).toBe(a.id); // a double click is one task
    expect(a.title).toBe("Morning brief");
  });
});
