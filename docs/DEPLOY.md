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

## Before calling a release done
- `pnpm eval` against a throwaway database passes 6/6 (results in `packages/engine/evals/results.md`).
- Production smoke of the demo path: sign up → new brand → load demo data → hire the team → the morning brief
  runs → a low-stock reorder asks for approval → approve → the run finishes (`docs/DEMO_SCRIPT.md`).
