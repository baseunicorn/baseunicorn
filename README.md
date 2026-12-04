# BaseUnicorn

**Launch your consumer brand, no team needed.**

BaseUnicorn is the open-source operating system a consumer brand runs on. Every department — strategy, product, sourcing, regulatory, brand, commerce, growth, customer experience, fulfilment, finance and data — is a team of AI agents. You approve anything that matters; the rest runs on its own. It works for any product, in any country, on the web, as a Mac/Windows app, or on your own server.

- **12 teams · 34 agents · 106 skills** as plain markdown in `company/` (15 hero skills written from real operating experience), running on our own small agent engine
- **Any product, any country** — a universal core plus country × category **packs**. First pack: 🇮🇳 food & supplements
- **Compliance that cites its sources** — every rule has a source URL and an as-of date; unverified rules never block and are labelled "check with an expert"
- **Founder approves anything irreversible** — spending, messaging third parties, publishing, signing, filing
- **Free brand kit** at the front door: names with trademark + domain checks, positioning, spec, cost-to-MRP by channel, cited compliance checklist, suppliers, channel plan, 30-day launch plan
- MIT licensed. Hosted plans coming for people who'd rather not run servers.

**Try the free brand kit, or join the hosted waitlist:** https://baseunicorn.com

<!-- DEMO GIF: replace with docs/assets/demo.gif once the D8 dogfood run is recorded -->
> 🎬 *Demo GIF coming with v0.1.0: idea → brand kit → hire the company → first approval.*

## Architecture: core + packs

```
            ┌──────────────── You (the founder) ────────────────┐
            │   approve spend, messages, publishing, filing      │
            └──────────────────────┬─────────────────────────────┘
                                   │ approvals inbox (enforced in code)
┌──────────────────────────────────▼──────────────────────────────────┐
│ CORE (country-neutral)                                               │
│ company/: 12 teams · 34 agents · 106 skills (markdown)               │
│ packages/engine: agent loop · approvals · Postgres job queue         │
│ packages/core: schemas · kit · compliance · one Postgres schema      │
└──────────────────────────────────┬──────────────────────────────────┘
                                   │ loads rules + references for your market
┌──────────────────────────────────▼──────────────────────────────────┐
│ PACKS  company/packs/<country>-<category>/                            │
│ cited rules (source URL + as-of date) · references · local skills    │
└─────────────────────────────────────────────────────────────────────┘
```

The full design is in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

The core never hard-codes a country. Everything specific to a market (tax, labelling law, payment habits, channels) lives in a pack.

| Pack | Scope | Status |
|---|---|---|
| [`global-packaged-goods`](company/packs/global-packaged-goods) | Baseline for any packaged consumer product: label elements, claims hygiene, marketplace basics. Always loaded | v0.1 |
| [`in-food-supplements`](company/packs/in-food-supplements) | 🇮🇳 Food and health supplements: FSSAI, Legal Metrology, EPR, trademarks, GST, COD/RTO, quick commerce | v0.1 |
| *Your country × category* | [Request a pack](../../issues/new?template=pack_request.yml) or build one ([`docs/PACKS_SPEC.md`](docs/PACKS_SPEC.md)) | — |

## Run it yourself with Docker

```bash
git clone https://github.com/baseunicorn/baseunicorn baseunicorn && cd baseunicorn
cp .env.example .env        # add ANTHROPIC_API_KEY and AUTH_SECRET at minimum
docker compose -f deploy/docker-compose.yml up --build   # Postgres + web on http://localhost:3000
```

The AI team (agents running your brand) arrives with the engine in the v1 build; until then the self-host image runs the free brand kit, sign-in and brand pages.

## Develop locally

```bash
pnpm install
pnpm dev                     # web on http://localhost:3000 (works with no database: kits live in their links)
pnpm typecheck && pnpm lint && pnpm test
pnpm build                   # Next.js standalone build
pnpm content:check           # validate the company/ content
```

With a database: put `DATABASE_URL` and `AUTH_SECRET` in `.env` (or `apps/web/.env.local`), then run `pnpm db:push` (we use `prisma db push`, never `prisma migrate`). Use a local Postgres or a separate Neon branch, never production. Without a sign-in provider configured, local dev offers an email-only preview sign-in.

## What's inside

| Folder | What |
|---|---|
| [`company/`](company) | The content: `COMPANY.md`, 12 `teams/`, 34 `agents/`, 106 `skills/`, `packs/` |
| [`apps/web/`](apps/web) | The web app: landing, free brand kit, sign-up, brand pages, pricing (Next.js) |
| [`packages/core/`](packages/core) | Zod schemas, kit engine, compliance engine, runtime capabilities, the one Prisma schema |
| [`packages/engine/`](packages/engine) | Agent loop, approvals, Postgres job queue (in progress) |
| [`packages/connectors/`](packages/connectors) | Shopify and other integrations (in progress) |
| [`packages/mcp/`](packages/mcp) | MCP server: compliance, suppliers, brand graph (stdio + Streamable HTTP) |
| [`deploy/`](deploy) | One Dockerfile, Docker Compose (Postgres + web), `mcp.json` |
| [`docs/`](docs) | Architecture (source of truth), build plan, decisions, specs, licensing |

### The brand kit engine
`packages/core/src/kit/` builds every section deterministically from the catalog, the packs and the supplier seed, so it works with no API key. With `ANTHROPIC_API_KEY` set, Claude Sonnet drafts the product, naming, positioning and spec sections and Claude Haiku reads label photos and store pages. A kit generates in seconds; target is under 90 s and under ₹15 in model spend.

### MCP server (`packages/mcp`)
| Server | Tools |
|---|---|
| compliance-engine | `list_packs`, `check_label` (PASS / FIX REQUIRED / BLOCKED with cited findings), `check_claims`, `required_licences`, `compliance_calendar` |
| supplier-graph | `search_suppliers` (verified seed + official registries + manual discovery links — never scraped), `verify_gstin` (check digit), `verify_licence`, `draft_rfq` (awaits approval), `add_supplier` |
| brand-graph | brand profile, SKUs, suppliers, RFQs, decision log, claims ledger, label checks, KPI snapshots |

Third-party servers (Razorpay, Google Ads, Shopify, Meta, Shiprocket): see [`docs/MCP_SETUP.md`](docs/MCP_SETUP.md).

## Contribute
Read [`CONTRIBUTING.md`](CONTRIBUTING.md) first. Issues labelled [`good first issue`](../../issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) are a good place to start.
- **Add a pack** for your country × category (`/new-pack` in Claude Code, spec in [`docs/PACKS_SPEC.md`](docs/PACKS_SPEC.md)). At least 10 rules, every one with a source and as-of date, reviewed by someone from that market.
- **Sharpen a skill** with real operator experience. Numbers beat adjectives.
- **Add a verified supplier** to `packages/core/data/suppliers.csv` (licence numbers we can check).

## Licence
| What | Licence |
|---|---|
| Code, the content package (agents, skills, teams), engine, MCP server, web app | [MIT](LICENSE) |
| Playbook prose and pack reference guides (`company/packs/*/references/`) | [CC BY-SA 4.0](LICENSE-CONTENT.md) |
| Third-party tools | Their own licences ([`docs/LICENSING.md`](docs/LICENSING.md)) |

## Compliance disclaimer
BaseUnicorn is **not legal, tax or regulatory advice**. Every rule in a pack cites a source URL and an as-of date; rules marked `unverified` are labelled "check with an expert" and never block. Regulations change: check the primary source and a qualified professional before you print a label, make a claim or file anything. Agents prepare the work; humans decide.

---
Built in Bangalore by Varun S Rao, from running a real supplements brand end to end.
