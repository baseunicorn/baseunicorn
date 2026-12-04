> **v1 plan, Phases 0–5 done.** Remaining work moved to `docs/BUILD_PLAN_V2.md` (Phase 7 → V2-0b; Phase 6 desktop deferred pending decision D-V2-1).

# BaseUnicorn — Build Plan v1 (with Claude Code prompts)

Read `docs/ARCHITECTURE.md` first. That file is the design; this file is the order of work.
Total: about 7½ working days to a launchable v1 (web + Mac/Windows app), in 8 phases. Every phase ends with the site working and CI green.

## How to use this file (Varun)
1. Paste the **Kickoff prompt** once at the start of a session.
2. Paste one **phase prompt** at a time. Don't start the next phase until the current one's acceptance checks pass and you've read its report.
3. At each checkpoint, paste Claude Code's report back into the "Everything consumer" project chat for review.

---

## Kickoff prompt (paste first, every new session)
```
You are building BaseUnicorn. Read, in this order: CLAUDE.md, docs/ARCHITECTURE.md, docs/BUILD_PLAN.md, docs/DECISIONS.md.
ARCHITECTURE.md is the source of truth; if anything else disagrees, follow ARCHITECTURE.md and note the conflict in DECISIONS.md.

Standing rules:
- Prisma: `prisma db push` only, never `prisma migrate`. Use a non-production database (a separate Neon branch or local Postgres).
- Models are decided: smart tier = Sonnet for agent loops and reasoning; fast tier = Haiku for extraction, classification and bulk. Model IDs from env. Don't suggest alternatives.
- Zod for every shared type; infer TS types from Zod.
- Simplest thing that meets the acceptance check. No new frameworks or services without writing the reason in DECISIONS.md first.
- Money in integer minor units. Every brand-owned query filters by brandId.
- Never commit secrets. Never remove a test to make CI pass.
- Work on the branch named in the phase. One commit per step with a clear message. CI must be green at every commit.
- Before each step, restate its acceptance check in one sentence. After each step, run the checks and tick the box here.
- If you think the design is wrong, say so with reasons and a proposal before building around it.
- At the end of a phase, stop and write a report: what changed, what got deleted, test and eval results, open questions, and anything risky.

Reply with a one-paragraph summary of the plan and wait for the phase prompt.
```

---

## Phase 0 — Clean base (½ day) · branch `v1/base`
Goal: same product as today on the new structure, with the legacy runtime and extra infrastructure gone.

- [x] Monorepo layout from ARCHITECTURE §4: `apps/web`, `packages/{core,connectors,engine,mcp}`; pnpm workspace + TS project references; shared tsconfig, eslint, vitest (done with source-level workspace packages instead of project references, see DECISIONS)
- [x] Move kit engine, costing, names, compliance, schemas into `packages/core`; merge the duplicated Zod schemas
- [x] One Prisma schema in `packages/core` with the **identity, front-door and brand-graph** models from §8 (engine, connector and ops models come in later phases); `db push` to a fresh database
- [x] Delete the legacy external-runtime integration: its CLI wrapper in `web/lib`, its env vars, its Dockerfile and compose service, the runtime config yaml in `company/`, and the web hire/approval code that depends on it (the hire button shows "coming soon" until Phase 3)
- [x] Delete BullMQ, ioredis, the kit worker and Redis from compose; kit generation stays inline streaming
- [x] Move python generators to `scripts/archive/`
- [x] Remove the legacy runtime's name from README, docs, UI copy and the CLAUDE.md rules; rewrite CLAUDE.md to point to ARCHITECTURE.md
- [x] `core/runtime.ts` (mode → capabilities, ARCHITECTURE §10.2), `core/storage.ts` (local | s3), `core/notify.ts` (email | os | none). `BASEUNICORN_MODE` env, default `selfhost`. Add a lint rule or test that only `runtime.ts` reads the mode
- [x] Next.js `output: "standalone"` build working (the desktop app bundles it later)
- [x] compose = postgres + web; CI = install → typecheck → lint → test → build

Acceptance (verified 3 Dec 2026 on the standalone build against a fresh local Postgres; Docker image build not yet verified): landing, idea → kit flow, sign-in and pricing work as before; all existing kit and compliance tests pass; `grep -ri` for the legacy runtime's name returns nothing outside `.git`.

**Prompt**
```
Phase 0 from docs/BUILD_PLAN.md on branch v1/base. Restructure to the layout in ARCHITECTURE §4 and remove the legacy external agent runtime integration completely (the CLI wrapper in web/lib, its env vars, Dockerfile, compose service, the runtime yaml in company/, and code that depends on it), plus BullMQ/Redis. Keep behaviour identical for the landing page, kit flow, auth and pricing. Use a fresh non-production database for db push. Stop after Phase 0 and report.
```

---

## Phase 1 — Engine core (1 day) · branch `v1/engine`
Goal: a working, tested agent loop with approvals, using a scripted model.

- [x] Add engine models from §8 (Workspace, Membership and UsageLedger already landed in Phase 0): Agent, Trigger, Task, TaskComment, Run, Approval, Event, Job, UsageLedger
- [x] `packages/engine/src/queue.ts`: claim with `FOR UPDATE SKIP LOCKED`, backoff, stale-lock release, dedupeKey
- [x] `model.ts`: `ModelClient` interface, Anthropic implementation (prompt caching on system + tools), `ScriptedModel` for tests
- [x] `core/tools`: `defineTool` + registry; work tools (`create_task`, `comment`, `complete_task`, `ask_founder`, `read_skill`, `read_pack_rules`); port the 3 old MCP servers' logic as core tools (compliance, suppliers, brand graph)
- [x] `loop.ts`, `approvals.ts` (park, decide, resume), budgets, limits, autonomy ladder (§6.2, §6.6), delegation rules (§6.3)
- [x] `packages/mcp`: one MCP server (stdio + HTTP) exporting the core tools; delete the 3 old MCP packages
- [x] `worker.ts`: `pnpm engine` runs N workers (configurable; desktop uses 2) + a tick every 60 s
- [x] Scheduler catch-up when `capabilities.catchUp`: after a gap (sleep), run each missed cron trigger once, not once per missed slot

Acceptance (verified 4 Dec 2026: 26 engine tests + 4 MCP tests against a local test Postgres): every loop test listed in ARCHITECTURE §12 passes with `ScriptedModel`; the MCP server lists and runs the compliance tool in a test.

**Prompt**
```
Phase 1 from docs/BUILD_PLAN.md on branch v1/engine. Build the engine exactly as ARCHITECTURE §6 describes: Postgres queue, ModelClient (Anthropic + ScriptedModel), tool registry, agent loop, approvals with resume, budgets, limits, autonomy ladder and delegation rules. Port the three old MCP servers into core tools and replace them with one packages/mcp server. Write the loop tests from §12 first, then make them pass. Stop after Phase 1 and report, including any part of the loop design you'd change.
```

---

## Phase 2 — Content v1 (½ day) · branch `v1/content`
Goal: `company/` speaks our own format, is validated, and declares plans, connectors and triggers.

- [x] Zod schema for `baseunicorn/v1` front-matter (§9); converter script for all agents, teams, skills and packs
- [x] `pnpm content:check` and `pnpm content:build` (→ `packages/core/generated/content.json`), both wired into CI
- [x] Add `plan`, `tools`, `connectors` and `triggers` to the 6 v1 ops agents in §7.4 and to the Brand CEO
- [x] `engine/src/hire.ts`: create a brand's Agents and Triggers from content, filtered by plan

Acceptance (verified 4 Dec 2026: content:check passes on company/; 5 hire tests against the local test Postgres; the broken fixture in `packages/core/test/fixtures/broken-company` fails with one line per fault): content:check passes; hire on a test brand creates the right agents per plan; one deliberately broken fixture fails the check with a clear message.

**Prompt**
```
Phase 2 from docs/BUILD_PLAN.md on branch v1/content. Define the baseunicorn/v1 content schema (ARCHITECTURE §9) in Zod, convert everything in company/ with a script (don't hand-edit 106 files), add content:check and content:build to CI, give the v1 ops agents from §7.4 their plan, tools, connectors and triggers, and build hire.ts. Stop and report: how many skills are stub/draft/ready, and which agents reference tools that don't exist yet.
```

---

## Phase 3 — Free tools + store audit (1 day) · branch `v1/front-door`
Goal: the acquisition funnel from ARCHITECTURE §1.3 and §5, cheap to run.

- [x] `core/free`: names (reuse `kit/names.ts`), domain via RDAP with a 24 h cache, trademark knockout (registry deep links + local similarity), identity-lite (curated palettes checked to 4.5:1 contrast, curated OFL font pairs, SVG wordmark + monogram, PNG/SVG export, one-page brand sheet)
- [x] `core/audit`: store audit from a public store URL (listing quality, price/margin estimate, pack label checks where available, returns/RTO risk signals, growth gaps) + one smart-tier summary
- [x] `ToolResult` and `Lead` models; shareable `/r/[slug]`; SEO pages under `/tools/*`; per-IP rate limits
- [x] Every result ends with the next step in the funnel (save → kit → audit → connect store)
- [x] PostHog events for each funnel step

Acceptance: each tool returns in under 5 s (audit under 60 s); the cost per use is logged and the free tools stay within the budget in §5; results are shareable; tests cover RDAP parsing, contrast checks and audit rules with fixtures.

Acceptance (verified 4 Dec 2026 on the dev server against a local Postgres, no API key so model calls were not exercised live): trademark and identity ~1 ms server time, names 5-7 ms (engine), domain 0.75-1.45 s uncached, audit 0.9-2.1 s on three live Shopify stores; cost per use logged in `FreeToolUse`; every result shareable at `/r/<slug>`; 52 core tests (RDAP on recorded payloads, contrast, names filter, trademark, audit rules on fixtures, scripted model cost) + 2 web tests. Live Haiku/Sonnet latency and cost still to be measured with a key (see DECISIONS).

- [x] Follow-up: live latency and cost measured 4 Dec 2026 (`packages/core/scripts/measure-free-tools.ts`, 3 names + 3 audits + 2 Haiku probes). Names (Haiku, thinking off): 3.4-4.2 s, ~450 in / ~500 out tokens, ~$0.0003 per use. Audit (Sonnet, low effort): 3.7-5.1 s, 840-1,460 in / 200-300 out tokens, $0.004-0.006 per use. Both inside §5 and the < 5 s / < 60 s targets

**Prompt**
```
Phase 3 from docs/BUILD_PLAN.md on branch v1/front-door. Build the free tools and store audit from ARCHITECTURE §1.3 and §5. Keep them cheap: deterministic first, at most one fast-tier call for names and one smart-tier call for the audit summary, no image models. Add shareable results, SEO tool pages, rate limits and funnel analytics. Stop and report with the measured latency and model cost per tool.
```

---

## Phase 4 — Shopify connector + operating data (1½ days) · branch `v1/shopify`
Goal: the moat starts working. A real store's data flows in and becomes metrics agents can use.

- [x] Connector, operating-data and Integration/SyncLog models from §8
- [x] `packages/connectors/shopify`: OAuth app install, full + incremental sync (products, variants, inventory, orders, customers, refunds), webhooks (orders, fulfillments, inventory) with HMAC verification, encrypted tokens
- [x] `core/ops`: CM1/CM2/CM3 per order, RTO %, days of cover, sales velocity, payout gaps (where data exists), daily KPI snapshot
- [x] Derived events after each sync (§6.4) → `process_event` → triggers → tasks
- [x] Ops tools: `query_sales`, `query_inventory`, `query_orders`, `query_pnl`, `draft_po` (write), `shopify_update_price` / `shopify_create_discount` (irreversible; `_` not `.`, see DECISIONS)
- [x] Polling path: when `capabilities.webhooks` is false, incremental sync every `pollEvery` produces the same events webhooks would (test: same fixture → same events either way)
- [x] OAuth broker route (`/api/oauth/<connector>/start|callback`) that can hand the token to the desktop app via `baseunicorn://connected?...` instead of storing it (stores nothing in that flow)
- [x] `pnpm seed:demo`: 90 days of realistic demo data for a demo brand
- [ ] Follow-up for Varun's checkpoint: run `pnpm shopify:connect` (admin token) and the OAuth install against a real Shopify dev store; compare the printed 30-day numbers with Shopify's reports. The GraphQL queries are tested against hand-built payloads in Shopify's documented shape, not yet against a live store

Acceptance: connecting a Shopify dev store syncs data and is idempotent (running it twice changes nothing); webhooks create events, and polling creates the same events; ops metrics match hand-calculated fixtures; the demo seed powers every metric.

**Prompt**
```
Phase 4 from docs/BUILD_PLAN.md on branch v1/shopify. Build the Shopify connector to the contract in ARCHITECTURE §7.1, the normalised operating data in §7.3 and §8, the ops metrics, the derived events and the ops tools. Sync must be idempotent and webhooks HMAC-verified. Add pnpm seed:demo with 90 days of realistic data. Test normalisers with recorded payloads and metrics against hand-calculated fixtures. Stop and report.
```

---

## Phase 5 — The cockpit (1 day) · branch `v1/cockpit`
Goal: a founder can run a brand from one screen.

- [x] Workspaces and brands, membership roles, plan entitlements from `core/plans.ts` (trial = Growth for 14 days)
- [x] Hire flow: create brand → connect Shopify (or use demo data) → hire (Phase 2) → kickoff task for the Brand CEO
- [x] Screens from §11: Today (brief, approvals, questions), Tasks, Team (org chart, status, spend, autonomy controls), Runs (transcript viewer), Data (orders, inventory, P&L, RTO), Connections, Settings
- [x] Approval card: what, why, exact payload, amount, approve/reject with a note; email digest via Resend
- [x] The v1 ops routines from §7.4 running end to end on the demo brand (tested with a scripted model; screen-recording script in `docs/DEMO_SCRIPT.md`)
- [ ] Follow-up for Varun's checkpoint: record the demo with a real `ANTHROPIC_API_KEY` and `pnpm engine` running (DEMO_SCRIPT.md). Not yet run with the live model

Acceptance (the v1 demo): new user → demo brand → hire → next tick produces a morning brief with correct numbers → a low-stock event produces a reorder proposal and a PO approval → approve → the run resumes and completes → everything is visible in Runs.

**Prompt**
```
Phase 5 from docs/BUILD_PLAN.md on branch v1/cockpit. Build workspaces, entitlements, the hire flow and the cockpit screens in ARCHITECTURE §11, with the approval card and email digest. Make the six v1 ops routines in §7.4 run end to end on the demo brand. Keep the UI simple and fast (poll every 3 s; no websockets). Stop and report with a screen recording script for the v1 demo path.
```

---

## Phase 6 — Desktop app (1½ days) · branch `v1/desktop`
Goal: the same product as a Mac/Windows download, with Local and Cloud modes (ARCHITECTURE §10.3).

- [ ] `apps/desktop`: Electron + electron-builder; main/preload split; preload exposes only notify, openExternal, getMode
- [ ] First-run mode picker; Cloud mode = window on `app.baseunicorn.com`
- [ ] Local mode: embedded Postgres (random port, OS app-data folder), app server (Next standalone) and engine in separate utility processes; window loads 127.0.0.1 with a per-launch token; Host-header check
- [ ] Local owner auth (no login screen); AI key and secrets key stored with Electron `safeStorage`
- [ ] Deep links: `baseunicorn://import?kit=<slug>` (open a web kit in the app) and `baseunicorn://connected` (OAuth hand-off)
- [ ] Tray: agent status, pending approvals count, "paused while asleep" note; OS notifications for approvals and the morning brief
- [ ] Update flow: backup data folder (keep 5) → additive `prisma db push` → fail safe with a clear message
- [ ] Builds: Mac arm64 + x64 (dmg), Windows x64 (nsis); signing + notarisation wired through CI secrets (Varun provides the accounts); auto-update from GitHub Releases
- [ ] "Download for Mac / Windows" on the website and after every free-tool result

Acceptance: on a clean Mac and a clean Windows machine: install → Local mode → paste key → open a kit from the website via the deep link → demo brand → morning brief runs → approval notification → approve → done. Quit and relaunch keeps all data. Install an update with an additive schema change → data intact, backup created.

**Prompt**
```
Phase 6 from docs/BUILD_PLAN.md on branch v1/desktop. Build apps/desktop exactly as ARCHITECTURE §10.3 describes: Electron shell with Local and Cloud modes, embedded Postgres, the Next standalone server and the engine in separate utility processes, local-owner auth, safeStorage for keys, deep links, tray + OS notifications, the backup-then-additive-db-push update flow, and electron-builder targets for Mac (arm64 + x64) and Windows x64 with signing hooks driven by CI secrets. Keep the preload bridge minimal. Mode differences must go through core/runtime.ts capabilities only. Stop and report with installer sizes, cold-start time and idle memory use.
```

---

## Phase 7 — Evals, hardening, ship (1 day) · branch `v1/ship`
- [ ] Golden evals 1–6 from §12 (`pnpm eval`), results logged with pass rate and cost
- [ ] Security pass from §13: brandId scoping on every query, role checks, rate limits, webhook verification, no PII bulk-sent to the model
- [ ] Dockerfile (one image) + compose (postgres, web, engine) verified on a clean machine; engine deployed on Railway/Fly against Neon; Vercel on baseunicorn.com
- [ ] README rewrite: what it is, free tools, quickstart (`docker compose up`), architecture diagram, contribute, licence; THIRD_PARTY_NOTICES for bundled fonts and any MIT/BSD code
- [ ] Desktop: signed + notarised builds published to GitHub Releases; auto-update tested from v1.0.0-rc to v1.0.0
- [ ] Tag v1.0.0, release notes, good-first-issues created on GitHub

Acceptance: all evals pass (6/6) at a recorded cost; a clean-machine install works by following only the README; production smoke test of the v1 demo path.

**Prompt**
```
Phase 7 from docs/BUILD_PLAN.md on branch v1/ship. Implement golden evals 1–6 from ARCHITECTURE §12 and run them; do the security pass in §13; make the one-image Docker setup work on a clean machine; deploy the engine worker and point Vercel at baseunicorn.com; publish signed desktop builds; rewrite the README for founders and contributors (web, desktop and self-host install paths). Stop and report with eval pass rates and cost, and a go/no-go list for launch.
```

---

## After v1 (in order)
1. Billing: Stripe + Razorpay subscriptions, usage metering from `UsageLedger`, credit caps enforced
2. Connectors: Razorpay/Stripe payouts → Shiprocket/ShipStation → Meta Ads → Google Ads → Amazon
3. Packs: verify the top rules of in-food-supplements; add in-beauty, us-supplements, us-beauty
   - Progress (3 Dec 2026): in-food-supplements has 11 FSSAI rules `verified` against the primary regulation texts, each with a regulation `citation:`; Varun/consultant sign-off still pending (see the pack's PACK.md). Legal Metrology, GST, EPR, trademark and ASCI rules stay `unverified`
4. Hero skills reviewed with real numbers (Varun's playbook brain dump)
5. "Move to Cloud" export/import bundle between desktop and Cloud
6. Partner network (designers, CMs, labs) for the work agents can't do

## Checkpoints for Varun
| After | You check |
|---|---|
| Phase 0 | The site still works; nothing user-facing broke |
| Phase 2 | The list of agents per plan matches how you'd staff a real brand |
| Phase 3 | Try every free tool yourself; is it good enough to share on LinkedIn? |
| Phase 4 | Connect a real or dev Shopify store; do the numbers match Shopify's reports? |
| Phase 5 | Run the v1 demo path end to end; would you pay ₹999/month for it? |
| Phase 6 | Install the app on your Mac and a Windows laptop; does it feel like a real app? (Buy the Apple Developer account and Windows signing before this phase) |
| Phase 7 | Go/no-go for launch |
