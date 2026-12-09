# Engine tick (Cloudflare Worker)

A tiny program that runs on Cloudflare's free plan and, **once a minute**, tells BaseUnicorn "check for work now".
It sends one request to `https://baseunicorn.com/api/engine/run` with the secret password `CRON_SECRET`. The real
work (morning brief, alerts, agent runs) still happens on Vercel. This worker reads and changes nothing itself.

Why: Vercel's free plan only allows a daily schedule, and GitHub's 5-minute schedule often runs late. The 08:00
WhatsApp brief and alerts need a reliable every-minute wake-up. GitHub's schedule stays on as a backup; extra
wake-ups are harmless.

## What you need
- A free Cloudflare account (sign up at dash.cloudflare.com if you don't have one).
- The `CRON_SECRET` value that is set on Vercel → Project → Settings → Environment Variables → Production.
  If Vercel hides it (marked "Sensitive"), make a new one with `openssl rand -hex 32`, then put the **same** new value
  in three places: Vercel Production (then redeploy), GitHub → repo Settings → Secrets → Actions → `CRON_SECRET`,
  and Cloudflare (step 2 below).

## Deploy (one time, about 5 minutes)
Open Terminal. Each line below is one command; paste it, press Enter, wait for it to finish. Each one starts by
telling Terminal where Node is, because your Terminal doesn't find it on its own.

First get the latest code:

```bash
cd ~/Desktop/mogulos && git checkout main && git pull
```

1. **Log in to Cloudflare.** A browser tab opens; click **Allow**.

```bash
export PATH="/Users/varunrao/.nvm/versions/node/v22.23.2/bin:$PATH" && cd ~/Desktop/mogulos/deploy/cloudflare-engine-tick && npx -y wrangler login
```

2. **Store the secret.** It asks "Enter a secret value": paste `CRON_SECRET` and press Enter. Nothing shows while
   you paste; that is normal. If it asks to create the worker, answer **Y**.

```bash
export PATH="/Users/varunrao/.nvm/versions/node/v22.23.2/bin:$PATH" && cd ~/Desktop/mogulos/deploy/cloudflare-engine-tick && npx -y wrangler secret put CRON_SECRET
```

3. **Turn it on.** The output should end with a line showing the schedule `* * * * *`.

```bash
export PATH="/Users/varunrao/.nvm/versions/node/v22.23.2/bin:$PATH" && cd ~/Desktop/mogulos/deploy/cloudflare-engine-tick && npx -y wrangler deploy
```

## Check it works
**Watch it live.** Within a minute you should see a line like `engine -> 202 in 180 ms` once a minute. Press
Ctrl+C to stop watching (the worker keeps running).

```bash
export PATH="/Users/varunrao/.nvm/versions/node/v22.23.2/bin:$PATH" && cd ~/Desktop/mogulos/deploy/cloudflare-engine-tick && npx -y wrangler tail
```

- `engine -> 202`: working.
- `engine -> 401`: the secret doesn't match Vercel's. Repeat step 2 with the right value (no redeploy needed).
- `engine -> 503`: Vercel has no `CRON_SECRET` on Production, or the call reached a Preview deployment.
- `CRON_SECRET is not set`: step 2 was skipped.

You can also see past runs in the Cloudflare dashboard: Workers & Pages → `baseunicorn-engine-tick` → Logs.

**Check the engine itself.** This asks the engine to work and wait, then prints how many jobs it ran. It asks for
the secret without showing it or saving it in Terminal history.

```bash
read -s "S?CRON_SECRET: " && curl -s -X POST -H "Authorization: Bearer $S" "https://baseunicorn.com/api/engine/run?wait=1"; echo; unset S
```

## Change or stop it
- New secret: run step 2 again with the new value.
- Pause: Cloudflare dashboard → Workers & Pages → `baseunicorn-engine-tick` → Settings → Triggers → delete the cron.
  Running step 3 again puts it back.
- Remove completely:

```bash
export PATH="/Users/varunrao/.nvm/versions/node/v22.23.2/bin:$PATH" && cd ~/Desktop/mogulos/deploy/cloudflare-engine-tick && npx -y wrangler delete
```

## Cost and limits
Free. Cloudflare's free plan allows 100,000 worker runs a day and 5 schedules per account; this uses 1,440 runs a
day and 1 schedule. `wrangler` (Cloudflare's own command-line tool) is downloaded by `npx` when you run it; it is not
added to the BaseUnicorn code.

## For developers
`src/index.ts` is the whole worker: a `scheduled` handler (POST with `Authorization: Bearer ${CRON_SECRET}`, 25 s
timeout, 200/202 = success, anything else throws so the run shows as failed) and a `fetch` handler that returns 404.
Optional `ENGINE_URL` var overrides the target (see `wrangler.toml`). It is outside the pnpm workspace, so CI
doesn't build or lint it; `wrangler deploy` bundles it.
