/**
 * Workflow contract (SPEC_v2 §36). Workflows are the product unit; agents are one kind of step actor.
 * Definitions are versioned code/content; runs are rows (V2-3). Risk reuses the existing tool model —
 * there is deliberately no second risk enum (docs/spec/INDEX.md, "Resolved conflicts").
 */
import { z } from "zod";
import type { Risk } from "./tools/define";

export const WorkflowTrigger = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("manual") }),
  z.object({ kind: z.literal("schedule"), cron: z.string() }),
  z.object({ kind: z.literal("event"), eventType: z.string() }),
  z.object({ kind: z.literal("milestone"), stage: z.string(), milestone: z.string() }),
]);

export const StepActor = z.enum(["deterministic", "agent", "provider_action", "human", "external_partner"]);

/** Spec risk classes, kept only as a vocabulary for definitions. Enforcement uses `toToolRisk`. */
export const SpecRiskClass = z.enum(["read", "analysis", "draft", "reversible_write", "external_write", "money_or_legal", "destructive"]);
export type SpecRiskClass = z.infer<typeof SpecRiskClass>;

/** Map onto the engine's enforced model (core/tools/define.ts). */
export const toToolRisk = (c: SpecRiskClass): { risk: Risk; external: boolean; moneyOrLegal: boolean } => {
  switch (c) {
    case "read":
    case "analysis":
      return { risk: "read", external: false, moneyOrLegal: false };
    case "draft":
    case "reversible_write":
      return { risk: "write", external: false, moneyOrLegal: false };
    case "external_write":
      return { risk: "irreversible", external: true, moneyOrLegal: false };
    case "money_or_legal":
    case "destructive":
      return { risk: "irreversible", external: true, moneyOrLegal: true };
  }
};

export const WorkflowStepDef = z.object({
  key: z.string(),
  actor: StepActor,
  risk: SpecRiskClass,
  /** Tool or connector action this step calls, if any. */
  tool: z.string().optional(),
  /** How success is confirmed — required for any external write. */
  verify: z.string().optional(),
  /** What happens if the provider/data/human isn't available. */
  fallback: z.string().optional(),
});

export const WorkflowDefinition = z
  .object({
    key: z.string().regex(/^[a-z]+(\.[a-z0-9-]+)+$/), // e.g. "inventory.replenishment"
    version: z.number().int().positive(),
    outcome: z.string().min(10), // plain-language customer outcome
    triggers: z.array(WorkflowTrigger).min(1),
    requiredCapabilities: z.array(z.string()).default([]),
    /** Data inputs and the maximum age (minutes) before the run waits for fresh data. */
    freshness: z.record(z.string(), z.number().int().positive()).default({}),
    steps: z.array(WorkflowStepDef).min(1),
    /** How outcome value is measured for the outcome ledger, e.g. "stockout_days_avoided × velocity × cm2". */
    valueMethod: z.string().optional(),
  })
  .superRefine((w, ctx) => {
    w.steps.forEach((s, i) => {
      if ((s.risk === "external_write" || s.risk === "money_or_legal" || s.risk === "destructive") && !s.verify)
        ctx.addIssue({ code: "custom", path: ["steps", i, "verify"], message: "external writes must declare how they are verified" });
    });
    if (new Set(w.steps.map((s) => s.key)).size !== w.steps.length)
      ctx.addIssue({ code: "custom", path: ["steps"], message: "step keys must be unique" });
  });
export type WorkflowDefinition = z.infer<typeof WorkflowDefinition>;

/** Union of SPEC_v2 §13.2 and §36.2 run states. */
export const WorkflowState = z.enum([
  "draft",
  "ready",
  "running",
  "waiting_for_data",
  "waiting_for_provider",
  "waiting_for_human",
  "waiting_for_approval",
  "verifying",
  "succeeded",
  "partially_succeeded",
  "blocked",
  "failed_retryable",
  "failed_terminal",
  "unknown_outcome",
  "needs_reconciliation",
  "cancelled",
  "expired",
]);
export type WorkflowState = z.infer<typeof WorkflowState>;

const WAITS = ["waiting_for_data", "waiting_for_provider", "waiting_for_human", "waiting_for_approval"] as const;
const ENDS = ["succeeded", "failed_terminal", "cancelled", "expired"] as const;

const NEXT: Record<WorkflowState, readonly WorkflowState[]> = {
  draft: ["ready", "cancelled"],
  ready: ["running", "cancelled", "expired"],
  running: [...WAITS, "verifying", "succeeded", "blocked", "failed_retryable", "failed_terminal", "unknown_outcome", "cancelled"],
  waiting_for_data: ["running", "blocked", "cancelled", "expired"],
  waiting_for_provider: ["running", "unknown_outcome", "failed_retryable", "cancelled", "expired"],
  waiting_for_human: ["running", "cancelled", "expired"],
  waiting_for_approval: ["running", "cancelled", "expired"],
  verifying: ["succeeded", "partially_succeeded", "needs_reconciliation", "unknown_outcome"],
  partially_succeeded: ["needs_reconciliation", "running"],
  blocked: ["running", "cancelled"],
  failed_retryable: ["running", "failed_terminal", "cancelled"],
  // A lost response may have committed at the provider: reconcile, never blind-retry.
  unknown_outcome: ["needs_reconciliation", "verifying"],
  needs_reconciliation: ["running", "verifying", "succeeded", "failed_terminal"],
  succeeded: [],
  failed_terminal: [],
  cancelled: [],
  expired: [],
};

export const canTransition = (from: WorkflowState, to: WorkflowState) => NEXT[from].includes(to);
export const isTerminal = (s: WorkflowState) => (ENDS as readonly string[]).includes(s);

// ───────────────────────── Runs, cards and outcomes (launch S3)

/** LAUNCH_SPRINT §2: ask (founder approves) → notify (do it, then tell) → auto (quietly, shown in the weekly review). */
export const Autonomy = z.enum(["ask", "notify", "auto"]);
export type Autonomy = z.infer<typeof Autonomy>;
/** Per brand: on (runs on its trigger) · manual (only when started by hand) · off. */
export const WorkflowMode = z.enum(["on", "manual", "off"]);
export type WorkflowMode = z.infer<typeof WorkflowMode>;

const PROACTIVE_MESSAGE = z.enum(["brief_daily", "alert", "approval", "weekly"]);

/**
 * The workflow card (LAUNCH_SPRINT §2). `trigger` and `needs` come from the catalogue definition with the same key;
 * the card adds the rest of the line: gather → compute → decide → act → verify → tell, plus value and limits.
 * `pnpm new:workflow <key>` generates one.
 */
export const WorkflowCard = z
  .object({
    key: z.string(),
    /** WORKFLOWS.md id, e.g. "W10". */
    id: z.string().regex(/^W\d{2}$/),
    title: z.string().min(3),
    /** Queries it reads (plain words or function names). */
    gather: z.array(z.string()).min(1),
    /** The pure functions that calculate (tested against fixtures). */
    compute: z.array(z.string()).min(1),
    /** Rule table; `modelTier` only for words and fuzzy calls, never money. */
    decide: z.object({ rules: z.array(z.string()), modelTier: z.enum(["smart", "fast"]).nullable() }),
    act: z.array(z.object({ tool: z.string(), risk: SpecRiskClass })).default([]),
    verify: z.string(),
    /** `message` is the FounderMessage kind it sends (one WhatsApp Utility template each), null = dashboard only. */
    tell: z.object({ message: PROACTIVE_MESSAGE.nullable(), dashboardCard: z.string() }),
    value: z.object({ method: z.string(), basis: z.enum(["verified", "estimated", "none"]) }),
    limits: z.object({
      maxMessagesPerDay: z.number().int().nonnegative(),
      quietHours: z.boolean(),
      /** A scheduled run whose slot is older than this is skipped, not sent late. */
      lateByMinutes: z.number().int().positive().default(240),
    }),
    defaults: z.object({ mode: WorkflowMode, autonomy: Autonomy }),
    /** False while a scaffolded workflow is being built: it shows as "coming soon" and never runs. */
    ready: z.boolean().default(true),
    /** Foundation workflows (W10) can't be switched off: other workflows read what they write. */
    foundation: z.boolean().default(false),
    /** An agent routine (content trigger) this workflow replaces: while the workflow is on, the routine doesn't fire. */
    replaces: z.object({ agentSlug: z.string(), title: z.string() }).optional(),
  })
  .superRefine((c, ctx) => {
    const money = c.act.some((a) => a.risk === "money_or_legal" || a.risk === "destructive");
    if (money && c.defaults.autonomy === "auto") ctx.addIssue({ code: "custom", path: ["defaults", "autonomy"], message: "money and legal never go below notify" });
    if (c.act.some((a) => a.risk === "external_write") && c.defaults.autonomy !== "ask") ctx.addIssue({ code: "custom", path: ["defaults", "autonomy"], message: "everything external starts at ask" });
    if (c.foundation && c.defaults.mode !== "on") ctx.addIssue({ code: "custom", path: ["defaults", "mode"], message: "a foundation workflow is always on" });
  });
export type WorkflowCard = z.infer<typeof WorkflowCard>;

/** The autonomy a brand gets: what they chose, clamped so money and legal never go below notify. */
export function effectiveAutonomy(card: Pick<WorkflowCard, "act">, chosen: Autonomy): Autonomy {
  const money = card.act.some((a) => a.risk === "money_or_legal" || a.risk === "destructive");
  return money && chosen === "auto" ? "notify" : chosen;
}

/** One step of a run, as saved on WorkflowRun.steps. */
export const StepRecord = z.object({
  key: z.string(),
  state: z.enum(["running", "succeeded", "failed"]),
  output: z.unknown().optional(),
  error: z.string().optional(),
  startedAt: z.string(),
  endedAt: z.string().optional(),
});
export type StepRecord = z.infer<typeof StepRecord>;

/** Index of the first step that hasn't succeeded (a step left "running" by a dead worker runs again), or -1 when all have. */
export function nextStepIndex(def: Pick<WorkflowDefinition, "steps">, records: StepRecord[]): number {
  return def.steps.findIndex((s) => records.find((r) => r.key === s.key)?.state !== "succeeded");
}

/** A row for the outcome ledger. LLMs never compute `valueMinor`: steps pass numbers deterministic code produced. */
export const OutcomeEntry = z.object({
  kind: z.string().regex(/^[a-z_]+$/),
  valueMinor: z.number().int().nullable(),
  currency: z.string().length(3).nullable(),
  status: z.enum(["verified", "estimated"]),
  method: z.string(),
  evidence: z.record(z.string(), z.unknown()).default({}),
});
export type OutcomeEntry = z.input<typeof OutcomeEntry>;
