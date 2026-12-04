# MCP servers

> **Superseded (4 Dec 2026).** The three servers below are now core tools in `packages/core/src/tools` (brand from the run context, not arguments), exported by one server in `packages/mcp`. `create_brand`, `create_rfq` and `add_supplier` were dropped: brands are created by the app, `draft_rfq` logs the RFQ, and community suppliers come in by pull request. Tool behaviour otherwise matches this spec.

Every server is TypeScript and uses `@modelcontextprotocol/sdk`, with stdio and Streamable HTTP transports and Zod input schemas. Shared Zod types live in `packages/core/src/schemas.ts`; the servers live in `packages/mcp`.

## 1. brand-graph (P1, but the web app needs the schema on day 2)
The store of brand facts that every agent reads and writes. Prisma (`db push`): the one Postgres schema in `packages/core`.

| Tool | Input | Output |
|---|---|---|
| `get_brand` | brand_id | profile: name, country, category, currency, channels, positioning, approval_threshold |
| `update_brand` | brand_id, patch | profile |
| `list_skus` / `upsert_sku` | brand_id, sku | sku: spec, BOM, MRP, cost, pack size, label version |
| `list_suppliers` / `upsert_supplier` | brand_id, supplier | supplier: type, licences, MOQ, lead time, rating, status |
| `create_rfq` / `update_rfq` | rfq | rfq: status, quotes[] |
| `record_decision` | brand_id, title, decision, rationale, approved_by | decision log entry |
| `add_claim` / `list_claims` | brand_id, claim, value, source_url, as_of | claims ledger |
| `save_label_check` | sku_id, findings, verdict | record |
| `get_kpis` | brand_id, period | revenue, orders, AOV, CAC, ROAS, RTO %, CM1/CM2, cash |

## 2. compliance-engine (P0)
Reads `company/packs/**/rules/*.yaml`.

| Tool | Input | Output |
|---|---|---|
| `list_packs` | country?, category? | packs with version and as_of |
| `check_label` | packs[], label_json | findings[]: {rule_id, title, severity, status (pass, fail, unknown), evidence, fix, source, as_of, verified} plus verdict |
| `check_claims` | packs[], claims[] | findings per claim |
| `required_licences` | country, category, turnover?, channels? | licence list with sources |
| `compliance_calendar` | brand_id | upcoming renewals and returns |

`label_json` schema (Zod): product_name, brand, net_quantity, unit, mrp, currency, manufacturer{name, address, licence_no}, marketer{…}, batch, mfg_date, expiry_date|best_before, ingredients[], allergens[], nutrition{…}, claims[], veg_symbol, fssai_license_number, country_of_origin, customer_care{phone, email}, warnings[], usage.

Implementation: the deterministic part evaluates `check` field-presence expressions. Anything it cannot evaluate returns `unknown`, and the agent explains it using Sonnet. Never mark a rule `pass` from LLM judgement alone; use `pass (llm-assessed)` instead.

## 3. supplier-graph (P1)
| Tool | Input | Output |
|---|---|---|
| `search_suppliers` | need (cm, lab, packaging, raw_material), category, location?, capabilities? | ranked suppliers from the seed directory and web search, each with a verification badge and source |
| `verify_gstin` | gstin | legal name, status (through a GST API provider; stubbed in v0.1 with a format check plus a manual link) |
| `verify_licence` | type, number | portal deep link and the result if available |
| `draft_rfq` | sku_id, supplier_ids[] | RFQ messages, sent only after approval |
| `add_supplier` | supplier | adds to the seed directory (community) |

Seed data: `packages/core/data/suppliers.csv` (Varun's vetted list, then community additions). IndiaMART and TradeIndia appear only as `discovery_links`, never scraped.

## 4. Existing MCP servers we connect
| Server | Source | Licence | Used by |
|---|---|---|---|
| Shopify AI Toolkit / Shopify MCP | Shopify | open | store-manager |
| razorpay-mcp-server | github.com/razorpay/razorpay-mcp-server | MIT | accountant, store-manager |
| google-ads-mcp | github.com/googleads/google-ads-mcp | Apache-2.0 (read/report) | performance-marketer |
| Meta Ads | Meta official connector, or an MIT community server (attainmentlabs/meta-ads-mcp) | MIT | performance-marketer |
| Shiprocket MCP | Shiprocket | vendor | logistics-coordinator |
| Activepieces | github.com/activepieces/activepieces | MIT core | glue (Sheets, Gmail, WhatsApp BSPs) |

Configuration lives in `deploy/mcp.json`. Phase 1 replaces these servers with one `packages/mcp` server exporting the core tools.
