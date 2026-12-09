/**
 * Workflow runner (launch S3). One `WorkflowRun` row per run; steps come from the catalogue definition
 * (core/workflow-catalog.ts) and their code from `RUNNERS` (./index.ts).
 *
 *   startWorkflow → WorkflowRun (unique dedupeKey) + run_workflow job → runWorkflow
 *
 * Each finished step's output is saved before the next step starts. A worker that dies mid-run leaves the job's lock
 * to go stale; the tick re-queues it and `runWorkflow` continues from the first step that hasn't succeeded. A step
 * that was mid-flight runs again, so steps are idempotent: writes are upserts, and sends carry an idempotency key
 * derived from the run id (plus `ctx.checkpoint` for per-recipient progress). Agent, human and approval work reuses
 * Task/Run/Approval through `WorkflowRun.taskId`; there is no second task table.
 */
import type { Prisma } from "@prisma/client";
import { db } from "@baseunicorn/core/db";
import type { Notifier } from "@baseunicorn/core/notify";
import { canTransition, isTerminal, nextStepIndex, OutcomeEntry, StepRecord, type WorkflowState } from "@baseunicorn/core/workflow";
import { definitionFor } from "@baseunicorn/core/workflows";
import type { ModelClient } from "../model";
import { enqueue as queueEnqueue, type EnqueueInput } from "../queue";

type Enqueue = (j: EnqueueInput) => Promise<unknown>;

export type WorkflowDeps = { model?: ModelClient; now?: () => Date; enqueue?: Enqueue; email?: Notifier; fetch?: typeof fetch; siteUrl?: string };

export type StepCtx = {
  run: { id: string; brandId: string; workflowKey: string; trigger: Record<string, unknown>; input: Record<string, unknown>; startedAt: Date };
  /** Outputs of the steps already done, by step key. */
  outputs: Record<string, unknown>;
  /** What this step saved with `checkpoint` before an earlier attempt stopped. */
  partial: unknown;
  /** Saves progress inside a step (e.g. which founders already got the brief), so a re-run skips it. */
  checkpoint(data: unknown): Promise<void>;
  recordOutcome(e: OutcomeEntry): Promise<void>;
  deps: WorkflowDeps;
  now: Date;
};
export type StepFn = (ctx: StepCtx) => Promise<unknown>;
/** Step key → code. Every step of the definition must have one (test/workflow-runner.test.ts). */
export type WorkflowSteps = Record<string, StepFn>;

/** Thrown by a step that must wait (e.g. the brief during quiet hours). The run parks and resumes at `until`. */
export class WorkflowWait extends Error {
  constructor(
    readonly until: Date,
    readonly reason: string,
  ) {
    super(`waiting until ${until.toISOString()}: ${reason}`);
  }
}

export const runJob = (runId: string, runAt?: Date): EnqueueInput => ({ kind: "run_workflow", payload: { runId }, dedupeKey: `run_workflow:${runId}${runAt ? `:${runAt.toISOString()}` : ""}`, runAt, maxAttempts: 4 });

/** Creates the run once per dedupeKey and queues it. Returns the run id and whether it was new. */
export async function startWorkflow(
  s: { brandId: string; key: string; dedupeKey: string; trigger: Record<string, unknown>; input?: Record<string, unknown> },
  enqueue: Enqueue = queueEnqueue,
) {
  const def = definitionFor(s.key);
  if (!def) throw new Error(`Unknown workflow ${s.key}`);
  const created = await db().workflowRun.createMany({
    data: [{ brandId: s.brandId, workflowKey: s.key, version: def.version, trigger: s.trigger as Prisma.InputJsonValue, input: (s.input ?? {}) as Prisma.InputJsonValue, dedupeKey: s.dedupeKey }],
    skipDuplicates: true,
  });
  const run = await db().workflowRun.findUniqueOrThrow({ where: { dedupeKey: s.dedupeKey }, select: { id: true, state: true } });
  if (created.count) await enqueue(runJob(run.id));
  return { runId: run.id, created: created.count === 1 };
}

const nowIso = (d: Date) => d.toISOString();

/**
 * run_workflow job. Safe to call again at any point: a finished run does nothing, an unfinished one continues.
 * `final` = this is the job's last attempt, so a failure ends the run (failed_terminal) instead of retrying.
 */
export async function runWorkflow(runId: string, runners: Record<string, WorkflowSteps>, deps: WorkflowDeps = {}, opts: { final?: boolean } = {}) {
  const row = await db().workflowRun.findUnique({ where: { id: runId } });
  if (!row) return null;
  if (isTerminal(row.state as WorkflowState)) return row;
  const def = definitionFor(row.workflowKey);
  const code = runners[row.workflowKey];
  if (!def || !code) throw new Error(`No runner for workflow ${row.workflowKey}`);

  const steps = StepRecord.array().parse(row.steps);
  const save = async (data: Prisma.WorkflowRunUpdateInput) => db().workflowRun.update({ where: { id: runId }, data });
  const move = async (to: WorkflowState, extra: Prisma.WorkflowRunUpdateInput = {}) => {
    const from = (await db().workflowRun.findUniqueOrThrow({ where: { id: runId }, select: { state: true } })).state as WorkflowState;
    if (from !== to && !canTransition(from, to)) throw new Error(`Workflow run ${runId}: ${from} → ${to} is not allowed`);
    await save({ state: to, ...extra });
  };
  const put = (r: StepRecord) => {
    const i = steps.findIndex((x) => x.key === r.key);
    if (i >= 0) steps[i] = r;
    else steps.push(r);
    return steps as unknown as Prisma.InputJsonValue;
  };

  await move("running", { error: null });
  for (let i = nextStepIndex(def, steps); i >= 0 && i < def.steps.length; i = nextStepIndex(def, steps)) {
    const key = def.steps[i].key;
    const fn = code[key];
    if (!fn) throw new Error(`Workflow ${row.workflowKey} has no code for step ${key}`);
    const now = deps.now?.() ?? new Date();
    const prev = steps.find((s) => s.key === key);
    const partial = prev?.state === "running" || prev?.state === "failed" ? prev.output : undefined;
    const started: StepRecord = { key, state: "running", startedAt: prev?.startedAt ?? nowIso(now), ...(partial !== undefined ? { output: partial } : {}) };
    await save({ steps: put(started) });
    const ctx: StepCtx = {
      run: { id: row.id, brandId: row.brandId, workflowKey: row.workflowKey, trigger: row.trigger as Record<string, unknown>, input: row.input as Record<string, unknown>, startedAt: row.startedAt },
      outputs: Object.fromEntries(steps.filter((s) => s.state === "succeeded").map((s) => [s.key, s.output])),
      partial,
      checkpoint: async (data) => void (await save({ steps: put({ ...started, output: data }) })),
      recordOutcome: async (e) => {
        const o = OutcomeEntry.parse(e);
        const data = { valueMinor: o.valueMinor, currency: o.currency, status: o.status, method: o.method, evidence: o.evidence as Prisma.InputJsonValue };
        await db().outcomeLedger.upsert({ where: { workflowRunId_kind: { workflowRunId: row.id, kind: o.kind } }, update: data, create: { brandId: row.brandId, workflowRunId: row.id, workflowKey: row.workflowKey, kind: o.kind, ...data } });
      },
      deps,
      now,
    };
    try {
      const output = await fn(ctx);
      await save({ steps: put({ key, state: "succeeded", startedAt: started.startedAt, endedAt: nowIso(deps.now?.() ?? new Date()), ...(output !== undefined ? { output: output as Prisma.InputJsonValue } : {}) }) });
    } catch (e) {
      const latest = steps.find((s) => s.key === key);
      if (e instanceof WorkflowWait) {
        await move("waiting_for_human", { error: e.message.slice(0, 500) });
        await (deps.enqueue ?? queueEnqueue)(runJob(runId, e.until));
        return db().workflowRun.findUniqueOrThrow({ where: { id: runId } });
      }
      const msg = (e instanceof Error ? e.message : String(e)).slice(0, 1000);
      await save({ steps: put({ ...latest!, state: "failed", error: msg }) });
      await move(opts.final ? "failed_terminal" : "failed_retryable", { error: msg, ...(opts.final ? { endedAt: new Date() } : {}) });
      throw e;
    }
  }
  const last = steps.find((s) => s.key === def.steps[def.steps.length - 1].key);
  await move("succeeded", { endedAt: deps.now?.() ?? new Date(), output: (last?.output ?? {}) as Prisma.InputJsonValue });
  return db().workflowRun.findUniqueOrThrow({ where: { id: runId } });
}
