/**
 * @baseunicorn/engine — agent loop, approvals, Postgres job queue, scheduler and events (ARCHITECTURE §6).
 * apps/web may only enqueue work and decide approvals; it never runs agents.
 */
export { enqueue } from "./queue";
export { decideApproval, resumeRun, runTask, type EngineDeps, type RunOutcome } from "./loop";
export { setAutonomy, levelFor, needsApproval, type Level } from "./policy";
export { emitEvent, processEvent, tick } from "./triggers";
export { emitDerived, requestSync, scheduleSyncs, syncConnector, syncJob } from "./sync";
export { hire, type HireResult } from "./hire";
export { AnthropicModel, ScriptedModel, type ModelClient } from "./model";
export * from "./cockpit";
export { seedDemo, DEMO_BRAND_ID } from "./demo";
