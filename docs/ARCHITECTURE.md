# Architecture

```
                 ┌──────────────────────────── web/ (Next.js) ────────────────────────────┐
 Founder ──────▶ │ Landing · Two entry paths · Brand Kit · Signup · Pricing · Approval inbox │
                 └───────┬───────────────────────────────┬──────────────────────────────────┘
                         │ Claude API (Haiku/Sonnet)      │ Paperclip REST API / CLI
                         ▼                                ▼
                 Brand Kit generator            ┌──────── Paperclip (MIT) ─────────┐
                 (+ compliance-engine)          │ Company per brand · org chart    │
                                                │ tasks · budgets · approvals · audit│
                                                │ adapters: claude/codex/gemini    │
                                                └──────────┬───────────────────────┘
                                                           │ agents call MCP tools
          ┌───────────────┬───────────────┬────────────────┼───────────────┬───────────────┐
          ▼               ▼               ▼                ▼               ▼               ▼
   brand-graph MCP  compliance-engine  supplier-graph   Shopify MCP /   Razorpay MCP   Google Ads MCP
   (ours)           MCP (ours)         MCP (ours)       AI Toolkit      (MIT)          (Apache-2.0)
                                                                         Meta Ads MCP   Shiprocket MCP
                                                                         (MIT/official)
          Optional systems of record (separate services, phase 2): ERPNext+India Compliance (GPL),
          Twenty (AGPL), Chatwoot, listmonk (AGPL), Postiz (AGPL), PostHog, Penpot (MPL), Documenso (AGPL)
```

## Components
| Component | Tech | Owner | Notes |
|---|---|---|---|
| `company/` | Markdown (agentcompanies/v1) | us | The product core. Portable, so skills also work in plain Claude Code. |
| Paperclip | Node 24 + embedded Postgres | upstream | Use the published npm package (`npx paperclipai`). A source build needs Node ≥24.11 and Rust (cargo) for the runner. Its embedded Postgres refuses to run as root. |
| `mcp/brand-graph` | TypeScript, MCP SDK, Prisma (SQLite locally, Postgres in prod) | us | Single source of truth for brand facts: profile, SKUs, suppliers, RFQs, decisions, label checks, claims ledger |
| `mcp/compliance-engine` | TypeScript, reads `company/packs/**/rules/*.yaml` | us | Deterministic rule checks plus an LLM explanation layer. Every finding is cited. |
| `mcp/supplier-graph` | TypeScript | us | Seed CSV, web search, GSTIN check, RFQ drafts. No ToS-breaking scraping. |
| `web/` | Next.js App Router, Prisma (`db push`), Zod, Tailwind, BullMQ + Redis | us | Front door and brand kit. Calls Paperclip to create companies. |
| `deploy/` | docker-compose | us | Profiles: `core` (Paperclip + web + redis + postgres), `sor` (systems of record, phase 2) |

## Data flow: brand kit → company
1. The web app collects the founder's input (idea or existing brand URL/label, plus country and category).
2. Haiku extracts structured fields. Sonnet reasons over the pack rules and supplier search and generates the kit sections.
3. The kit is saved in the web DB and shown as a page.
4. "Hire your company" writes the brand profile to the brand-graph and runs `paperclipai company import ./company --target new --new-company-name "<brand>" --yes` (or calls the API). Brand variables are set, and the Brand CEO gets a kickoff task: "Execute the 30-day launch plan in the brand kit".

## Model routing (decided)
- Haiku: extraction, classification, bulk (NDR reason classification, label OCR → JSON, quote extraction)
- Sonnet: reasoning and tool use (brand kit, agents' planning, compliance explanations)

## Security
- Secrets live only in `.env` and Paperclip secrets.
- Agents get scoped tokens (Shopify Admin scopes limited to the tasks they need).
- Approval gates are enforced by agent instructions and Paperclip approvals. The web inbox mirrors the Paperclip approvals.
