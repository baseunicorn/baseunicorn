import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@baseunicorn/core/db";
import { hasTestDb, resetDb } from "./db";
import { deps, makeBrand, makeTask } from "./fixtures";
import { ScriptedModel, say } from "../src/model";
import { enqueue } from "../src/queue";
import { drainQueue } from "../src/worker";

describe.skipIf(!hasTestDb)("serverless engine: drainQueue", () => {
  beforeEach(resetDb);

  it("queues the tick, runs every due job (an agent task included) and reports the queue drained", async () => {
    const { brand, agents } = await makeBrand();
    const task = await makeTask(brand.id, agents["ops-lead"].id, "Summarise yesterday");
    await enqueue({ kind: "run_task", payload: { taskId: task.id }, dedupeKey: `run_task:${task.id}` });
    const { d } = deps(new ScriptedModel([say("Done: yesterday was quiet.")]));
    const r = await drainQueue({ deps: { ...d, enqueue }, startBudgetMs: 30_000 });
    expect(r.jobs).toBeGreaterThanOrEqual(2); // the tick + the task
    expect(r.drained).toBe(true);
    expect(await db().task.findUniqueOrThrow({ where: { id: task.id } })).toMatchObject({ status: "done", result: "Done: yesterday was quiet." });
    expect(await db().job.count({ where: { status: { in: ["queued", "running"] } } })).toBe(0);
  });

  it("starts nothing once the time budget is spent, and leaves the work queued for the next call", async () => {
    const { brand, agents } = await makeBrand();
    const task = await makeTask(brand.id, agents["ops-lead"].id);
    await enqueue({ kind: "run_task", payload: { taskId: task.id } });
    const { d } = deps(new ScriptedModel([]));
    const r = await drainQueue({ deps: d, startBudgetMs: 0 });
    expect(r).toMatchObject({ jobs: 0, drained: false });
    expect(await db().job.count({ where: { status: "queued" } })).toBe(2); // the task + the tick
  });

  it("catches up a routine whose slot passed between drains (irregular wake-ups never skip the morning brief)", async () => {
    const { brand } = await makeBrand({ timezone: "Asia/Kolkata" });
    const missed = new Date(Date.now() - 3 * 3_600_000); // three hours ago: far outside the on-time grace
    await db().trigger.create({ data: { brandId: brand.id, agentSlug: "brand-ceo", kind: "cron", cron: "*/30 * * * *", title: "Half-hourly check", nextRunAt: missed } });
    const { d } = deps(new ScriptedModel([say("Checked.")]));
    await drainQueue({ deps: { ...d, enqueue }, startBudgetMs: 30_000 });
    const tasks = await db().task.findMany({ where: { brandId: brand.id, title: "Half-hourly check" } });
    expect(tasks).toHaveLength(1); // the latest missed slot runs once, not every missed slot
  });
});
