/**
 * Wakes the BaseUnicorn engine once a minute (DECISIONS 2026-12-09). Cloudflare runs `scheduled` on the cron in
 * wrangler.toml; it sends one authenticated POST to /api/engine/run, which answers 202 at once and does the work on
 * Vercel. Nothing here touches data. The secret comes from `wrangler secret put CRON_SECRET` and is never logged.
 *
 * Deployed on its own with `npx wrangler deploy` (see README.md); it is not part of the pnpm workspace or CI.
 */

interface Env {
  CRON_SECRET?: string;
  /** Optional override, e.g. a staging URL. Defaults to production. */
  ENGINE_URL?: string;
}

const DEFAULT_URL = "https://baseunicorn.com/api/engine/run";
const TIMEOUT_MS = 25_000;

async function wake(env: Env): Promise<void> {
  if (!env.CRON_SECRET) throw new Error("CRON_SECRET is not set: run `npx wrangler secret put CRON_SECRET`");
  const url = env.ENGINE_URL || DEFAULT_URL;
  const started = Date.now();
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.CRON_SECRET}`, "User-Agent": "baseunicorn-engine-tick" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const ms = Date.now() - started;
  if (res.status === 202 || res.status === 200) {
    console.log(`engine -> ${res.status} in ${ms} ms`);
    return;
  }
  // The body is our own short error message (e.g. "Unauthorized"); it never contains the secret.
  const body = (await res.text()).slice(0, 200);
  throw new Error(`engine -> ${res.status} in ${ms} ms: ${body}`);
}

export default {
  // Throwing marks this run as failed in Cloudflare's dashboard (Workers → baseunicorn-engine-tick → Logs).
  async scheduled(_event: unknown, env: Env): Promise<void> {
    await wake(env);
  },
  // Nothing public: any visit to the worker's own address gets 404.
  async fetch(): Promise<Response> {
    return new Response("Not found", { status: 404 });
  },
};
