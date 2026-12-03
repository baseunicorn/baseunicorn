import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@baseunicorn/core/db";
import { hasTestDb, resetDb } from "./db";
import { deps, effects, makeBrand, resetEffects } from "./fixtures";
import { matches, parseCondition, render } from "../src/condition";
import { call, ScriptedModel, say } from "../src/model";
import { decideApproval } from "../src/loop";
import { emitEvent, nextSlot, processEvent, tick } from "../src/triggers";
import { claim, enqueue, type EnqueueInput } from "../src/queue";
import { workOnce } from "../src/worker";

describe("conditions", () => {
  it("evaluates comparisons joined by and", () => {
    expect(matches({ expr: "days_cover < 14" }, { days_cover: 9 })).toBe(true);
    expect(matches({ expr: "days_cover < 14" }, { days_cover: 20 })).toBe(false);
    expect(matches({ expr: "days_cover < 14" }, {})).toBe(false);
    expect(matches({ expr: 'order.amountMinor > 500000 and channel == "cod"' }, { order: { amountMinor: 600000 }, channel: "cod" })).toBe(true);
    expect(matches(null, { x: 1 })).toBe(true);
    expect(() => parseCondition("days_cover <")).toThrow();
    expect(() => parseCondition("process.exit() == 1")).toThrow();
    expect(render("Reorder {{variant}} ({{missing}})", { variant: "WPI-1KG" })).toBe("Reorder WPI-1KG ({{missing}})");
  });
});

describe.skipIf(!hasTestDb)("events, cron and the worker", () => {
  beforeEach(async () => {
    await resetDb();
    resetEffects();
  });

  it("event trigger: matching events create one task per event × trigger", async () => {
    const { brand } = await makeBrand();
    await db().trigger.create({ data: { brandId: brand.id, agentSlug: "inventory-planner", kind: "event", eventType: "inventory.low_cover", condition: { expr: "days_cover < 14" }, title: "Reorder check for {{variant}}" } });
    const jobs: EnqueueInput[] = [];
    const q = async (j: EnqueueInput) => void jobs.push(j);
    const low = await emitEvent({ brandId: brand.id, type: "inventory.low_cover", source: "shopify", payload: { variant: "WPI-1KG", days_cover: 9 } }, q);
    expect(jobs[0]).toMatchObject({ kind: "process_event", dedupeKey: `process_event:${low.id}` });
    expect((await processEvent(low.id, q)).map((t) => t.title)).toEqual(["Reorder check for WPI-1KG"]);
    expect(await processEvent(low.id, q)).toEqual([]); // replayed event → no duplicate task
    const fine = await emitEvent({ brandId: brand.id, type: "inventory.low_cover", source: "shopify", payload: { variant: "X", days_cover: 40 } }, q);
    expect(await processEvent(fine.id, q)).toEqual([]);
    expect(await db().task.count({ where: { brandId: brand.id } })).toBe(1);
    expect(jobs.filter((j) => j.kind === "run_task")).toHaveLength(1);
  });

  async function dailyBrief(brandId: string, nextRunAt: Date) {
    return db().trigger.create({ data: { brandId, agentSlug: "brand-ceo", kind: "cron", cron: "0 8 * * *", title: "Morning brief", nextRunAt } });
  }
  const noop = async () => {};

  it("cron on time fires once, even if ticked twice", async () => {
    const { brand } = await makeBrand({ timezone: "Asia/Kolkata" });
    const slot = new Date("2026-12-04T02:30:00Z"); // 08:00 IST
    const t = await dailyBrief(brand.id, slot);
    const now = new Date(slot.getTime() + 30_000);
    expect((await tick({ now, caps: { catchUp: false }, enqueue: noop })).fired).toBe(1);
    expect((await tick({ now, caps: { catchUp: false }, enqueue: noop })).fired).toBe(0);
    expect((await db().trigger.findUniqueOrThrow({ where: { id: t.id } })).nextRunAt).toEqual(new Date("2026-12-05T02:30:00Z"));
  });

  it("catch-up (desktop after sleep): three missed days run once; without catch-up they are skipped", async () => {
    const { brand } = await makeBrand({ timezone: "Asia/Kolkata" });
    const now = new Date("2026-12-04T05:00:00Z"); // 10:30 IST, 3 days after the laptop slept
    const a = await dailyBrief(brand.id, new Date("2026-12-01T02:30:00Z"));
    const r1 = await tick({ now, caps: { catchUp: true }, enqueue: noop });
    expect(r1.fired).toBe(1);
    const tasks = await db().task.findMany({ where: { brandId: brand.id } });
    expect(tasks).toHaveLength(1);
    expect(tasks[0].dedupeKey).toBe(`trigger:${a.id}:cron:2026-12-04T02:30:00.000Z`); // the latest missed slot
    expect((await db().trigger.findUniqueOrThrow({ where: { id: a.id } })).nextRunAt).toEqual(new Date("2026-12-05T02:30:00Z"));

    await db().task.deleteMany({});
    const b = await dailyBrief(brand.id, new Date("2026-12-01T02:30:00Z"));
    await db().trigger.update({ where: { id: a.id }, data: { enabled: false } });
    const r2 = await tick({ now, caps: { catchUp: false }, enqueue: noop });
    expect(r2).toMatchObject({ fired: 0, skipped: 1 });
    expect(await db().task.count()).toBe(0);
    expect((await db().trigger.findUniqueOrThrow({ where: { id: b.id } })).nextRunAt).toEqual(new Date("2026-12-05T02:30:00Z"));
  });

  it("initialises nextRunAt for new cron triggers in the brand's timezone", async () => {
    const { brand } = await makeBrand({ timezone: "America/New_York" });
    const t = await db().trigger.create({ data: { brandId: brand.id, agentSlug: "brand-ceo", kind: "cron", cron: "0 8 * * *", title: "Brief" } });
    await tick({ now: new Date("2026-12-04T12:00:00Z"), caps: { catchUp: false }, enqueue: noop });
    expect((await db().trigger.findUniqueOrThrow({ where: { id: t.id } })).nextRunAt).toEqual(new Date("2026-12-04T13:00:00Z"));
    expect(nextSlot("0 8 * * *", "Asia/Kolkata", new Date("2026-12-04T02:30:00Z"))).toEqual(new Date("2026-12-05T02:30:00Z"));
  });

  it("end to end through the real queue: event → task → run → approval → resume → done", async () => {
    const { brand } = await makeBrand();
    await db().trigger.create({ data: { brandId: brand.id, agentSlug: "cx-lead", kind: "event", eventType: "order.refund_requested", title: "Refund request {{order}}" } });
    const model = new ScriptedModel([call("test_refund", { order: "#77", amount: 250 }), say("Refunded #77.")]);
    const { d } = deps(model, { enqueue });
    await emitEvent({ brandId: brand.id, type: "order.refund_requested", source: "test", payload: { order: "#77" } });
    while (await workOnce("w", d)); // process_event → run_task → parks
    const a = await db().approval.findFirstOrThrow({ where: { brandId: brand.id } });
    expect(effects.refunds).toEqual([]);
    await decideApproval(a.id, { decision: "approved", by: "founder" });
    while (await workOnce("w", d)); // resume_run
    expect(effects.refunds).toEqual([250]);
    const task = await db().task.findFirstOrThrow({ where: { brandId: brand.id } });
    expect(task).toMatchObject({ title: "Refund request #77", status: "done", result: "Refunded #77." });
    expect(await claim("w")).toBeNull();
    expect(await db().job.count({ where: { status: "failed" } })).toBe(0);
  });
});
