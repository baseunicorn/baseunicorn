/**
 * Business lifecycle (SPEC_v2 §4). A persistent model, not a wizard: a brand can enter at any stage,
 * SKUs can sit in different stages, and stages can reopen. Progress is computed from milestone evidence, never typed in.
 */
import { z } from "zod";

export const StageKey = z.enum(["setup", "validate", "develop", "source_comply", "launch", "operate", "grow", "expand"]);
export type StageKey = z.infer<typeof StageKey>;

export const StageState = z.enum(["not_started", "in_progress", "blocked", "awaiting_review", "complete", "not_applicable"]);
export type StageState = z.infer<typeof StageState>;

export const MilestoneState = z.enum(["todo", "in_progress", "blocked", "awaiting_review", "done", "not_applicable"]);
export type MilestoneState = z.infer<typeof MilestoneState>;

export const Milestone = z.object({
  key: z.string(),
  state: MilestoneState,
  /** Done needs evidence (artifact, provider record or human sign-off) unless the milestone says otherwise. */
  evidenceCount: z.number().int().min(0).default(0),
  requiresSignOff: z.boolean().default(false),
  signedOffBy: z.string().optional(),
});
export type Milestone = z.infer<typeof Milestone>;

/** A milestone only counts as done when its evidence/sign-off rule is met. An agent writing a document is not enough. */
export const milestoneCounts = (m: Milestone) =>
  m.state === "done" && m.evidenceCount > 0 && (!m.requiresSignOff || Boolean(m.signedOffBy));

export function stageProgress(milestones: Milestone[]): { percent: number; state: StageState } {
  const relevant = milestones.filter((m) => m.state !== "not_applicable");
  if (relevant.length === 0) return { percent: 0, state: milestones.length ? "not_applicable" : "not_started" };
  const done = relevant.filter(milestoneCounts).length;
  const percent = Math.round((100 * done) / relevant.length);
  if (done === relevant.length) return { percent, state: "complete" };
  if (relevant.some((m) => m.state === "blocked")) return { percent, state: "blocked" };
  if (relevant.some((m) => m.state === "awaiting_review" || (m.state === "done" && !milestoneCounts(m))))
    return { percent, state: "awaiting_review" };
  return { percent, state: relevant.some((m) => m.state !== "todo") ? "in_progress" : "not_started" };
}

/** Where a new brand starts. Live brands skip idea-stage education entirely (SPEC_v2 §3.2). */
export const BusinessStatus = z.enum(["idea", "product_development", "pre_launch", "live", "scaling"]);
export type BusinessStatus = z.infer<typeof BusinessStatus>;

const ENTRY: Record<BusinessStatus, StageKey> = {
  idea: "validate",
  product_development: "develop",
  pre_launch: "launch",
  live: "operate",
  scaling: "grow",
};
export const entryStage = (status: BusinessStatus): StageKey => ENTRY[status];
