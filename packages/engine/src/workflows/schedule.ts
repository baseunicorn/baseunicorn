/**
 * Scheduled workflows, called from the tick. For each brand where a scheduled workflow is "on" (connected, not
 * switched off), the latest slot at or before now starts one run (dedupeKey per slot, so drains at odd times and
 * several schedulers still give one run). A slot older than the card's `lateByMinutes` is skipped: a morning brief at
 * 23:00 is noise, not news.
 */
import { db } from "@baseunicorn/core/db";
import type { Capabilities } from "@baseunicorn/core/runtime";
import { CARDS, definitionFor, runsAutomatically, workflowStatus } from "@baseunicorn/core/workflows";
import { enqueue as queueEnqueue, type EnqueueInput } from "../queue";
import { nextSlot } from "../triggers";
import { startWorkflow } from "./runner";

type Enqueue = (j: EnqueueInput) => Promise<unknown>;

/** The latest cron slot at or before `now` (looking back at most two days). */
export function latestSlotBefore(cron: string, tz: string, now: Date): Date | null {
  let slot = nextSlot(cron, tz, new Date(now.getTime() - 48 * 3600_000));
  if (!slot || slot > now) return null;
  for (let n = nextSlot(cron, tz, slot); n && n <= now; n = nextSlot(cron, tz, slot)) slot = n;
  return slot;
}

async function brandsWithStatus(brandIds?: string[]) {
  const brands = await db().brand.findMany({
    where: brandIds ? { id: { in: brandIds } } : {},
    select: { id: true, timezone: true, integrations: { where: { status: "connected" }, select: { key: true } }, workflowSettings: { select: { workflowKey: true, mode: true, autonomy: true } } },
  });
  return brands.map((b) => {
    const connected = new Set(b.integrations.map((i) => i.key));
    const status = (key: string) => {
      const def = definitionFor(key);
      return def ? workflowStatus(def, b.workflowSettings.find((s) => s.workflowKey === key) ?? null, connected) : null;
    };
    return { id: b.id, timezone: b.timezone, status };
  });
}

export async function scheduleWorkflows(now: Date, _caps: Partial<Pick<Capabilities, "catchUp">>, enqueue: Enqueue = queueEnqueue) {
  const scheduled = CARDS.map((c) => ({ card: c, def: definitionFor(c.key)! })).filter((x) => x.def.triggers.some((t) => t.kind === "schedule"));
  if (!scheduled.length) return { started: 0 };
  let started = 0;
  for (const b of await brandsWithStatus()) {
    for (const { card, def } of scheduled) {
      const s = b.status(card.key);
      if (!s || !runsAutomatically(s)) continue;
      for (const t of def.triggers) {
        if (t.kind !== "schedule") continue;
        const slot = latestSlotBefore(t.cron, b.timezone, now);
        if (!slot || now.getTime() - slot.getTime() > card.limits.lateByMinutes * 60_000) continue;
        const r = await startWorkflow({ brandId: b.id, key: card.key, dedupeKey: `${card.key}:${b.id}:${slot.toISOString()}`, trigger: { kind: "schedule", cron: t.cron, slot: slot.toISOString() } }, enqueue);
        if (r.created) started++;
      }
    }
  }
  return { started };
}

/** `${brandId}:${agentSlug}:${title}` of agent routines that a workflow now does for that brand. */
export async function replacedRoutines(brandIds: string[]) {
  const out = new Set<string>();
  const cards = CARDS.filter((c) => c.replaces);
  if (!cards.length) return out;
  for (const b of await brandsWithStatus([...new Set(brandIds)]))
    for (const c of cards) {
      const s = b.status(c.key);
      if (s && runsAutomatically(s)) out.add(`${b.id}:${c.replaces!.agentSlug}:${c.replaces!.title}`);
    }
  return out;
}
