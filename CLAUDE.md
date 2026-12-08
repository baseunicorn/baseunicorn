# CLAUDE.md — rules for building BaseUnicorn

## Start of every session (in this order, nothing more)
1. `IDEA.md` — north star, problem, product laws. Short; read fully.
2. This file.
3. **Until launch (28 Dec 2026):** the current session block in `docs/LAUNCH_SPRINT.md` §9, and the rows of `docs/WORKFLOWS.md` that session builds. `docs/BUILD_PLAN_V2.md` is read only for a workflow's detail or post-launch phases.
4. `tail -40 docs/DECISIONS.md`.
Read anything else on demand: `docs/ARCHITECTURE.md` by section, `docs/spec/SPEC_v2.md` **only by line range from `docs/spec/INDEX.md`**. Each package has its own `CLAUDE.md`, which loads when you work there.

Owner: Varun (Bangalore), an operator, not a developer. Explain decisions in plain language and keep him unblocked.

## What we are building (one paragraph)
BaseUnicorn is the control plane a consumer brand runs on: brand memory, canonical cross-provider data with visible source and freshness, and workflows that act on it with founder approval and verify the result. Providers (Shopify, Razorpay, Shiprocket, Zoho, marketplaces, quick commerce, Canva, ads) stay authoritative for their own records. Workflows are the product; agents (`packages/engine`) are the machinery. Country/category specifics live in packs. Web app, self-host Docker, and later a desktop app, from one codebase.

## Hard rules
1. **Prisma: `prisma db push` only. Never `prisma migrate`.** Non-production database for development.
2. **Models are decided.** Smart tier = Sonnet (agent loops, tools, reasoning). Fast tier = Haiku (classify, extract, bulk). IDs from env. Don't suggest alternatives.
3. **Zod for every shared type.** Infer TS types from Zod.
4. **Money in integer minor units with explicit currency. Quantities decimal-safe with a unit. Every brand-owned query filters by `brandId`.**
5. **One Postgres, one queue** (`Job` table, `FOR UPDATE SKIP LOCKED`). No Redis, BullMQ, Temporal, Kafka or microservices (`docs/TECH_STACK.md`).
6. **Mode differences only through `packages/core/src/runtime.ts` capabilities.** No `if (desktop)` elsewhere.
7. **No copied code from external agent frameworks.** Libraries as normal dependencies only, listed in `THIRD_PARTY_NOTICES.md`.
8. **Licensing (`docs/LICENSING.md`):** our code MIT, playbook prose CC BY-SA 4.0; copy only from MIT/BSD/Apache/MPL with notices; never copy AGPL/GPL code; never use Invoice Ninja, Akaunting, n8n or Pipeboard's meta-ads-mcp code.
9. **Compliance content must be cited** (`source:` URL + `as_of:`), else `status: unverified` and never presented as fact.
10. **Founder approves anything consequential** (money, third-party messages, publishing, signing/filing, prices, destructive actions) via an `Approval` row, enforced by tool risk in code. LLMs never pick a risk level.
11. **LLMs never do money arithmetic, choose a source of truth, or execute a provider write.** Deterministic code calculates, validates, authorises and executes.
12. **External writes:** idempotency key persisted before the call → provider call → read-back verification. Timeout = `unknown_outcome`, reconcile before any retry.
13. **Webhooks:** verify → persist receipt + enqueue in one transaction → ack. Never run agents or syncs inline.
14. **Honest labels:** Live, Beta, Partner required, Report import, Manual handoff, Coming soon (`core/integrations.ts`). Never call a manual or report-import route "Connected". Never claim a provider integration that isn't built and tested.
15. **No scraping that breaks terms, no password/OTP capture, no unofficial portal automation.**
16. **Secrets** only in `.env` / OS keychain; never to the browser, logs, model context or commits.
17. **Global core, India first pack.** India-specific logic lives in `company/packs/in-*` or `in-` skills.
18. **Reuse before adding.** Inspect the schema and code first. No second runtime, queue, connector framework, task table or risk model. Extend existing models.

## Token discipline (this repo is large; be frugal)
- Never read: `pnpm-lock.yaml`, `packages/core/generated/*`, `docs/archive/*`, `scripts/archive/*`, `node_modules`, or `SPEC_v2.md` whole. (`.claude/settings.json` denies most of these.)
- Search first (`rg -n`), then read only the lines you need (offset/limit). Files over 300 lines: read by range.
- Don't print files back after editing. Don't restate docs in replies. Reports follow the 40-line format in BUILD_PLAN_V2.
- Run the narrowest check while iterating (`pnpm --filter @baseunicorn/core exec vitest run test/<file>`); run the full suite once per step.
- Use the Explore subagent only for wide searches across many folders.
- Check `docs/DECISIONS.md` before re-deciding anything. One phase per session; `/compact` or start fresh between phases.

## Working agreement
- Branch named in the phase. One commit per step, CI green on each (`pnpm typecheck && pnpm lint && pnpm test && pnpm content:check && pnpm build`). Never delete a test to pass CI.
- Before a step, restate its acceptance check in one sentence; after it, tick the box in `docs/LAUNCH_SPRINT.md` (or `docs/BUILD_PLAN_V2.md` after launch).
- Simplest thing that meets the check. A new library or service needs a `docs/DECISIONS.md` row first.
- Undocumented choice → pick the simplest, record it in DECISIONS.md, continue. Stop for Varun only on money, legal, or irreversible matters.
- If the design looks wrong, say so with a proposal before building around it.

## Map
`apps/web` UI + API routes · `packages/core` domain, Zod contracts, Prisma schema, tools · `packages/engine` agent loop, queue, approvals, workflows · `packages/connectors` one folder per provider · `packages/mcp` MCP export · `company/` agents, skills, packs (content) · `deploy/` Docker · `docs/` plans and decisions.
