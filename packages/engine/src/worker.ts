/**
 * Engine worker: `pnpm engine`. Runs N job loops (caps().workers: 4, or 2 on a laptop) over the Postgres queue,
 * plus a scheduler tick every 60 s. Safe to run in several processes at once.
 */
import os from "node:os";
import { pathToFileURL } from "node:url";
import { db } from "@baseunicorn/core/db";
import { caps, type Capabilities } from "@baseunicorn/core/runtime";
import { reportError, setErrorReporter } from "./errors";
import { processWebhook } from "./inbox";
import { resumeRun, runTask, type EngineDeps } from "./loop";
import { AnthropicModel } from "./model";
import { claim, complete, enqueue, fail, type Job } from "./queue";
import { syncConnector } from "./sync";
import { processEvent, tick } from "./triggers";
import { RUNNERS, runWorkflow } from "./workflows";

export const TICK_MS = 60_000;

type TickCaps = Pick<Capabilities, "catchUp"> & Partial<Pick<Capabilities, "pollEvery" | "webhooks">>;

export async function handleJob(job: Job, deps: EngineDeps, capabilities: TickCaps = caps()) {
  const p = job.payload as Record<string, string>;
  switch (job.kind) {
    case "run_task":
      return runTask(p.taskId, deps);
    case "resume_run":
      return resumeRun(p.runId, deps);
    case "process_event":
      return processEvent(p.eventId, deps.enqueue);
    case "tick":
      return tick({ caps: capabilities, enqueue: deps.enqueue, notify: deps.notify });
    case "process_webhook":
      return processWebhook(p.receiptId, { enqueue: deps.enqueue, now: deps.now?.() });
    case "run_workflow":
      return runWorkflow(p.runId, RUNNERS, { model: deps.model, enqueue: deps.enqueue, now: deps.now, email: deps.notify }, { final: job.attempts >= job.maxAttempts });
    case "sync_connector":
      return syncConnector(p.integrationId, p.kind === "full" ? "full" : "incremental", { enqueue: deps.enqueue, now: deps.now?.() });
  }
}

/** Claims and handles one job. Returns false when the queue had nothing due. */
export async function workOnce(workerId: string, deps: EngineDeps, capabilities?: TickCaps) {
  const job = await claim(workerId);
  if (!job) return false;
  try {
    await handleJob(job, deps, capabilities);
    await complete(job.id);
  } catch (e) {
    const r = await fail(job, e);
    reportError(e, { job: job.kind, jobId: job.id, attempts: job.attempts, outcome: r });
    console.error(`[engine] job ${job.kind} ${job.id} ${r === "failed" ? "failed for good" : "will retry"}:`, e instanceof Error ? e.message : e);
  }
  return true;
}

/**
 * Serverless engine (no always-on worker): one call queues the scheduler tick, then works through due jobs until the
 * queue is empty or `startBudgetMs` has passed, and returns. Called every minute by an external scheduler through
 * apps/web /api/engine/run and on founder activity. A job started near the end may outlive the function; if the platform
 * stops it, the job's lock goes stale and the next tick re-queues it, and the run resumes from its saved transcript.
 * Drains come at irregular times, so the scheduler always catches up: a routine whose slot passed since the last drain
 * runs once (the latest slot) instead of being skipped.
 */
export async function drainQueue(opts: { deps: EngineDeps; startBudgetMs: number; workerId?: string; maxJobs?: number; now?: () => number }) {
  const now = opts.now ?? Date.now;
  const t0 = now();
  const id = opts.workerId ?? `drain:${os.hostname()}:${process.pid}:${t0}`;
  await enqueue({ kind: "tick", dedupeKey: "tick" });
  let jobs = 0;
  while (now() - t0 < opts.startBudgetMs && jobs < (opts.maxJobs ?? 200)) {
    if (!(await workOnce(id, opts.deps, { ...caps(), catchUp: true }))) break;
    jobs++;
  }
  const drained = !(await db().job.count({ where: { status: "queued", runAt: { lte: new Date() } } }));
  return { jobs, ms: now() - t0, drained };
}

export function startWorkers(opts: { deps: EngineDeps; concurrency?: number; pollMs?: number }) {
  const n = opts.concurrency ?? Number(process.env.ENGINE_WORKERS ?? caps().workers);
  const pollMs = opts.pollMs ?? 1000;
  let stopping = false;
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const loops = Array.from({ length: n }, async (_, i) => {
    const id = `${os.hostname()}:${process.pid}:${i}`;
    while (!stopping) {
      const worked = await workOnce(id, opts.deps).catch((e) => (console.error("[engine] worker error", e), false));
      if (!worked) await sleep(pollMs);
    }
  });
  const queueTick = () => enqueue({ kind: "tick", dedupeKey: "tick" }).catch((e) => console.error("[engine] tick enqueue failed", e));
  void queueTick();
  const timer = setInterval(queueTick, TICK_MS);
  console.log(`[engine] ${n} worker(s) running; tick every ${TICK_MS / 1000}s`);
  return {
    async stop() {
      stopping = true;
      clearInterval(timer);
      await Promise.all(loops);
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.env.SENTRY_DSN) {
    const Sentry = await import("@sentry/node");
    Sentry.init({ dsn: process.env.SENTRY_DSN, sendDefaultPii: false, tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? 0), environment: process.env.SENTRY_ENVIRONMENT ?? process.env.NODE_ENV });
    setErrorReporter((e, extra) => void Sentry.captureException(e, { extra }));
  }
  const w = startWorkers({ deps: { model: new AnthropicModel() } });
  for (const sig of ["SIGINT", "SIGTERM"] as const)
    process.once(sig, async () => {
      console.log(`[engine] ${sig}: finishing current jobs…`);
      await w.stop();
      process.exit(0);
    });
}
