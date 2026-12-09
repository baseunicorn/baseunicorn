/**
 * What makes a brand "run itself" (ARCHITECTURE §6.4): events and cron schedules become tasks for agents.
 *   emitEvent → process_event job → matching event triggers → tasks (deduped per event × trigger) → run_task jobs
 *   tick (every 60 s) → due cron triggers → tasks (deduped per trigger × slot) → run_task jobs
 *   tick also re-queues tasks stranded after their run_task job failed for good (recover.ts)
 */
import { Cron } from "croner";
import type { Prisma } from "@prisma/client";
import { db } from "@baseunicorn/core/db";
import type { Capabilities } from "@baseunicorn/core/runtime";
import type { Notice } from "@baseunicorn/core/notify";
import { matches, render } from "./condition";
import { enqueue as queueEnqueue, releaseStale, type EnqueueInput } from "./queue";
import { scheduleSyncs } from "./sync";
import { sendDigests } from "./cockpit";
import { recoverStrandedTasks } from "./recover";
import { replacedRoutines, scheduleWorkflows } from "./workflows/schedule";

type Enqueue = (j: EnqueueInput) => Promise<unknown>;
/** How late a cron slot may fire when catch-up is off (one missed tick plus slack). */
export const ON_TIME_GRACE_MS = 3 * 60_000;

export async function emitEvent(e: { brandId: string; type: string; source: string; payload?: Record<string, unknown>; occurredAt?: Date }, enqueue: Enqueue = queueEnqueue) {
  const ev = await db().event.create({ data: { brandId: e.brandId, type: e.type, source: e.source, payload: (e.payload ?? {}) as Prisma.InputJsonValue, occurredAt: e.occurredAt } });
  await enqueue({ kind: "process_event", payload: { eventId: ev.id }, dedupeKey: `process_event:${ev.id}` });
  return ev;
}

/** Creates a task once per dedupe key and queues its run. Returns null if it already existed or the agent is off. */
async function createTriggeredTask(t: { brandId: string; agentSlug: string; title: string; body: string }, dedupeKey: string, data: unknown, eventId: string | undefined, enqueue: Enqueue) {
  const agent = await db().agent.findUnique({ where: { brandId_slug: { brandId: t.brandId, slug: t.agentSlug } } });
  if (!agent?.enabled) return null;
  const created = await db().task.createMany({
    data: [{ brandId: t.brandId, agentId: agent.id, title: render(t.title, data).slice(0, 200), body: render(t.body, data), origin: "trigger", createdBy: "system", eventId, dedupeKey }],
    skipDuplicates: true,
  });
  if (!created.count) return null;
  const task = await db().task.findUniqueOrThrow({ where: { dedupeKey } });
  await enqueue({ kind: "run_task", payload: { taskId: task.id }, dedupeKey: `run_task:${task.id}` });
  return task;
}

export async function processEvent(eventId: string, enqueue: Enqueue = queueEnqueue) {
  const ev = await db().event.findUnique({ where: { id: eventId } });
  if (!ev) return [];
  const triggers = await db().trigger.findMany({ where: { brandId: ev.brandId, kind: "event", eventType: ev.type, enabled: true } });
  const tasks = [];
  for (const t of triggers) {
    if (!matches(t.condition, ev.payload)) continue;
    const task = await createTriggeredTask(t, `trigger:${t.id}:event:${ev.id}`, ev.payload, ev.id, enqueue);
    if (task) tasks.push(task);
  }
  await db().event.update({ where: { id: ev.id }, data: { processedAt: new Date() } });
  return tasks;
}

export function nextSlot(cron: string, timezone: string, after: Date): Date | null {
  return new Cron(cron, { timezone, paused: true }).nextRun(after);
}

/** The latest slot at or before `now`, starting from a known slot. */
function latestSlot(cron: string, tz: string, from: Date, now: Date) {
  let slot = from;
  for (let i = 0; i < 100_000; i++) {
    const n = nextSlot(cron, tz, slot);
    if (!n || n > now) break;
    slot = n;
  }
  return slot;
}

/**
 * One scheduler pass. Fires each due cron trigger at most once:
 *   catchUp on (desktop, after sleep): the latest missed slot runs once, older missed slots are skipped;
 *   catchUp off: only slots that are on time (within ON_TIME_GRACE_MS) run; long-missed ones are skipped.
 */
export async function tick(opts: { now?: Date; caps: Pick<Capabilities, "catchUp"> & Partial<Pick<Capabilities, "pollEvery" | "webhooks">>; enqueue?: Enqueue; notify?: (n: Notice) => Promise<void> }) {
  const now = opts.now ?? new Date();
  const enqueue = opts.enqueue ?? queueEnqueue;
  const released = await releaseStale(now);
  const recovered = await recoverStrandedTasks(now, enqueue).catch((e) => (console.error("[engine] task recovery failed", e), null));
  const syncs = await scheduleSyncs(now, opts.caps, enqueue);
  const digests = await sendDigests({ now, notify: opts.notify }).catch((e) => (console.error("[engine] digests failed", e), null));
  const workflows = await scheduleWorkflows(now, opts.caps, enqueue).catch((e) => (console.error("[engine] workflow scheduling failed", e), null));

  const fresh = await db().trigger.findMany({ where: { kind: "cron", enabled: true, nextRunAt: null }, include: { brand: { select: { timezone: true } } } });
  for (const t of fresh) if (t.cron) await db().trigger.update({ where: { id: t.id }, data: { nextRunAt: nextSlot(t.cron, t.brand.timezone, now) } });

  const due = await db().trigger.findMany({ where: { kind: "cron", enabled: true, nextRunAt: { lte: now } }, include: { brand: { select: { timezone: true } } } });
  let fired = 0;
  let skipped = 0;
  const replaced = due.length ? await replacedRoutines(due.map((t) => t.brandId)) : new Set<string>();
  for (const t of due) {
    if (!t.cron || !t.nextRunAt) continue;
    const tz = t.brand.timezone;
    const slot = latestSlot(t.cron, tz, t.nextRunAt, now);
    const onTime = now.getTime() - slot.getTime() <= ON_TIME_GRACE_MS;
    // Advance first so a crash mid-way can't fire the same slot twice (the task dedupe key also guards it).
    const moved = await db().trigger.updateMany({ where: { id: t.id, nextRunAt: t.nextRunAt }, data: { nextRunAt: nextSlot(t.cron, tz, now) } });
    if (!moved.count) continue; // another scheduler took it
    if (t.key && replaced.has(`${t.brandId}:${t.agentSlug}:${t.title}`)) skipped++; // a workflow does this job now
    else if (onTime || opts.caps.catchUp) {
      if (await createTriggeredTask(t, `trigger:${t.id}:cron:${slot.toISOString()}`, { slot: slot.toISOString() }, undefined, enqueue)) fired++;
    } else skipped++;
  }
  return { fired, skipped, released, recovered, syncs, digests, workflows };
}
