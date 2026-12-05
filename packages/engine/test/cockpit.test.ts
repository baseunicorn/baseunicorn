/**
 * The v1 demo path (BUILD_PLAN Phase 5 acceptance), with a scripted model and the real database:
 * new user → brand with demo data → hire → morning brief from the correct numbers → low stock → reorder proposal
 * → PO approval (digest sent) → approve → run resumes and completes → every step is in Runs.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { createBrandFromKit, personalWorkspace, PlanLimitError } from "@baseunicorn/core/brand";
import type { StoredKit } from "@baseunicorn/core/kit/store";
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
  // The last request carries the whole conversation, so every tool result appears exactly once.
  (model.requests.at(-1)!.messages as Message[]).flatMap((m) => (Array.isArray(m.content) ? m.content : [])).filter((b) => (b as { type: string }).type === "tool_result") as { content: string; is_error?: boolean }[];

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
    // Alerts raised by the demo data before the team existed are replayed to it
    const lowEvent = await db().event.findFirstOrThrow({ where: { brandId: brand.id, type: "inventory.low_cover" } });
    expect(jobs).toContainEqual(expect.objectContaining({ kind: "process_event", payload: { eventId: lowEvent.id } }));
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

  it("saving a kit as a brand obeys the plan's brand limit too", async () => {
    const user = await db().user.create({ data: { email: "kits@example.test" } });
    const ws = await personalWorkspace(user.id); // Free plan, no trial outside cloud
    const kit = async (title: string): Promise<StoredKit> => {
      const input = { path: "idea" as const, idea: title, details: "", country: "IN" as const, category: "supplements" as const };
      const row = await db().kit.create({ data: { path: "idea", country: "IN", category: "supplements", title, input, shareSlug: title.replace(/\W/g, "").toLowerCase(), userId: user.id, status: "complete" } });
      return { id: row.id, shareSlug: row.shareSlug, input, title, sections: [], status: "complete", stateless: false, userId: user.id, createdAt: row.createdAt };
    };
    const first = await kit("First kit");
    const b1 = await createBrandFromKit(first, user.id, "One", { billing: true });
    expect((await createBrandFromKit(first, user.id, "One", { billing: true })).id).toBe(b1.id); // same kit again: no new brand
    await expect(createBrandFromKit(await kit("Second kit"), user.id, "Two", { billing: true })).rejects.toThrow(PlanLimitError);
    await expect(createBrand(ws.id, { name: "Three", country: "IN", category: "supplements" }, { caps: { billing: true } })).rejects.toThrow(/free plan runs 1 brand/);
    await createBrandFromKit(await kit("Third kit"), user.id, "Three", { billing: false }); // desktop/self-host: unlimited
    expect(await db().brand.count({ where: { workspaceId: ws.id } })).toBe(2);
  });

  it("run a routine now; plan limits on brands and seats; trial = Growth for 14 days", async () => {
    const ws = await db().workspace.create({ data: { name: "W", plan: "starter" } });
    const brand = await createBrand(ws.id, { name: "One", country: "IN", category: "supplements" }, { caps: { billing: true } });
    await expect(createBrand(ws.id, { name: "Two", country: "IN", category: "supplements" }, { caps: { billing: true } })).rejects.toThrow(CockpitError);
    await db().membership.create({ data: { workspaceId: ws.id, userId: (await db().user.create({ data: { email: "o@example.test" } })).id, role: "owner" } });
    await expect(addMember(ws.id, "two@example.test", "member", { caps: { billing: true } })).rejects.toThrow(/1 seat/);
    await addMember(ws.id, "two@example.test", "member", { caps: { billing: false } });
    // Changing an existing member's role needs no free seat; the owner can never be demoted this way.
    await addMember(ws.id, "two@example.test", "admin", { caps: { billing: true } });
    await expect(addMember(ws.id, "o@example.test", "member", { caps: { billing: true } })).rejects.toThrow(/owns this workspace/);
    expect((await db().membership.findMany({ where: { workspaceId: ws.id }, include: { user: true }, orderBy: { createdAt: "asc" } })).map((m) => [m.user.email, m.role])).toEqual([["o@example.test", "owner"], ["two@example.test", "admin"]]);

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

describe.skipIf(!hasTestDb)("the six v1 ops routines (ARCHITECTURE §7.4) on the demo brand", () => {
  beforeEach(resetDb);

  it("every routine fires from its event or schedule, every tool it names works on demo data, and actions wait for approval", async () => {
    const ws = await db().workspace.create({ data: { name: "W", plan: "starter" } });
    const brand = await createBrand(ws.id, { name: "Vitalo", country: "IN", category: "supplements" }, { caps: { billing: false } });
    const noq = async () => {};
    await useDemoData(brand.id, { now: NOW, enqueue: noq });
    await hireTeam(brand.id, "founder", { content, caps: { billing: true }, enqueue: noq, now: NOW }); // Starter team
    const deps = (model: ScriptedModel): EngineDeps => ({ model, tools: registry, content, enqueue: noq, now: () => NOW, notify: async () => {} });

    const fire = async (type: string) => {
      const ev = await db().event.findFirstOrThrow({ where: { brandId: brand.id, type } });
      return processEvent(ev.id, noq);
    };
    const cronTask = async (agent: string) => {
      const t = await db().trigger.findFirstOrThrow({ where: { brandId: brand.id, agentSlug: agent, kind: "cron" }, orderBy: { cron: "asc" } });
      return runTriggerNow(brand.id, t.id, "founder", { now: NOW, enqueue: noq });
    };
    const run = async (taskId: string, steps: ReturnType<typeof call>[]) => {
      const model = new ScriptedModel([...steps, say("Done.")]);
      const out = await runTask(taskId, deps(model));
      const errors = toolResults(model).filter((r) => r.is_error);
      return { out, errors, results: toolResults(model).map((r) => r.content) };
    };

    // 1. Data analyst 07:30 + Chief of Staff 08:00 morning brief
    const analyst = await run((await cronTask("data-analyst")).id, [call("query_pnl", { days: 1 }), call("query_sales", { group_by: "sku", days: 7 }), call("record_kpis", { period: "2026-12-03", kpis: { revenue: 1, notes: "CHOC low" } })]);
    expect(analyst).toMatchObject({ out: { status: "done" }, errors: [] });
    expect(analyst.results[2]).toContain("kept_from_store_data"); // the agent can't overwrite store numbers
    const brief = await run((await cronTask("chief-of-staff")).id, [call("get_kpis", {}), call("list_approvals", {}), call("query_inventory", { low_only: true })]);
    expect(brief).toMatchObject({ out: { status: "done" }, errors: [] });
    expect(brief.results[2]).toContain("WPI-1KG-CHOC");

    // 2. Inventory planner on inventory.low_cover → PO approval
    const [reorder] = await fire("inventory.low_cover");
    const ip = await run(reorder.id, [call("query_inventory", { low_only: true }), call("query_sales", { group_by: "sku", days: 28 }), call("draft_po", { supplier: "Acme", lines: [{ sku: "WPI-1KG-CHOC", quantity: 400, unit_cost_minor: 115000 }] })]);
    expect(ip.out.status).toBe("waiting_approval");

    // 3. Logistics coordinator on order.ndr_raised (customer message waits) and orders.rto_spike
    const [ndr] = await fire("order.ndr_raised");
    const ndrOrder = ((await db().event.findFirstOrThrow({ where: { brandId: brand.id, type: "order.ndr_raised" } })).payload as { order: string }).order;
    const lc = await run(ndr.id, [call("query_orders", { number: ndrOrder }), call("send_customer_message", { channel: "whatsapp", text: "Hi! Our courier couldn't reach you. Reply with a good time to deliver." })]);
    expect(lc).toMatchObject({ out: { status: "waiting_approval" }, errors: [] });
    const [spike] = await fire("orders.rto_spike");
    const rto = await run(spike.id, [call("query_shipments", { days: 7, only: "rto" })]);
    expect(rto).toMatchObject({ out: { status: "done" }, errors: [] });
    expect(rto.results[0]).toContain("Xpressbees");

    // 4. Support agent on ticket.created (reply waits)
    const [ticket] = await fire("ticket.created");
    const sa = await run(ticket.id, [call("query_tickets", { status: "open", days: 2 }), call("send_customer_message", { channel: "email", text: "Your order ships today; tracking to follow." })]);
    expect(sa).toMatchObject({ out: { status: "waiting_approval" }, errors: [] });

    // 5. Accountant: daily reconciliation + payout.mismatch
    const acct = await run((await cronTask("accountant")).id, [call("query_payouts", { days: 30 }), call("query_pnl", { days: 7 })]);
    expect(acct).toMatchObject({ out: { status: "done" }, errors: [] });
    expect(acct.results[0]).toContain('"gapMinor":124000');
    expect(await fire("payout.mismatch")).toHaveLength(1);

    // 6. Performance marketer on ads.spend_spike / ads.roas_drop (budget change waits)
    const [adSpike] = await fire("ads.spend_spike");
    const pm = await run(adSpike.id, [call("query_ads", { days: 8 }), call("ads_update_budget", { platform: "meta", campaign_id: "meta-prospecting-whey", daily_budget_minor: 900000, reason: "Back to the usual ₹9,000/day" })]);
    expect(pm).toMatchObject({ out: { status: "waiting_approval" }, errors: [] });
    expect(await fire("ads.roas_drop")).toHaveLength(1);

    expect(await db().approval.count({ where: { brandId: brand.id, status: "pending" } })).toBe(4);
  });
});
