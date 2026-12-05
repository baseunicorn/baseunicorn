/**
 * Stranded-task recovery, run from the scheduler tick (DECISIONS 2026-12-05).
 *
 * A task is stranded when it is `todo` or `running`, has an enabled agent, and nothing will ever pick it up again:
 * no queued/running `run_task` job, no run waiting for the founder, and no run currently being driven (lease held).
 * That happens when a `run_task` job fails for good (queue `fail()` after maxAttempts), e.g. a model outage or a deploy
 * mid-run. Recovery re-queues `run_task` (same dedupe key as everywhere else), waits RETRY_AFTER_MS after the last
 * attempt, and after MAX_REQUEUES automatic re-queues in 24 hours blocks the task with a system comment so the founder
 * sees it. `runTask` still enforces its own guards (one active run, maxRunsPerTaskPerDay).
 *
 * This is a cross-brand housekeeping scan (like `releaseStale`); every write is to one task by id.
 */
import { db } from "@baseunicorn/core/db";
import type { EnqueueInput } from "./queue";

/** Wait this long after a task's last run_task job ended (or the task last changed) before re-queueing it. */
export const RETRY_AFTER_MS = 15 * 60_000;
/** Automatic re-queues per task per 24 hours before the engine gives up and asks the founder. */
export const MAX_REQUEUES = 3;
/** Tasks looked at per tick, so one tick stays short. */
export const RECOVER_BATCH = 50;
const DAY_MS = 24 * 60 * 60_000;

type Enqueue = (j: EnqueueInput) => Promise<unknown>;
type Stranded = { id: string; brandId: string; requeues: number; lastError: string | null };

/** Prisma stores DateTime as UTC in "timestamp without time zone": bind as UTC text (same as queue.claim). */
const ts = (d: Date) => d.toISOString().replace("T", " ").replace("Z", "");

export async function findStrandedTasks(now: Date, limit = RECOVER_BATCH): Promise<Stranded[]> {
  const n = ts(now);
  const cutoff = ts(new Date(now.getTime() - RETRY_AFTER_MS));
  const dayAgo = ts(new Date(now.getTime() - DAY_MS));
  return db().$queryRaw<Stranded[]>`
    SELECT t.id, t."brandId",
      (SELECT count(*)::int FROM "Job" j WHERE j.kind = 'run_task' AND j.payload->>'taskId' = t.id
         AND j.payload->>'recovered' = 'true' AND j."createdAt" >= ${dayAgo}::timestamp) AS requeues,
      (SELECT j."lastError" FROM "Job" j WHERE j.kind = 'run_task' AND j.payload->>'taskId' = t.id
         ORDER BY j."updatedAt" DESC LIMIT 1) AS "lastError"
    FROM "Task" t
    JOIN "Agent" a ON a.id = t."agentId" AND a.enabled AND a."brandId" = t."brandId"
    WHERE t.status IN ('todo', 'running')
      AND t."updatedAt" < ${cutoff}::timestamp
      AND NOT EXISTS (
        SELECT 1 FROM "Run" r WHERE r."taskId" = t.id
          AND (r.status = 'waiting_approval' OR (r.status = 'running' AND r."leaseUntil" > ${n}::timestamp)))
      AND NOT EXISTS (
        SELECT 1 FROM "Job" j WHERE j.kind = 'run_task' AND j.payload->>'taskId' = t.id
          AND (j.status IN ('queued', 'running') OR j."updatedAt" >= ${cutoff}::timestamp))
    ORDER BY t."updatedAt" ASC
    LIMIT ${limit}`;
}

/** Re-queues stranded tasks, or blocks them with a comment once MAX_REQUEUES is used up. */
export async function recoverStrandedTasks(now: Date, enqueue: Enqueue) {
  let requeued = 0;
  let gaveUp = 0;
  for (const t of await findStrandedTasks(now)) {
    if (t.requeues >= MAX_REQUEUES) {
      const moved = await db().task.updateMany({ where: { id: t.id, brandId: t.brandId, status: { in: ["todo", "running"] } }, data: { status: "blocked" } });
      if (!moved.count) continue;
      const why = t.lastError?.split("\n")[0]?.slice(0, 300);
      await db().taskComment.create({
        data: {
          taskId: t.id,
          author: "system",
          body: `Stopped retrying: this task could not run after ${MAX_REQUEUES} automatic retries in 24 hours${why ? ` (last error: ${why})` : ""}. Add a comment to try again.`,
        },
      });
      gaveUp++;
    } else {
      await enqueue({ kind: "run_task", payload: { taskId: t.id, recovered: true }, dedupeKey: `run_task:${t.id}` });
      requeued++;
    }
  }
  return { requeued, gaveUp };
}
