# CLAUDE.md — rules for building BaseUnicorn

Read, in this order, at the start of every session: this file, `docs/ARCHITECTURE.md`, `docs/BUILD_PLAN.md`, `docs/DECISIONS.md`.
**`docs/ARCHITECTURE.md` is the source of truth.** If any other doc (PRD, specs, older notes) disagrees, follow ARCHITECTURE.md and record the conflict in `docs/DECISIONS.md`.

## What we are building
BaseUnicorn is the open-source operating system a consumer brand runs on. Each department of the brand is a team of AI agents running on our own engine (`packages/engine`). The founder approves anything that matters; the rest runs on its own, for any product category in any country. Country- and category-specific rules live in **packs**. It ships as a web app (Cloud), a Mac/Windows desktop app (Local and Cloud modes) and a self-host Docker image, all from one codebase.

Owner: Varun (Bangalore). He is an ops-heavy operator, not a developer. Explain decisions in plain language and keep him unblocked.

## Hard rules
1. **Prisma: `prisma db push` only. Never `prisma migrate`.** Use a non-production database (a separate Neon branch or local Postgres) for development.
2. **Models are decided.** Smart tier = Sonnet for agent loops, tool use and reasoning. Fast tier = Haiku for extraction, classification and bulk work. Model IDs come from env. Do not suggest alternatives.
3. **Zod for every shared type.** Infer TypeScript types from the Zod schemas; never declare them separately.
4. **Money in integer minor units. Every brand-owned query filters by `brandId`.**
5. **One Postgres schema, one job queue.** The queue is a Postgres `Job` table (`FOR UPDATE SKIP LOCKED`). No Redis, no BullMQ.
6. **Mode differences (cloud / desktop / selfhost) go only through `packages/core/src/runtime.ts` capabilities.** Features read capabilities, never the mode. No `if (desktop)` anywhere else.
7. **Never copy code from any external agent framework or runtime.** Design ideas are fine; code is written fresh. Public libraries are used as normal dependencies only. Every bundled third-party library is listed with its licence in `THIRD_PARTY_NOTICES.md`.
8. **Licensing (see `docs/LICENSING.md`).**
   - Our code and content: MIT. Our playbook prose: CC BY-SA 4.0.
   - You may copy or embed code only from MIT, BSD, Apache or MPL projects, and must keep their notices.
   - Never copy code from AGPL or GPL projects. Integrate them only as separate services over their APIs.
   - Never use Invoice Ninja, Akaunting, n8n or Pipeboard's meta-ads-mcp code.
9. **Compliance content must be cited.** Every regulatory rule in a pack needs a `source:` URL and an `as_of:` date. If you cannot cite a rule, mark it `status: unverified` and do not present it as fact. Labels and claims are safety-critical.
10. **The founder approves anything irreversible.** Spending money, messaging third parties, publishing, signing or filing, and changing prices go through an `Approval` row, enforced in code by the tool's risk level (ARCHITECTURE §6.2, §6.6). Write this into every relevant agent and skill.
11. **No scraping that breaks a site's terms.** IndiaMART and other marketplaces get deep links or user-assisted browsing only. Prefer official APIs and MCP servers.
12. **Secrets** go in `.env` (or the OS keychain on desktop) only. Never commit keys.
13. **Global first, India first pack.** The core stays country- and category-neutral. Anything specific to India (GST, FSSAI, COD/RTO, quick commerce) goes in `company/packs/in-*` or a skill prefixed `in-`.
14. **Writing style for skills and agents:** concrete steps, real numbers, decision rules and checklists. No fluff. A skill must read as though an experienced operator wrote it.

## Working agreement
- Work on the branch named in the BUILD_PLAN phase. One commit per step with a clear message. CI must be green at every commit. Never remove a test to make CI pass.
- Before each step, restate its acceptance check in one sentence. After each step, run the checks (`pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`) and tick the box in `docs/BUILD_PLAN.md`.
- Simplest thing that meets the acceptance check. No new frameworks or services without writing the reason in `docs/DECISIONS.md` first.
- If a decision is not covered in docs, choose the simplest option, note it in `docs/DECISIONS.md`, and continue. Stop to ask Varun only about money, legal matters or anything irreversible.
- If you think the design is wrong, say so with reasons and a proposal before building around it.
- At the end of a phase, stop and write the report described in the BUILD_PLAN Kickoff prompt.
