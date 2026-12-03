# BaseUnicorn

**Launch your consumer brand, no team needed.**

BaseUnicorn is the open-source operating system a consumer brand runs on. Every department — strategy, product, sourcing, regulatory, brand, commerce, growth, customer experience, fulfilment, finance and data — is a team of AI agents. You sit on the board and approve the decisions. The agents do the work. It works for any product, in any country.

- **12 teams · 34 agents · 106 skills**, packaged as a [Paperclip](https://github.com/paperclipai/paperclip) company (15 hero skills written from real operating experience)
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
            ┌─────────────── You (the board) ───────────────┐
            │   approve spend, messages, publishing, filing  │
            └──────────────────────┬─────────────────────────┘
                                   │ Paperclip approvals / web inbox
┌──────────────────────────────────▼──────────────────────────────────┐
│ CORE (country-neutral)  company/                                     │
│ 12 teams · 34 agents · 106 skills, running on Paperclip              │
│ MCP: compliance-engine · supplier-graph · brand-graph                │
└──────────────────────────────────┬──────────────────────────────────┘
                                   │ loads rules + references for your market
┌──────────────────────────────────▼──────────────────────────────────┐
│ PACKS  company/packs/<country>-<category>/                            │
│ cited rules (source URL + as-of date) · references · local skills    │
└─────────────────────────────────────────────────────────────────────┘
```

The core never hard-codes a country. Everything specific to a market (tax, labelling law, payment habits, channels) lives in a pack.

| Pack | Scope | Status |
|---|---|---|
| [`global-packaged-goods`](company/packs/global-packaged-goods) | Baseline for any packaged consumer product: label elements, claims hygiene, marketplace basics. Always loaded | v0.1 |
| [`in-food-supplements`](company/packs/in-food-supplements) | 🇮🇳 Food and health supplements: FSSAI, Legal Metrology, EPR, trademarks, GST, COD/RTO, quick commerce | v0.1 |
| *Your country × category* | [Request a pack](../../issues/new?template=pack_request.yml) or build one ([`docs/PACKS_SPEC.md`](docs/PACKS_SPEC.md)) | — |

## 60-second quickstart (hire the company)

```bash
npx paperclipai onboard --yes                                        # Paperclip at http://127.0.0.1:3100 (non-root user)
git clone https://github.com/baseunicorn/baseunicorn baseunicorn
npx paperclipai company import ./baseunicorn/company --target new --yes  # 12 teams, 34 agents, 106 skills
```

Import from the local folder: with Paperclip 2026.824.1, importing straight from a GitHub URL brings only the company record, not its agents or skills (the same happens with the official catalog). Then open the Paperclip dashboard, set your brand variables (`brand_name`, `country`, `category`, `currency`, `channels`, `approval_threshold`) and give the Brand CEO its first task: *"Create our brand kit for &lt;your product idea&gt;"*.

## Run everything (web + Paperclip + MCP) with Docker

```bash
git clone https://github.com/baseunicorn/baseunicorn baseunicorn && cd baseunicorn
cp .env.example .env        # add ANTHROPIC_API_KEY and AUTH_SECRET at minimum
docker compose -f deploy/docker-compose.yml --profile core up --build              # web :3000, Paperclip :3100
docker compose -f deploy/docker-compose.yml --profile core --profile mcp up --build # + MCP servers :7301-7303
```

## Develop locally

```bash
pnpm install
pnpm dev                     # web on http://localhost:3000 (works with no database: kits live in their links)
pnpm test                    # web + MCP test suites
pnpm typecheck
pnpm verify                  # lint the Paperclip company package
```

With a database: set `DATABASE_URL` and `AUTH_SECRET` in `web/.env.local`, then `cd web && DATABASE_URL=... npx prisma db push` (we use `db push`, never `migrate dev`). Without a sign-in provider configured, local dev offers an email-only preview sign-in.

## What's inside

| Folder | What |
|---|---|
| [`company/`](company) | The Paperclip company: `COMPANY.md`, 12 `teams/`, 34 `agents/`, 106 `skills/`, `packs/` |
| [`mcp/`](mcp) | `compliance-engine`, `supplier-graph`, `brand-graph` MCP servers (stdio + Streamable HTTP), shared Zod schemas |
| [`web/`](web) | The front door: landing, two-door onboarding, streaming brand kit, sign-up, brand dashboard, approval inbox, pricing |
| [`deploy/`](deploy) | Docker Compose, Paperclip image, `mcp.json` |
| [`docs/`](docs) | PRD, architecture, specs, build plan, decisions, licensing, MCP setup |

### The brand kit engine
`web/lib/kit/` builds every section deterministically from the catalog, the packs and the supplier seed, so it works with no API key. With `ANTHROPIC_API_KEY` set, Claude Sonnet drafts the product, naming, positioning and spec sections and Claude Haiku reads label photos and store pages. A kit generates in seconds; target is under 90 s and under ₹15 in model spend.

### MCP servers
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
- **Add a verified supplier** to `mcp/supplier-graph/seed/suppliers.csv` (licence numbers we can check).

## Licence
| What | Licence |
|---|---|
| Code, the Paperclip company package (agents, skills, teams), MCP servers, web app | [MIT](LICENSE) |
| Playbook prose and pack reference guides (`company/packs/*/references/`) | [CC BY-SA 4.0](LICENSE-CONTENT.md) |
| Third-party tools | Their own licences ([`docs/LICENSING.md`](docs/LICENSING.md)) |

## Compliance disclaimer
BaseUnicorn is **not legal, tax or regulatory advice**. Every rule in a pack cites a source URL and an as-of date; rules marked `unverified` are labelled "check with an expert" and never block. Regulations change: check the primary source and a qualified professional before you print a label, make a claim or file anything. Agents prepare the work; humans decide.

---
Built in Bangalore by Varun S Rao, from running a real supplements brand end to end.
