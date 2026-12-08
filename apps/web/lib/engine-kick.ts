/**
 * Wakes the serverless engine (DECISIONS 2026-12-05). There is no always-on worker, so the queue is drained:
 *  - after every cockpit action and Shopify webhook (work starts at once),
 *  - when a brand page loads (at most once a minute per server instance),
 *  - by schedulers calling /api/engine/run (Vercel's daily cron for the morning brief; GitHub every 5 min, best effort).
 * The drain runs after the response is sent (next/server `after`), so pages never wait for it. Several drains at once
 * are safe: jobs are claimed with FOR UPDATE SKIP LOCKED and a run is leased to one driver.
 */
import { after } from "next/server";
import { AnthropicModel } from "@baseunicorn/engine/model";
import { drainQueue } from "@baseunicorn/engine/worker";
import { webContent } from "@/lib/cockpit";
import { engineGate } from "@/lib/engine-guard";

/** Stop starting new jobs after this; the function limit (maxDuration 300) leaves room for the last one. */
export const START_BUDGET_MS = 200_000;

export function drainNow() {
  // Preview shares the production database: only an allowed deployment may run jobs (lib/engine-guard.ts).
  const gate = engineGate();
  if (!gate.allowed) throw new Error(gate.reason);
  // company/ is not on disk in a Vercel function: agents read the compiled copy bundled into the build.
  return drainQueue({ deps: { model: new AnthropicModel(), content: webContent() }, startBudgetMs: START_BUDGET_MS });
}

async function drainLogged() {
  try {
    const r = await drainNow();
    if (r.jobs) console.info(`[engine] drained ${r.jobs} job(s) in ${r.ms} ms${r.drained ? "" : " (more queued)"}`);
  } catch (e) {
    console.error("[engine] drain failed", e);
  }
}

let lastKick = 0;
/** Queue a drain for after this response. `minGapMs` throttles per server instance (page loads poll every 3 s). */
export function kickEngine(opts: { minGapMs?: number } = {}) {
  if (!engineGate().allowed) return;
  const now = Date.now();
  if (opts.minGapMs && now - lastKick < opts.minGapMs) return;
  lastKick = now;
  try {
    after(drainLogged);
  } catch (e) {
    console.error("[engine] could not schedule a drain", e);
  }
}
