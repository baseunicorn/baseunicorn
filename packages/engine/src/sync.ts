/**
 * sync_connector job: sync → derived events (§6.4) → process_event → triggers → tasks, then source conflicts
 * (reconciliation tasks, core/reconcile.ts) and KPI snapshots.
 * Webhooks and polling both end here, so the same store changes raise the same events either way.
 */
import type { Prisma } from "@prisma/client";
import { integrationsDue, runSync } from "@baseunicorn/connectors";
import { detectCostConflicts } from "@baseunicorn/core/costs";
import { db } from "@baseunicorn/core/db";
import { deriveEvents, type DerivedEvent } from "@baseunicorn/core/ops";
import type { Capabilities } from "@baseunicorn/core/runtime";
import { enqueue as queueEnqueue, type EnqueueInput } from "./queue";
import { RUNNERS, runWorkflow, startWorkflow } from "./workflows";

type Enqueue = (j: EnqueueInput) => Promise<unknown>;

/** With webhooks on, a reconcile sync still runs this often (webhooks can be missed). */
export const RECONCILE_MS = 6 * 60 * 60_000;
/** A webhook burst (order created + updated + fulfilled) becomes one sync. */
export const WEBHOOK_COALESCE_MS = 5_000;

export const syncJob = (integrationId: string, kind: "full" | "incremental", runAt?: Date): EnqueueInput => ({
  kind: "sync_connector",
  payload: { integrationId, kind },
  dedupeKey: `sync_connector:${integrationId}`,
  runAt,
  maxAttempts: 4,
});

/** Called by the webhook route after HMAC verification. */
export const requestSync = (integrationId: string, enqueue: Enqueue = queueEnqueue, now = new Date()) =>
  enqueue(syncJob(integrationId, "incremental", new Date(now.getTime() + WEBHOOK_COALESCE_MS)));

/** Stores derived events once each (dedupe key) and queues process_event for the new ones. Returns the new ones. */
export async function emitDerived(brandId: string, events: DerivedEvent[], enqueue: Enqueue = queueEnqueue) {
  if (!events.length) return [];
  const existing = new Set((await db().event.findMany({ where: { dedupeKey: { in: events.map((e) => e.dedupeKey) } }, select: { dedupeKey: true } })).map((e) => e.dedupeKey));
  const fresh = events.filter((e) => !existing.has(e.dedupeKey));
  await db().event.createMany({ data: fresh.map((e) => ({ brandId, type: e.type, source: e.source, payload: e.payload as Prisma.InputJsonValue, occurredAt: e.occurredAt, dedupeKey: e.dedupeKey })), skipDuplicates: true });
  const created = await db().event.findMany({ where: { brandId, dedupeKey: { in: fresh.map((e) => e.dedupeKey) }, processedAt: null } });
  for (const ev of created) await enqueue({ kind: "process_event", payload: { eventId: ev.id }, dedupeKey: `process_event:${ev.id}` });
  return created;
}

export async function syncConnector(integrationId: string, kind: "full" | "incremental", opts: { enqueue?: Enqueue; now?: Date; fetch?: typeof fetch } = {}) {
  const now = opts.now ?? new Date();
  const result = await runSync(integrationId, kind, { fetch: opts.fetch, now });
  const { brandId } = await db().integration.findUniqueOrThrow({ where: { id: integrationId }, select: { brandId: true } });
  const events = await emitDerived(brandId, await deriveEvents(brandId, now), opts.enqueue);
  await detectCostConflicts(brandId, now);
  // W10 (finance.daily-pnl): yesterday is final once today starts; today's snapshot is partial and refreshed by every
  // sync. It runs inline so the numbers are fresh when this job ends; the queued job is the safety net if we crash here.
  const { runId } = await startWorkflow({ brandId, key: "finance.daily-pnl", dedupeKey: `finance.daily-pnl:${brandId}:sync:${now.toISOString()}`, trigger: { kind: "event", eventType: "sync.completed", integrationId } }, opts.enqueue);
  await runWorkflow(runId, RUNNERS, { now: () => now, enqueue: opts.enqueue });
  return { ...result, events: events.map((e) => e.type), workflowRunId: runId };
}

/** Called from tick: queue syncs that are due (every pollEvery when webhooks are off, else a 6-hourly reconcile). */
export async function scheduleSyncs(now: Date, caps: Partial<Pick<Capabilities, "pollEvery" | "webhooks">>, enqueue: Enqueue = queueEnqueue) {
  const every = caps.webhooks === false && caps.pollEvery ? caps.pollEvery : RECONCILE_MS;
  let queued = 0;
  for (const i of await integrationsDue(now, every)) if (await enqueue(syncJob(i.id, "incremental"))) queued++;
  return queued;
}
