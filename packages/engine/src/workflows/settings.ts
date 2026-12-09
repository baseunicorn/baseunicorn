/** Founder controls for a workflow (Workflows screen): on/manual/off, autonomy, and "run now". */
import { db } from "@baseunicorn/core/db";
import { Autonomy, effectiveAutonomy, WorkflowMode } from "@baseunicorn/core/workflow";
import { cardFor, definitionFor, workflowStatus } from "@baseunicorn/core/workflows";
import { CockpitError } from "../cockpit";
import { enqueue as queueEnqueue, type EnqueueInput } from "../queue";
import { startWorkflow } from "./runner";

/** The workflow's status for this brand, from its connections and saved setting. */
export async function brandWorkflowStatus(brandId: string, key: string) {
  const def = definitionFor(key);
  if (!def) throw new CockpitError("Unknown workflow");
  const [integrations, setting] = await Promise.all([
    db().integration.findMany({ where: { brandId, status: "connected" }, select: { key: true } }),
    db().workflowSetting.findUnique({ where: { brandId_workflowKey: { brandId, workflowKey: key } } }),
  ]);
  return workflowStatus(def, setting, new Set(integrations.map((i) => i.key)));
}

export async function saveWorkflowSetting(brandId: string, key: string, input: { mode: string; autonomy: string }, by: string) {
  const card = cardFor(key);
  if (!card?.ready) throw new CockpitError("This workflow isn't built yet");
  const mode = WorkflowMode.parse(input.mode);
  if (card.foundation && mode !== "on") throw new CockpitError(`${card.title} can't be switched off: other workflows read its numbers`);
  // Clamp in code: money and legal never go below notify, whatever the form sent.
  const autonomy = effectiveAutonomy(card, Autonomy.parse(input.autonomy));
  await db().workflowSetting.upsert({ where: { brandId_workflowKey: { brandId, workflowKey: key } }, update: { mode, autonomy, updatedBy: by }, create: { brandId, workflowKey: key, mode, autonomy, updatedBy: by } });
  return { mode, autonomy, clamped: autonomy !== input.autonomy };
}

/** Starts a run by hand (works in "manual" and "on"). */
export async function runWorkflowNow(brandId: string, key: string, by: string, enqueue: (j: EnqueueInput) => Promise<unknown> = queueEnqueue, now = new Date()) {
  const s = await brandWorkflowStatus(brandId, key);
  if (s.status === "coming_soon") throw new CockpitError("This workflow isn't built yet");
  if (s.status === "needs_connection") throw new CockpitError(`Connect ${s.missing.join(", ")} first`);
  if (s.status === "off") throw new CockpitError("Switch it on (or to manual) first");
  return startWorkflow({ brandId, key, dedupeKey: `${key}:${brandId}:manual:${now.toISOString()}`, trigger: { kind: "manual", by } }, enqueue);
}
