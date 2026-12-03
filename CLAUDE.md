# CLAUDE.md — rules for building BaseUnicorn

Read this file first in every session. Then read `docs/PRD.md` and `docs/BUILD_PLAN.md`, and work on the first unchecked task.

## What we are building
BaseUnicorn is the open-source operating system a consumer brand runs on. Each brand is a **company** inside Paperclip (MIT, github.com/paperclipai/paperclip). Each department of the brand is a **team of AI agents**. The founder sits on the **board** and approves decisions. It is global, works for any product category, and handles country- and category-specific rules through **packs**.

Owner: Varun (Bangalore). He is an ops-heavy operator, not a developer. Explain decisions in plain language and keep him unblocked.

## Repo map
```
company/   Paperclip company package (agentcompanies/v1 markdown). THE PRODUCT CORE.
  COMPANY.md, .paperclip.yaml, teams/*/TEAM.md, agents/*/AGENTS.md, skills/*/SKILL.md, packs/<country>-<category>/
mcp/       Our MCP servers: supplier-graph, compliance-engine, brand-graph (TypeScript)
web/       Front door: Next.js (App Router) + Prisma + Zod + Tailwind
deploy/    docker-compose (Paperclip + BaseUnicorn), env templates
docs/      PRD, specs, build plan, licensing, launch
```

## Hard rules
1. **Prisma: `prisma db push` only. Never `prisma migrate dev`.**
2. **Model stack is decided. Do not suggest alternatives.**
   - Haiku: classify, extract and bulk work.
   - Sonnet: tool use and reasoning.
   - Paperclip agents use their configured adapter. Default is claude-local; Codex and Gemini adapters are allowed.
3. **Shared types live in Zod.** Infer TypeScript types from the Zod schemas instead of declaring them separately. Use BullMQ for background jobs in `web/`.
4. **Package format follows Paperclip exactly.** Copy the patterns in `company/` (verified to import on 2 Dec 2026 with `npx paperclipai company import <path> --target new --yes`). Agent front-matter must include `name`, `title`, `reportsTo` (agent slug or null) and `skills` (list of skill slugs). Team front-matter must include `name`, `description`, `slug`, `manager`, `includes` and `tags`. Every skill folder holds a `SKILL.md` with `name` and `description` front-matter.
5. **Licensing (see docs/LICENSING.md).**
   - Our code and content: MIT. Our playbook prose: CC BY-SA 4.0.
   - You may copy or embed code only from MIT, BSD, Apache or MPL projects, and must keep their notices.
   - Never copy code from AGPL or GPL projects. Integrate them only as separate services over their APIs.
   - Never use Invoice Ninja, Akaunting, n8n or Pipeboard's meta-ads-mcp code.
6. **Compliance content must be cited.** Every regulatory rule in a pack needs a `source:` URL and an `as_of:` date. If you cannot cite a rule, mark it `status: unverified` and do not present it as fact. Labels and claims are safety-critical.
7. **Humans approve anything irreversible.** Agents must route through a Paperclip approval or the web approval inbox before they spend money, send messages to third parties, publish content, sign or file anything, or change prices. Write this into every relevant agent and skill.
8. **No scraping that breaks a site's terms.** IndiaMART and other marketplaces get deep links or user-assisted browsing only. Prefer official APIs and MCP servers.
9. **Secrets** go in `.env` and the `.paperclip.yaml` inputs only. Never commit keys.
10. **Ship small and verify.** After each task:
    - run the relevant check (`pnpm typecheck`, tests, `scripts/verify-package.sh`);
    - tick the box in docs/BUILD_PLAN.md;
    - commit with a clear message.
11. **Writing style for skills and agents:** concrete steps, real numbers, decision rules and checklists. No fluff and no generic marketing talk. A skill must read as though an experienced operator wrote it.
12. **Global first, India first pack.** The core stays country-neutral. Put anything specific to India (GST, FSSAI, COD/RTO, quick commerce) in `packs/in-*` or in a skill whose name is prefixed `in-`.

## Working agreement
- Before building, restate the task and its acceptance criteria from BUILD_PLAN.md in a sentence.
- If a decision is not covered in docs/, choose the simplest option, note it in `docs/DECISIONS.md`, and continue. Stop to ask Varun only about money, legal matters or anything irreversible.
- Use the slash commands in `.claude/commands/` (`/new-skill`, `/new-agent`, `/new-pack`, `/verify-package`, `/next-task`).
