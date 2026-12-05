import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@baseunicorn/core/db";
import { hasTestDb, resetDb } from "./db";
import { deps, makeBrand, makeTask } from "./fixtures";
import { ScriptedModel, say } from "../src/model";
import { enqueue } from "../src/queue";
import { MAX_REQUEUES, RETRY_AFTER_MS } from "../src/recover";
import { tick } from "../src/triggers";
import { workOnce } from "../src/worker";

const later = (k = 1) => new Date(Date.now() + k * (RETRY_AFTER_MS + 60_000));
const caps = { catchUp: false };
const runJobs = (taskId: string) => db().job.findMany({ where: { kind: "run_task", payload: { path: ["taskId"], equals: taskId } }, orderBy: { createdAt: "asc" } });
/** What queue.fail() leaves behind once a job used up its attempts. */
const failedJob = (taskId: string, payload: Record<string, unknown> = {}) =>
  db().job.create({ data: { kind: "run_task", payload: { taskId, ...payload }, status: "failed", attempts: 5, lastError: "Error: Cannot find company/\n    at stack" } });

describe.skipIf(!hasTestDb)("stranded task recovery", () => {
  beforeEach(resetDb);

  it("a task whose run_task job failed for good is re-queued by tick and then runs to done", async () => {
    const { brand, agents } = await makeBrand();
    const task = await makeTask(brand.id, agents["cx-lead"].id);
    await failedJob(task.id);

    // Too soon after the failure: left alone.
    expect((await tick({ now: new Date(), caps, enqueue })).recovered).toEqual({ requeued: 0, gaveUp: 0 });

    expect((await tick({ now: later(), caps, enqueue })).recovered).toEqual({ requeued: 1, gaveUp: 0 });
    const queued = (await runJobs(task.id)).filter((j) => j.status === "queued");
    expect(queued).toHaveLength(1);
    expect(queued[0]).toMatchObject({ dedupeKey: `run_task:${task.id}`, payload: { taskId: task.id, recovered: true } });
    // A second tick while the job is queued adds nothing.
    expect((await tick({ now: later(), caps, enqueue })).recovered).toEqual({ requeued: 0, gaveUp: 0 });

    const { d } = deps(new ScriptedModel([say("Handled.")]), { enqueue });
    while (await workOnce("w", d));
    expect(await db().task.findUniqueOrThrow({ where: { id: task.id } })).toMatchObject({ status: "done", result: "Handled." });
    expect((await tick({ now: later(2), caps, enqueue })).recovered).toEqual({ requeued: 0, gaveUp: 0 });
  });

  it("leaves alone tasks with a live job, a parked or leased run, a recent change or a switched-off agent", async () => {
    const { brand, agents } = await makeBrand();
    const now = later();
    const a = agents["cx-lead"].id;
    const withJob = await makeTask(brand.id, a, "queued job");
    await enqueue({ kind: "run_task", payload: { taskId: withJob.id }, dedupeKey: `run_task:${withJob.id}`, runAt: later(5) });
    const parked = await makeTask(brand.id, a, "waiting for founder");
    await db().run.create({ data: { taskId: parked.id, agentId: a, status: "waiting_approval" } });
    const leased = await makeTask(brand.id, a, "being driven", { status: "running" });
    await db().run.create({ data: { taskId: leased.id, agentId: a, status: "running", leaseUntil: new Date(now.getTime() + 60_000) } });
    const off = await makeTask(brand.id, agents["inventory-planner"].id, "agent off");
    await db().agent.update({ where: { id: agents["inventory-planner"].id }, data: { enabled: false } });
    const blocked = await makeTask(brand.id, a, "already blocked", { status: "blocked" });
    for (const t of [parked, leased, off, blocked]) await failedJob(t.id);

    // A run left `running` with no lease (its worker died, the job failed) is stranded too.
    const orphan = await makeTask(brand.id, a, "orphaned run", { status: "running" });
    await db().run.create({ data: { taskId: orphan.id, agentId: a, status: "running" } });

    expect((await tick({ now, caps, enqueue })).recovered).toEqual({ requeued: 1, gaveUp: 0 });
    expect(await db().job.count({ where: { status: "queued", kind: "run_task" } })).toBe(2);
    expect((await runJobs(orphan.id)).map((j) => j.status)).toEqual(["queued"]);
  });

  it(`stops after ${MAX_REQUEUES} re-queues: blocks the task and tells the founder`, async () => {
    const { brand, agents } = await makeBrand();
    const task = await makeTask(brand.id, agents["cx-lead"].id);
    await failedJob(task.id);
    for (let k = 1; k <= MAX_REQUEUES; k++) {
      expect((await tick({ now: later(k), caps, enqueue })).recovered).toEqual({ requeued: 1, gaveUp: 0 });
      // The re-queued job fails for good again.
      await db().job.updateMany({ where: { dedupeKey: `run_task:${task.id}` }, data: { status: "failed", dedupeKey: null, lastError: "Error: model outage" } });
    }
    expect((await tick({ now: later(MAX_REQUEUES + 1), caps, enqueue })).recovered).toEqual({ requeued: 0, gaveUp: 1 });
    expect((await db().task.findUniqueOrThrow({ where: { id: task.id } })).status).toBe("blocked");
    const comments = await db().taskComment.findMany({ where: { taskId: task.id } });
    expect(comments).toHaveLength(1);
    expect(comments[0]).toMatchObject({ author: "system" });
    expect(comments[0].body).toContain("Stopped retrying");
    expect(comments[0].body).toContain("model outage");
    expect((await tick({ now: later(MAX_REQUEUES + 2), caps, enqueue })).recovered).toEqual({ requeued: 0, gaveUp: 0 });
    expect(await runJobs(task.id)).toHaveLength(MAX_REQUEUES + 1);
  });
});
