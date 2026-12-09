/**
 * Launch S3: the workflow runner, W10 and W01 against Postgres.
 * Acceptance: a run survives a worker restart; W01 contains only snapshot numbers; one brief per slot.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@baseunicorn/core/db";
import type { Notice } from "@baseunicorn/core/notify";
import { RUN_PACK_V1 } from "@baseunicorn/core/workflow-catalog";
import { CARDS } from "@baseunicorn/core/workflows";
import { numbersIn } from "@baseunicorn/core/workflows/brief-morning/compose";
import { KIND_TEMPLATE, TEMPLATES } from "@baseunicorn/connectors/whatsapp";
import { hasTestDb, resetDb } from "./db";
import { say, ScriptedModel } from "../src/model";
import { claim, releaseStale, STALE_LOCK_MS } from "../src/queue";
import { tick } from "../src/triggers";
import { workOnce } from "../src/worker";
import { RUNNERS, runWorkflow, startWorkflow, type WorkflowSteps } from "../src/workflows";
import { scheduleWorkflows } from "../src/workflows/schedule";
import { runWorkflowNow, saveWorkflowSetting } from "../src/workflows/settings";

const NOW = new Date("2026-12-10T02:35:00Z"); // 08:05 IST, five minutes after the brief slot
const SLOT = "2026-12-10T02:30:00.000Z";

async function seed(opts: { shopify?: boolean } = {}) {
  const ws = await db().workspace.create({ data: { name: "WS" } });
  const user = await db().user.create({ data: { email: "founder@example.test" } });
  await db().membership.create({ data: { workspaceId: ws.id, userId: user.id, role: "owner" } });
  const brand = await db().brand.create({
    data: { workspaceId: ws.id, name: "Vitalo", country: "IN", category: "supplements", currency: "INR", timezone: "Asia/Kolkata", profile: { ops: { shippingPerOrderMinor: 6000, packagingPerOrderMinor: 1500, paymentFeeBps: 200 } } },
  });
  if (opts.shopify !== false) await db().integration.create({ data: { brandId: brand.id, key: "shopify", ciphertext: "x", lastSyncAt: new Date("2026-12-10T02:00:00Z") } });
  // Two orders on 9 Dec (IST). A: prepaid, two SKUs. B: COD, a real courier cost.
  const order = (n: string, pay: "prepaid" | "cod", total: number, tax: number, lines: { sku: string; q: number; p: number }[]) =>
    db().order.create({
      data: {
        brandId: brand.id, source: "shopify", externalId: n, number: n, status: "open", paymentMethod: pay, currency: "INR", totalMinor: total, taxMinor: tax, placedAt: new Date("2026-12-09T06:00:00Z"),
        lines: { create: lines.map((l, i) => ({ brandId: brand.id, source: "shopify", externalId: `${n}-${i}`, sku: l.sku, quantity: l.q, priceMinor: l.p })) },
      },
    });
  await order("A", "prepaid", 118000, 18000, [{ sku: "SKU-A", q: 2, p: 40000 }, { sku: "SKU-B", q: 1, p: 20000 }]);
  const b = await order("B", "cod", 23600, 3600, [{ sku: "SKU-A", q: 1, p: 20000 }]);
  await db().shipment.create({ data: { brandId: brand.id, source: "shopify", externalId: "s-B", orderId: b.id, status: "delivered", costMinor: 7000 } });
  await db().costComponent.createMany({ data: [
    { brandId: brand.id, sku: "SKU-A", kind: "cogs", amountMinor: 15000, currency: "INR", effectiveFrom: new Date("2000-01-01"), confidence: "verified", source: "test", createdBy: "test" },
    { brandId: brand.id, sku: "SKU-B", kind: "cogs", amountMinor: 6000, currency: "INR", effectiveFrom: new Date("2000-01-01"), confidence: "estimated", source: "test", createdBy: "test" },
  ] });
  return { ws, user, brand };
}

const queueAll = () => {
  const jobs: { kind: string; payload?: Record<string, unknown> }[] = [];
  return { jobs, enqueue: async (j: { kind: string; payload?: Record<string, unknown> }) => (jobs.push(j), true) };
};

describe.skipIf(!hasTestDb)("workflow runner (launch S3)", () => {
  beforeEach(resetDb);

  it("every catalogue step of a built workflow has code, and every card matches a catalogue entry", () => {
    for (const c of CARDS) {
      const def = RUN_PACK_V1.find((w) => w.key === c.key);
      expect(def, c.key).toBeTruthy();
      for (const s of def!.steps) expect(RUNNERS[c.key]?.[s.key], `${c.key}.${s.key}`).toBeTypeOf("function");
      // The WhatsApp template it tells the founder with exists in the registry.
      if (c.tell.message) expect(TEMPLATES[KIND_TEMPLATE[c.tell.message]], c.key).toBeTruthy();
    }
  });

  it("W10 writes yesterday's snapshot with SKU × channel rows that add up to the brand total", async () => {
    const { brand } = await seed();
    const { runId } = await startWorkflow({ brandId: brand.id, key: "finance.daily-pnl", dedupeKey: "t1", trigger: { kind: "manual" } }, queueAll().enqueue);
    const run = await runWorkflow(runId, RUNNERS, { now: () => NOW });
    expect(run!.state).toBe("succeeded");
    const snap = (await db().kpiSnapshot.findUniqueOrThrow({ where: { brandId_period: { brandId: brand.id, period: "2026-12-09" } } })).data as { cm2: number; revenue: number; breakdown: { rows: { sku: string; cm2Minor: number; revenueMinor: number; status: { cm1: string } }[] } };
    // Hand-calculated as in the core fixture day-mixed.json (orders A and B), but this brand has no COD fee:
    // A = 100000 − 36000 − 6000 − 1500 − 2360 = 54140; B = 20000 − 15000 − 7000 − 1500 − 0 = −3500.
    expect(snap.revenue).toBe(120000);
    expect(snap.cm2).toBe(50640);
    expect(snap.breakdown.rows.reduce((s, r) => s + r.cm2Minor, 0)).toBe(snap.cm2);
    expect(snap.breakdown.rows.find((r) => r.sku === "SKU-B")!.status.cm1).toBe("estimated");
    expect(await db().outcomeLedger.count({ where: { workflowRunId: runId, kind: "snapshot_written" } })).toBe(1);
  });

  it("a run survives a worker restart: finished steps are not repeated, the brief goes out once", async () => {
    const { brand } = await seed();
    await runWorkflow((await startWorkflow({ brandId: brand.id, key: "finance.daily-pnl", dedupeKey: "pnl", trigger: { kind: "manual" } }, queueAll().enqueue)).runId, RUNNERS, { now: () => NOW });
    await db().job.deleteMany();

    expect(await scheduleWorkflows(NOW, {})).toEqual({ started: 1 });
    expect(await scheduleWorkflows(NOW, {})).toEqual({ started: 0 }); // one run per slot
    const run = await db().workflowRun.findFirstOrThrow({ where: { workflowKey: "brief.morning" } });
    expect(run.dedupeKey).toBe(`brief.morning:${brand.id}:${SLOT}`);

    // Worker 1 claims the job and dies during "deliver" (its promise never settles; the process is gone).
    const model = new ScriptedModel([say("Reorder SKU-A before the weekend.")]);
    const job = (await claim("worker-1", NOW))!;
    expect(job.kind).toBe("run_workflow");
    const dying: Record<string, WorkflowSteps> = { ...RUNNERS, "brief.morning": { ...RUNNERS["brief.morning"], deliver: () => new Promise(() => {}) } };
    void runWorkflow(String(job.payload.runId), dying, { model, now: () => NOW });
    await expect.poll(async () => ((await db().workflowRun.findUniqueOrThrow({ where: { id: run.id } })).steps as { key: string; state: string }[]).map((s) => `${s.key}:${s.state}`), { timeout: 5000 }).toEqual(["snapshot:succeeded", "write_brief:succeeded", "deliver:running"]);

    // Restart: the lock goes stale, a new worker picks the job up and finishes from "deliver".
    const later = new Date(NOW.getTime() + STALE_LOCK_MS + 1000);
    expect(await releaseStale(later)).toBe(1);
    const sent: Notice[] = [];
    const model2 = new ScriptedModel([]);
    expect(await workOnce("worker-2", { model: model2, now: () => later, notify: async (n) => void sent.push(n) })).toBe(true);

    const done = await db().workflowRun.findUniqueOrThrow({ where: { id: run.id } });
    expect(done.state).toBe("succeeded");
    expect(model.requests).toHaveLength(1);
    expect(model2.requests).toHaveLength(0); // write_brief did not run again
    expect(sent).toHaveLength(1);
    expect(sent[0].body).toContain("Today: Reorder SKU-A before the weekend.");
    expect(await db().outcomeLedger.count({ where: { workflowRunId: run.id, kind: "brief_delivered" } })).toBe(1);
    expect(await db().usageLedger.count({ where: { ref: run.id, kind: "ai" } })).toBe(1);

    // Running the finished run again does nothing.
    await runWorkflow(run.id, RUNNERS, { now: () => later, email: async (n) => void sent.push(n) });
    expect(sent).toHaveLength(1);
  });

  it("eval: the brief carries only snapshot numbers, even when the model invents one", async () => {
    const { brand } = await seed();
    await runWorkflow((await startWorkflow({ brandId: brand.id, key: "finance.daily-pnl", dedupeKey: "pnl", trigger: { kind: "manual" } }, queueAll().enqueue)).runId, RUNNERS, { now: () => NOW });
    const { runId } = await startWorkflow({ brandId: brand.id, key: "brief.morning", dedupeKey: "b", trigger: { kind: "schedule", slot: SLOT } }, queueAll().enqueue);
    const sent: Notice[] = [];
    const run = await runWorkflow(runId, RUNNERS, { model: new ScriptedModel([say("Raise prices 15% to reach ₹9,999 CM2.")]), now: () => NOW, email: async (n) => void sent.push(n) });
    const out = (run!.steps as { key: string; output: { todaySource?: string; summary?: string } }[]).find((s) => s.key === "write_brief")!.output;
    expect(out.todaySource).toBe("fallback");
    const snap = (await db().kpiSnapshot.findUniqueOrThrow({ where: { brandId_period: { brandId: brand.id, period: "2026-12-09" } } })).data as Record<string, number>;
    const allowed = new Set(["9", "2", String(snap.orders), String(Math.round(snap.revenue / 100)), String(Math.round(snap.cm2 / 100)), String(snap.rto_pct)]);
    for (const n of numbersIn(sent[0].body)) expect(allowed.has(n), `${n} in ${sent[0].body}`).toBe(true);
    expect(sent[0].body).toContain("CM2 ₹506 (est.)");
  });

  it("only schedules where the workflow is on, connected and on time; replaces the agent's brief routine", async () => {
    const { brand } = await seed({ shopify: false });
    expect(await scheduleWorkflows(NOW, {})).toEqual({ started: 0 }); // needs a Shopify connection
    await db().integration.create({ data: { brandId: brand.id, key: "shopify", ciphertext: "x" } });
    expect(await scheduleWorkflows(new Date("2026-12-10T07:30:00Z"), {})).toEqual({ started: 0 }); // 13:00 IST: too late
    await db().workflowSetting.create({ data: { brandId: brand.id, workflowKey: "brief.morning", mode: "off", autonomy: "auto" } });
    expect(await scheduleWorkflows(NOW, {})).toEqual({ started: 0 });
    await db().workflowSetting.update({ where: { brandId_workflowKey: { brandId: brand.id, workflowKey: "brief.morning" } }, data: { mode: "on" } });

    await db().agent.create({ data: { brandId: brand.id, slug: "chief-of-staff", name: "CoS", title: "CoS" } });
    await db().trigger.create({ data: { brandId: brand.id, agentSlug: "chief-of-staff", key: "content:chief-of-staff:cron:0 8 * * *", kind: "cron", cron: "0 8 * * *", title: "Morning brief", nextRunAt: new Date(SLOT) } });
    const q = queueAll();
    const r = await tick({ now: NOW, caps: { catchUp: false }, enqueue: q.enqueue });
    expect(r.fired).toBe(0);
    expect(await db().task.count({ where: { brandId: brand.id } })).toBe(0);
    expect(r.workflows).toEqual({ started: 1 });
    expect(q.jobs.filter((j) => j.kind === "run_workflow")).toHaveLength(1);
  });

  it("a failing step is retried from that step, and ends the run on the last attempt", async () => {
    const { brand } = await seed();
    let calls = 0;
    const runners: Record<string, WorkflowSteps> = { "finance.daily-pnl": { snapshot: async () => { calls++; throw new Error("db hiccup"); } } };
    const { runId } = await startWorkflow({ brandId: brand.id, key: "finance.daily-pnl", dedupeKey: "f", trigger: { kind: "manual" } }, queueAll().enqueue);
    await expect(runWorkflow(runId, runners, { now: () => NOW })).rejects.toThrow("db hiccup");
    expect((await db().workflowRun.findUniqueOrThrow({ where: { id: runId } })).state).toBe("failed_retryable");
    await expect(runWorkflow(runId, runners, { now: () => NOW }, { final: true })).rejects.toThrow();
    const row = await db().workflowRun.findUniqueOrThrow({ where: { id: runId } });
    expect(row.state).toBe("failed_terminal");
    expect(calls).toBe(2);
  });

  it("founder controls: W10 can't be switched off, manual runs need a connection, unknown or unbuilt workflows refuse", async () => {
    const { brand } = await seed({ shopify: false });
    await expect(saveWorkflowSetting(brand.id, "finance.daily-pnl", { mode: "off", autonomy: "auto" }, "u")).rejects.toThrow("can't be switched off");
    await expect(saveWorkflowSetting(brand.id, "orders.cod-risk", { mode: "on", autonomy: "auto" }, "u")).rejects.toThrow("isn't built yet");
    await expect(runWorkflowNow(brand.id, "brief.morning", "u", queueAll().enqueue)).rejects.toThrow("Connect shopify first");
    await db().integration.create({ data: { brandId: brand.id, key: "shopify", ciphertext: "x" } });
    expect(await saveWorkflowSetting(brand.id, "brief.morning", { mode: "manual", autonomy: "notify" }, "u")).toEqual({ mode: "manual", autonomy: "notify", clamped: false });
    expect(await scheduleWorkflows(NOW, {})).toEqual({ started: 0 }); // manual: never on the schedule
    const q = queueAll();
    expect((await runWorkflowNow(brand.id, "brief.morning", "u", q.enqueue, NOW)).created).toBe(true);
    expect(q.jobs).toHaveLength(1);
  });
});
