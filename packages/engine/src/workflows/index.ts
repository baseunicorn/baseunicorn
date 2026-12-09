/** Workflow step code by catalogue key. `pnpm new:workflow <key>` adds an import and an entry here. */
import { briefMorning } from "./brief-morning";
import { financeDailyPnl } from "./finance-daily-pnl";
import type { WorkflowSteps } from "./runner";
// new:workflow import (the scaffold adds lines above this one)

export const RUNNERS: Record<string, WorkflowSteps> = {
  "finance.daily-pnl": financeDailyPnl,
  "brief.morning": briefMorning,
  // new:workflow runner (the scaffold adds lines above this one)
};

export { runWorkflow, startWorkflow, WorkflowWait, type StepCtx, type WorkflowDeps, type WorkflowSteps } from "./runner";
