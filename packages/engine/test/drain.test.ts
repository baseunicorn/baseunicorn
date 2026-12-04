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
});
