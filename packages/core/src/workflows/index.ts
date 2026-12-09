/**
 * Workflow cards (LAUNCH_SPRINT §2) and per-brand status. A catalogue entry (workflow-catalog.ts) without a card is
 * "coming soon": it is defined but has no runner yet. `pnpm new:workflow <key>` adds a card and its import here.
 */
import { RUN_PACK_V1 } from "../workflow-catalog";
import { effectiveAutonomy, type Autonomy, type WorkflowCard, type WorkflowDefinition, type WorkflowMode } from "../workflow";
import { card as briefMorning } from "./brief-morning/card";
import { card as financeDailyPnl } from "./finance-daily-pnl/card";
// new:workflow import (the scaffold adds lines above this one)

export const CARDS: WorkflowCard[] = [
  financeDailyPnl,
  briefMorning,
  // new:workflow card (the scaffold adds lines above this one)
];

export const cardFor = (key: string) => CARDS.find((c) => c.key === key) ?? null;
export const definitionFor = (key: string): WorkflowDefinition | null => RUN_PACK_V1.find((w) => w.key === key) ?? null;

/** Capabilities that describe data quality rather than a connection: missing costs show as "missing" inside W10's numbers. */
const SOFT_CAPABILITIES = new Set(["costs"]);

export type WorkflowStatus = "coming_soon" | "needs_connection" | "off" | "manual" | "on";

export type WorkflowSettingRow = { mode: string; autonomy: string } | null;

/** What the Workflows screen shows for one workflow and brand. `connected` = provider keys with a connected integration. */
export function workflowStatus(def: WorkflowDefinition, setting: WorkflowSettingRow, connected: Set<string>) {
  const card = cardFor(def.key);
  const missing = def.requiredCapabilities.filter((c) => !SOFT_CAPABILITIES.has(c) && !connected.has(c));
  const mode: WorkflowMode = card?.foundation ? "on" : ((setting?.mode as WorkflowMode | undefined) ?? card?.defaults.mode ?? "off");
  const chosen = (setting?.autonomy as Autonomy | undefined) ?? card?.defaults.autonomy ?? "ask";
  const autonomy = card ? effectiveAutonomy(card, chosen) : chosen;
  const status: WorkflowStatus = !card || !card.ready ? "coming_soon" : missing.length ? "needs_connection" : mode;
  return { key: def.key, card, status, mode, autonomy, missing };
}

/** True when the workflow may start on its own trigger (not by hand). */
export const runsAutomatically = (s: ReturnType<typeof workflowStatus>) => s.status === "on";
