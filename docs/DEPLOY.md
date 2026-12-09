# Deploying BaseUnicorn

Three pieces: **Postgres**, the **web app** and the **engine** (the agent worker). They share one database and
the same secrets. Self-host runs all three with Docker Compose; the hosted service runs web on Vercel, the engine
on Fly.io and Postgres on Neon.

## Self-host (any machine with Docker)
```bash
git clone https://github.com/baseunicorn/baseunicorn && cd baseunicorn
cp .env.example .env        # set ANTHROPIC_API_KEY; set AUTH_SECRET to keep sign-ins across restarts
docker compose -f deploy/docker-compose.yml up --build -d
```
Open http://localhost:3000. Postgres, web and engine start in that order; both app containers apply the schema
with `prisma db push` on start. CI runs exactly these commands on a fresh machine on every pull request
(`.github/workflows/compose-smoke.yml`).

## Hosted (baseunicorn.com)
Same secrets everywhere: `DATABASE_URL`, `ENGINE_SECRET_KEY` (encrypts connector tokens: web writes them, the
engine reads them, so it must match), `ANTHROPIC_API_KEY`, `AUTH_SECRET`, `AUTH_RESEND_KEY` + `AUTH_EMAIL_FROM`
(sign-in and approval digests), and `BASEUNICORN_MODE=cloud`.

1. **Postgres (Neon).** Create a project in `aws-ap-south-1` with a `main` branch for production and a separate
   branch for development. Never point `pnpm eval`, tests or local dev at `main`.
2. **Engine (Fly.io).** Steps at the top of `deploy/fly.engine.toml`. One `shared-cpu-1x` 1 GB machine
   (about $5–7/month) runs four job loops plus the 60-second scheduler tick. It applies the schema on start.
3. **Web (Vercel).** Import the repo, root directory `apps/web`, add the env vars above, then
   Settings → Domains → add `baseunicorn.com` and `www.baseunicorn.com` and set the DNS records Vercel shows at your
   registrar. Set `NEXT_PUBLIC_SITE_URL=https://baseunicorn.com`. Shopify app URLs and webhooks then use that origin.

**Schema on each production deploy.** The web app's `build` script runs `apps/web/scripts/schema-push.mjs` before
`next build`. On a Vercel **production** build (`VERCEL_ENV=production`, i.e. a merge to `main`) it runs
`prisma db push` against the production database, using the direct connection `DATABASE_URL_UNPOOLED` when set, else
`DATABASE_URL`, so the new code never serves traffic against an old schema. Preview and Development builds, local
builds and CI skip it and print `[schema-push] skipped` (Preview shares the production database, so a branch must never
push its schema). It is **additive only**: it never passes `--accept-data-loss`. If a change would drop or alter data
(dropping a column or table, narrowing a type, a new required column on a table with rows), the push refuses, the build
fails with `[schema-push] FAILED: this schema change would drop or alter existing data`, and Vercel keeps serving the
previous deployment. Do that change by hand: preview the SQL read-only with
`prisma migrate diff --from-url "$DATABASE_URL_UNPOOLED" --to-schema-datamodel packages/core/prisma/schema.prisma --script`,
back up or migrate the affected data, apply it, then redeploy. Missing database URL in production also fails the build.

## No always-on server: run the engine inside the web app (free)
The engine can also run without its own machine. `GET /api/engine/run` (with `Authorization: Bearer <CRON_SECRET>`)
queues the scheduler tick and works through due jobs for up to 200 seconds, then returns.
1. Vercel → Settings → Environment Variables: `CRON_SECRET` (at least 32 characters, e.g. `openssl rand -hex 32`), Production. Redeploy.
2. Something calls it on a schedule. **Primary: a free Cloudflare Worker** (`deploy/cloudflare-engine-tick/`) sends one
   authenticated POST every minute; its README has the deploy steps (`npx wrangler login`, `secret put CRON_SECRET`
   with the same value as on Vercel, `deploy`). **Backup:** `.github/workflows/engine-tick.yml` does the same every
   5 minutes (repo secret `CRON_SECRET`); GitHub can start scheduled runs late and pauses them after 60 days without
   repo activity (re-enable under Actions). The work runs on Vercel either way; the schedulers only send the request,
   and extra calls are harmless. Any other scheduler works too: call `https://baseunicorn.com/api/engine/run` with
   header `Authorization: Bearer <CRON_SECRET>`; it answers 202 at once. `?wait=1` waits and returns the counts, for a
   manual check.
3. Only the Production deployment drains the queue (`lib/engine-guard.ts`). Preview shares the production database,
   so on Preview the endpoint answers 503 and page loads don't start a drain. Set `ENGINE_ON_PREVIEW=1` on Preview
   only after Preview has its own database.

What wakes it, most reliable first: every cockpit action and Shopify webhook (work starts at once), the Cloudflare
Worker every minute, brand page loads (at most once a minute per instance), Vercel's daily cron at 02:30 UTC / 08:00 IST
(`apps/web/vercel.json`; Hobby runs it within that hour) as a second net for the morning brief, and the GitHub schedule
every 5 minutes (best effort: it may not fire at all). A drain always
catches up a routine whose slot passed since the last one. A run longer than the function limit resumes on a later call from
its saved transcript. An always-on worker (Fly, Docker) can be added later; both share the queue safely.

## Before calling a release done
- `pnpm eval` against a throwaway database passes 6/6 (results in `packages/engine/evals/results.md`).
- Production smoke of the demo path: sign up → new brand → load demo data → hire the team → the morning brief
  runs → a low-stock reorder asks for approval → approve → the run finishes (`docs/DEMO_SCRIPT.md`).
