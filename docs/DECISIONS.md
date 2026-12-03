# Decision log

## v1 decisions (3 Dec 2026, from ARCHITECTURE.md §14)
`docs/ARCHITECTURE.md` is the source of truth. Where an older row below disagrees with these, these win.

1. Own agent engine; no external agent runtime.
2. Open core: everything MIT; revenue from Cloud operations. `ee/` only if ever needed.
3. Effort split: free tools cheap and deterministic; the moat is connectors + operating data + ops agents.
4. One Postgres schema everywhere (embedded Postgres on desktop).
5. Postgres job queue instead of BullMQ + Redis for this product. BullMQ is a good library, but it needs Redis, and Redis can't be bundled cleanly in a Mac/Windows app (no official Windows build). One queue for every mode beats two implementations. **Approved by Varun, 3 Dec 2026.**
6. Agents work on normalised synced data; connectors perform actions.
7. Approval enforced in code via risk level, threshold and the autonomy ladder.
8. Money in integer minor units.
9. Models: smart tier (Sonnet) for agent loops and reasoning; fast tier (Haiku) for extraction and bulk. IDs from env.
10. Shopify is the first connector; Stripe/Razorpay, Shiprocket/ShipStation, Meta and Google Ads follow.
11. Two ways to use it: web (Cloud) and a desktop app (Mac + Windows). The desktop app has two modes: Local (free, data on the laptop, own AI key) and Cloud (sign in; the window loads the Cloud app). One codebase; differences only through `core/runtime.ts` capabilities.
12. Desktop schema changes must be additive: `prisma db push` at app start without `--accept-data-loss`, after a backup of the data folder.

## v1 build log
| Date | Decision | Why |
|---|---|---|
| 2026-12-03 | Repo moved to `github.com/baseunicorn/baseunicorn`; hosted site is `baseunicorn.com`. CODEOWNERS stays `@vr24242` | Org transfer done; old URLs redirect |
| 2026-12-03 | Phase 0: `Workspace`, `Membership`, `Subscription` and `UsageLedger` land in Phase 0, not Phase 1 | ARCHITECTURE §8 lists them under "Identity and billing", and `Brand` needs `workspaceId`. BUILD_PLAN Phase 1 also lists Workspace/Membership/UsageLedger; ARCHITECTURE wins, so Phase 1 adds only the engine models |
| 2026-12-03 | Phase 0: `ToolResult` and `Lead` (front-door models, §8) are in the schema now; Phase 3 builds on them | Phase 0 asks for the front-door models; they are additive and cost nothing |
| 2026-12-03 | Workspace packages export TypeScript source (`"exports": {"./*": "./src/*.ts"}`); no TS project references or per-package build step. Shared `tsconfig.base.json`, root ESLint config for packages, `vitest.shared.ts` merged by each package | Next (`transpilePackages`), tsx and Vitest all consume TS source directly. Project references need `composite` + declaration emit for every package, which adds a build step and slows CI for no gain at this size |
| 2026-12-03 | Phase 0: the three old MCP servers become one `@baseunicorn/mcp` package (`baseunicorn-mcp <compliance|suppliers|brand-graph>`); brand-graph moves from SQLite to the core Postgres schema (Json columns, minor-unit money, brandId-scoped queries) | "One Prisma schema" in Phase 0 forced the brand-graph move. Phase 1 still replaces these with one server exporting the core tool registry |
| 2026-12-03 | Phase 0: the approvals inbox and the hire flow are removed with the legacy runtime. The brand page shows the kit's launch-plan steps that need approval (read-only) and a "Your AI team — coming soon" panel; "Hire your company" still saves the kit as a brand in the user's personal workspace | The old `Approval` table is replaced by the engine's `Approval` (§8) in Phase 1; a half-working inbox in between would mislead founders |
| 2026-12-03 | `User.plan` removed; the plan lives on `Workspace` (`free` by default). Brand `status` is now `shaping | active | paused` | ARCHITECTURE §8 |
| 2026-12-03 | Supplier seed moved to `packages/core/data/suppliers.csv`; `scripts/sync-content.mjs` (`pnpm content:sync`) compiles content to `packages/core/generated/*.json` (committed; CI fails if stale) | Core must not depend on the MCP package. Phase 2 replaces this script with `content:check` + `content:build` |
| 2026-12-03 | `scripts/verify-package.sh` (Python lint of company/) stays in CI until Phase 2's `content:check` replaces it | Keeps content validated in between; generators moved to `scripts/archive/` |
| 2026-12-03 | Removed the unpublished `docs/launch/RELEASE_NOTES_v0.1.0.md` draft; historical docs (PRD, BLUEPRINT, WEB_APP_SPEC, COMPANY_PACKAGE_SPEC) carry a "superseded" note and no longer name the legacy runtime | Handoff rule: remove every mention of the legacy runtime; git history keeps the originals |

## Earlier log (pre-v1; superseded where it conflicts with the v1 decisions above)
| Date | Decision | Why |
|---|---|---|
| 2026-12-02 | Name: MogulOS (mogulos.app). Backups: Brandmonster, Brandkoala | .com/.ai taken. No product conflict found. Combined mark is safer than "Mogul" alone |
| 2026-12-02 | Runtime: an external open-source agent runtime, with BaseUnicorn shipped as a content package for it. **Superseded by v1 decision 1 (own engine)** | Fastest path to a working demo at the time |
| 2026-12-02 | Global core + country×category packs. First pack: in-food-supplements | ~70% of the work is universal. Varun's expertise is in supplements |
| 2026-12-02 | Two entry paths: idea and existing brand | Aspiring founders give signup volume. Existing brands pay |
| 2026-12-02 | Supplier data from a verified seed directory plus official checks plus web search. No IndiaMART scraping | Scraping is fragile and against ToS. Contacts are login-gated |
| 2026-12-02 | Licences: MIT code, CC BY-SA playbook. AGPL/GPL tools only as separate services | Adoption plus legal safety |
| 2026-12-02 | Prisma db push only. Haiku for bulk, Sonnet for reasoning | Owner's standing conventions |
| 2026-12-02 | Shared Zod schemas and the compliance core live in `web/lib` and are re-exported by `mcp/shared` | The web app must deploy on its own (Vercel uploads `web/`); the MCP servers import the same code so rules are evaluated identically |
| 2026-12-02 | Packs and the company inventory are compiled to `web/lib/generated/*.json` by `web/scripts/sync-company.mjs` (committed) | Web builds without the rest of the repo; compliance-engine still reads the YAML live |
| 2026-12-02 | Stateless preview mode when `DATABASE_URL` is unset: kit id = the input encoded in the URL, generated by the deterministic engine | The public site works before a database is attached; no model spend on repeat views |
| 2026-12-02 | Kit generation runs inline (SSE) unless `REDIS_URL` is set, then BullMQ + `worker/kit-worker.ts`. **Superseded by v1 decision 5** (BullMQ/Redis removed; kits stay inline) | Vercel has no Redis/long workers; docker-compose does |
| 2026-12-02 | Integration with the external runtime through its CLI. **Removed in v1 Phase 0** | — |
| 2026-12-02 | Pack rules stay `status: unverified` until a human checks them against primary sources | CLAUDE.md rule 6 and PACKS_SPEC: verification must be recorded by a person |
| 2026-12-02 | Supplier seed lists only official registries and manual discovery links | No vetted supplier list was provided; inventing suppliers would be misleading |
| 2026-12-03 | Web UI follows the mindcase.co visual system (electric blue, mono display type, pixel fields, corner-plus highlights, square cards), with our own crown mark, copy and illustrations | Founder's design direction |
| 2026-12-03 | Brand-graph uses SQLite in dev; switch the Prisma provider to postgresql for production | Prisma can't switch providers by env var |
| 2026-12-03 | Install docs said "clone, then import the company folder" into the external runtime. **Removed in v1 Phase 0** (self-host is now `docker compose up`) | — |
| 2026-12-03 | Web UI moves to a dark "deep-space" system: void background, violet→cyan signal gradient, soft radii, cursor-reactive dot field and cursor trail (components/cursor-fx.tsx), no decorative badges or stamps. Brand logos come from Simple Icons (CC0); tools without a Simple Icons mark get a neutral glyph, not an imitation of their logo | Founder asked for a cleaner, more professional and futuristic look; supersedes the electric-blue pixel system above |
| 2026-12-03 | Web UI moves to a light "ledger" system: white paper, warm off-white bands, near-black ink, hairline rules, one vermilion accent (jade for done), Instrument Serif headlines (OFL, self-hosted). No gradients, glows or glass; the cursor is a thin ring with a faint trail | Founder asked for a white-first, distinctive look that does not read as AI-generated; supersedes the dark deep-space system above |
| 2026-12-03 | Open-source readiness: CC BY-SA terms live in `LICENSE-CONTENT.md` (covers `company/packs/*/references/` and future `docs/playbook/`), not a separate `playbook/` folder, since no such folder exists. The GitHub repo slug lives in one constant (`web/lib/commands.ts` `REPO`) so the org move is a one-line change | Keeps the licence split honest without inventing folders; makes task 9 of the go-live checklist trivial |
| 2026-12-03 | Web UI returns to the mindcase.co-style system (mono display type, pixel fields, pixel dissolves, icon-framed cards, glass step cards, hatched compare column, black footer) with Mughal emerald (#00774b) replacing electric blue. Kept from later rounds: real logos for agents, integrations and infrastructure (Simple Icons, CC0), a quiet inverted cursor ring, mobile swipe hint. Supersedes the dark and light redesigns above | Founder: "build like mindcase.co … replace the blue with something better"; both redesigns read as AI-generated |
- 2026-12-03 · Web: removed the custom cursor ring and trail. The native cursor stays; instead the emerald pixel background reacts (a soft light pool eases after the pointer and a small lens shows a gold jaali lattice). Text blocks marked `data-quiet` keep the pixels calm behind them. Inner pages now share the homepage's emerald hero (`HeroFrame`/`PageHero`). Rails became a chain of jaali diamonds and the highlight corners became diamonds, so the system is our own rather than a copy of the reference site.
| 2026-12-03 | Rename: MogulOS → **BaseUnicorn** (code slug `baseunicorn`, packages `@baseunicorn/*`, env vars `BASEUNICORN_*`). Tagline "You be the mogul. We'll run the rest." kept as copy. GitHub URL stays `vr24242/mogulos` and the hosted URL stays `mogulos.vercel.app` until the org transfer and Vercel rename; clone commands name the folder (`git clone … baseunicorn`) so install steps work either way | Founder's call: "Mogul OS" felt off. Supersedes the 2026-12-02 naming row |
| 2026-12-03 | Domain: baseunicorn.com. Project emails use it: `login@` (sign-in sender), `hello@` (sales), `conduct@` (Code of Conduct). The hosted app moves from mogulos.vercel.app once the domain is attached in Vercel | Founder bought it |
| 2026-12-03 | Site copy speaks to non-technical consumer-brand founders: hero "Launch your brand, no team needed" with "Get my free brand kit" / "I already sell" buttons (the terminal command moves to /oss and the footer CTA). Kit sections get plain titles ("Where the money goes", "Licences & label rules") and a one-line "What this is". Sample kits become an interactive explorer whose money figures are computed from the costing engine at render time, never hand-typed | Founder: visitors could not tell what the sample kits meant. Supersedes the "You be the mogul" tagline |
