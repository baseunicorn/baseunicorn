# Build plan: v0.1 in 2 days

Claude Code: work top to bottom. Tick `[x]` when a task's acceptance check passes, then commit. Run `/next-task` to pick up the next one.

## Day 0: setup (Varun, ~30 min)
- [x] Buy baseunicorn.com (bought 3 Dec 2026)
- [ ] Run an IP India public search for "BASEUNICORN" (classes 9, 35, 42)
- [x] Create a public GitHub repo `baseunicorn` (MIT) and push this kit
- [ ] Install Node 24, pnpm, Docker. Get an Anthropic API key
- [ ] Optional keys: Shopify dev store (Partner account), Razorpay test keys, Google Ads dev token, Meta app token, Shiprocket test account
- [ ] Record the playbook brain dump (docs/PLAYBOOK_INTAKE.md)
- [ ] Turn on email sign-up on https://mogulos.vercel.app (database is already connected; only the email sender is missing):
  1. Create a Resend account at https://resend.com → API Keys → create a key with Sending access (starts with `re_`)
  2. Verify a sending domain in Resend → Domains (add its DNS records at your registrar). Without a verified domain, the test sender `onboarding@resend.dev` only delivers to your own Resend email
  3. From `web/`, run `vercel env add AUTH_RESEND_KEY production` and `vercel env add AUTH_EMAIL_FROM production` (`BaseUnicorn <login@baseunicorn.com>`; verify baseunicorn.com in step 2), or add both in Vercel → mogulos (the project keeps its old name until renamed) → Settings → Environment Variables
  4. Ask Claude to redeploy and test a real sign-in

## Day 1: engine and company package
### 1. Package loads (09:00–10:00)
- [x] `pnpm` workspace root: `package.json` with workspaces `web`, `mcp/*`
- [x] Run `python3 scripts/inventory.py` (regenerates teams, agents, stubs and spec)
- [x] `scripts/verify-package.sh` passes (front-matter lint, every skill referenced by an agent exists, no broken `includes`)
- [x] **Acceptance (verified 2 Dec 2026, Paperclip 2026.824.1: 34 agents, 106 skills, org chart correct):** `npx paperclipai onboard --yes`, then `npx paperclipai company import ./company --target new --yes`. Company shows 12 teams and 34 agents with no errors

### 2. Reused skills (10:00–12:00)
- [ ] Adapt about 25 marketing and growth skills from coreyhaines31/marketingskills (MIT) into our stubs, e.g. email-flows, seo-aeo, pr-pitch, creative-testing-loop, organic-social-calendar, pricing-ladder, competitor-teardown, affiliate-program, reviews-and-ugc
- [ ] Use msitarzewski/agency-agents (MIT) e-commerce agents as reference to enrich agent prompts
- [x] **Acceptance:** at least 60 skills have `status: draft` or `ready`. None reads like a generic template (spot-check 10)

### 3. Hero skills from Varun's playbook (12:00–16:00)
- [x] Write the 15 hero skills (list in COMPANY_PACKAGE_SPEC.md) using SKILL_TEMPLATE.md — drafted from the kit and research; flagged `reviewed_by: pending` until Varun adds his brain-dump numbers
- [ ] Varun reviews the numbers and decision rules (a 30-min call or async)
- [ ] **Acceptance:** all 15 are `ready`, each with real thresholds and an approval section

### 4. Packs (16:00–17:30)
- [x] `in-food-supplements`: verify the top 10 rules against primary sources (fssai.gov.in, Legal Metrology rules, CPCB EPR portal). Set `status: verified` with `source` pointing at the primary PDF/page — 11 FSSAI rules verified 3 Dec 2026 with regulation citations; **Varun/consultant sign-off still pending** (see PACK.md). Legal Metrology, EPR, GST rules stay unverified (DoCA site unreachable)
- [x] Add references/fssai-label-checklist.md (a CC BY-SA summary)
- [x] **Acceptance:** at least 10 verified rules, and every rule has a source and as_of

### 5. MCP (17:30–21:00)
- [x] `mcp/shared`: Zod schemas (LabelJson, Finding, Supplier, Rfq)
- [x] `mcp/compliance-engine`: list_packs, check_label, check_claims, required_licences, with unit tests on 3 sample labels (pass, fix, blocked)
- [x] `mcp/brand-graph`: Prisma models, the CRUD tools above, SQLite dev
- [x] `mcp/supplier-graph` v0: search over seed CSV, plus a web-search fallback and draft_rfq
- [x] `deploy/mcp.json`: Shopify, Razorpay, Google Ads, Meta, Shiprocket, plus our 3 servers (Meta + Shiprocket documented in docs/MCP_SETUP.md — configure per vendor)
- [ ] **Acceptance:** in Paperclip, assign `compliance-officer` the task "check label for SKU X". It calls `check_label` and posts a cited table

## Day 2: front door, proof, launch
### 6. Web app (09:00–14:00)
- [x] Scaffold Next.js, Tailwind, Prisma (`db push`), Auth.js, BullMQ
- [x] Landing, /start, idea and brand forms, the /kit/[id] streaming page, signup claim, /pricing with waitlist, /oss
- [x] Kit generator job with the 10 sections (WEB_APP_SPEC). Haiku extracts, Sonnet reasons
- [x] "Hire your company" calls Paperclip import and creates the kickoff task
- [ ] **Acceptance:** a fresh user goes idea → kit in under 90 s → signup → company created in Paperclip

### 7. One-command install (14:00–15:00)
- [x] `deploy/docker-compose.yml` (profile `core`: paperclip, web, postgres, redis) and `.env.example`
- [ ] **Acceptance:** `docker compose --profile core up` on a clean machine gives a working app at localhost

### 8. Real-product proof (15:00–17:00)
- [ ] Take Varun's chosen product through: brand kit, then RFQ drafts, then label check, then Shopify store set up through MCP
- [ ] Screen-record it (the raw footage for the launch video). Capture the numbers

### 9. Launch (17:00–21:00)
- [x] README (hero GIF still to record): 60-second quickstart, what's inside (12 teams / 34 agents / 100+ skills / packs), contribute section, licence
- [ ] PR to github.com/paperclipai/companies adding `baseunicorn-brand`
- [ ] Deploy web to production (Railway or Vercel plus a managed Postgres and Redis)
- [ ] Publish: X/LinkedIn thread, D2C communities (share numbers, not a pitch), Product Hunt (schedule), vlog episode
- [ ] **Acceptance:** live URL, public repo, catalog PR open

## Backlog (not v0.1)
Hosted multi-tenant and billing · supplier self-onboarding · in-beauty / us-supplements / us-beauty packs · systems-of-record compose profile · quick-commerce PO reconciliation automation · WhatsApp BSP integration · creator marketplace · morning brief email
