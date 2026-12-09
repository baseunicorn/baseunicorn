/**
 * Postgres job queue (ARCHITECTURE §6.5). One table, claimed with FOR UPDATE SKIP LOCKED so any number of
 * workers in any number of processes can share it. dedupeKey is unique while a job is queued or running.
 */
import { db } from "@baseunicorn/core/db";
import type { Prisma } from "@prisma/client";

export type JobKind = "run_task" | "resume_run" | "sync_connector" | "process_event" | "tick" | "process_webhook" | "run_workflow";
export type Job = { id: string; kind: JobKind; payload: Record<string, unknown>; attempts: number; maxAttempts: number; dedupeKey: string | null };

export const STALE_LOCK_MS = 10 * 60_000;
const BACKOFF_BASE_MS = 5_000;
const BACKOFF_MAX_MS = 10 * 60_000;

export type EnqueueInput = { kind: JobKind; payload?: Record<string, unknown>; dedupeKey?: string; runAt?: Date; priority?: number; maxAttempts?: number };

/** Adds a job. With a dedupeKey that is already queued/running, does nothing and returns false. Pass `tx` to enqueue inside a transaction. */
export async function enqueue(job: EnqueueInput, tx: Prisma.TransactionClient = db()): Promise<boolean> {
  const r = await tx.job.createMany({
    data: [{ kind: job.kind, payload: (job.payload ?? {}) as Prisma.InputJsonValue, dedupeKey: job.dedupeKey, runAt: job.runAt ?? new Date(), priority: job.priority ?? 0, maxAttempts: job.maxAttempts ?? 5 }],
    skipDuplicates: true,
  });
  return r.count === 1;
}

/** Claims the next due job (highest priority, then oldest). Returns null when nothing is due. */
export async function claim(workerId: string, now = new Date()): Promise<Job | null> {
  // Prisma stores DateTime as UTC in "timestamp without time zone"; bind `now` as UTC text so the session timezone never shifts it.
  const t = now.toISOString().replace("T", " ").replace("Z", "");
  const rows = await db().$queryRaw<Job[]>`
    UPDATE "Job" SET status = 'running', "lockedAt" = ${t}::timestamp, "lockedBy" = ${workerId}, attempts = attempts + 1, "updatedAt" = ${t}::timestamp
    WHERE id = (
      SELECT id FROM "Job" WHERE status = 'queued' AND "runAt" <= ${t}::timestamp
      ORDER BY priority DESC, "runAt" ASC
      FOR UPDATE SKIP LOCKED LIMIT 1
    )
    RETURNING id, kind::text AS kind, payload, attempts, "maxAttempts", "dedupeKey"`;
  return rows[0] ?? null;
}

export async function complete(jobId: string) {
  await db().job.update({ where: { id: jobId }, data: { status: "done", dedupeKey: null, lockedAt: null, lockedBy: null } });
}

export const backoffMs = (attempts: number) => Math.min(BACKOFF_BASE_MS * 2 ** Math.max(0, attempts - 1), BACKOFF_MAX_MS);

/** Retries with exponential backoff until maxAttempts, then marks the job failed. */
export async function fail(job: Pick<Job, "id" | "attempts" | "maxAttempts">, error: unknown, now = new Date()) {
  const lastError = (error instanceof Error ? error.stack ?? error.message : String(error)).slice(0, 4000);
  if (job.attempts >= job.maxAttempts) {
    await db().job.update({ where: { id: job.id }, data: { status: "failed", lastError, dedupeKey: null, lockedAt: null, lockedBy: null } });
    return "failed" as const;
  }
  await db().job.update({ where: { id: job.id }, data: { status: "queued", lastError, runAt: new Date(now.getTime() + backoffMs(job.attempts)), lockedAt: null, lockedBy: null } });
  return "retry" as const;
}

/** Puts jobs whose worker died (locked longer than STALE_LOCK_MS) back in the queue. Returns how many. */
export async function releaseStale(now = new Date()) {
  const r = await db().job.updateMany({
    where: { status: "running", lockedAt: { lt: new Date(now.getTime() - STALE_LOCK_MS) } },
    data: { status: "queued", lockedAt: null, lockedBy: null },
  });
  return r.count;
}
