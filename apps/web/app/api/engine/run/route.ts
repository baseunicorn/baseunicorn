/**
 * The engine without an always-on worker (DECISIONS 2026-12-04): a scheduler calls this every minute with
 * `Authorization: Bearer <CRON_SECRET>`. It answers 202 at once (free schedulers stop waiting after ~30 s) and, after
 * the response, queues the scheduler tick and works through due jobs (agent runs, approvals resumed, syncs, events)
 * for up to START_BUDGET_MS. `?wait=1` drains before answering and returns the counts (for a manual check). An always-on `pnpm engine` worker can
 * share the same queue safely (FOR UPDATE SKIP LOCKED).
 */
import { after } from "next/server";
import { AnthropicModel } from "@baseunicorn/engine/model";
import { drainQueue } from "@baseunicorn/engine/worker";
import { cronAuthorized } from "@/lib/cron-auth";
import { fail, json } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;
/** Stop starting new jobs after this, leaving room for the last one to finish inside maxDuration. */
const START_BUDGET_MS = 200_000;

async function run(req: Request) {
  if (!process.env.CRON_SECRET) return fail("The engine endpoint is off: set CRON_SECRET on this deployment", 503);
  if (!cronAuthorized(req)) return fail("Unauthorized", 401);
  const drain = () => drainQueue({ deps: { model: new AnthropicModel() }, startBudgetMs: START_BUDGET_MS });
  if (new URL(req.url).searchParams.get("wait") === "1") return json(await drain());
  after(async () => {
    try {
      const r = await drain();
      if (r.jobs) console.info(`[engine] drained ${r.jobs} job(s) in ${r.ms} ms${r.drained ? "" : " (more queued)"}`);
    } catch (e) {
      console.error("[engine] drain failed", e);
    }
  });
  return json({ started: true }, 202);
}

export const GET = run;
export const POST = run;
