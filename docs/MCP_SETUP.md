# Connecting MCP servers

`deploy/mcp.json` holds the servers whose launch commands we have confirmed. Paths are relative to the repo root — run your MCP client from there, or make them absolute. Secrets come from `.env`; never paste keys into the JSON.

| Server | What it gives agents | How it runs | Status |
|---|---|---|---|
| compliance-engine (ours) | `list_packs`, `check_label`, `check_claims`, `required_licences`, `compliance_calendar` | `pnpm --filter @baseunicorn/mcp start compliance` (stdio) or `--http` on :7301 | tested |
| supplier-graph (ours) | `search_suppliers`, `verify_gstin`, `verify_licence`, `draft_rfq`, `add_supplier` | `… start suppliers`, stdio or `--http` on :7302 | tested |
| brand-graph (ours) | brand profile, SKUs, suppliers, RFQs, decisions, claims ledger, label checks, KPIs | `… start brand-graph`, stdio or `--http` on :7303; needs `DATABASE_URL` (the core Postgres schema) | tested |
| Razorpay (official, MIT) | payments, orders, settlements | `docker run --rm -i -e RAZORPAY_KEY_ID -e RAZORPAY_KEY_SECRET mcp/razorpay` — see https://razorpay.com/docs/mcp-server/local/ | confirmed from vendor docs |
| Google Ads (Apache-2.0) | reporting and campaign reads | `pipx run --spec git+https://github.com/googleads/google-ads-mcp.git google-ads-mcp` — see https://developers.google.com/google-ads/api/docs/developer-toolkit/mcp-server (developer tokens were sunset 9 Sep 2026; access follows the Google Cloud project) | confirmed from vendor docs |
| Shopify Dev MCP | Admin GraphQL schema + docs so agents write correct store calls | `npx -y @shopify/dev-mcp@latest` | docs/schema only |
| Shopify store admin | products, orders, inventory on your store | Use Shopify's official AI Toolkit / store MCP for your store per Shopify's current docs; scope the Admin token to the store-manager tasks only | configure per vendor |
| Meta Ads | campaign reads and budget changes | Meta's official connector, or an MIT community server (e.g. attainmentlabs/meta-ads-mcp). Never Pipeboard's BSL meta-ads-mcp. | configure per vendor |
| Shiprocket | shipments, NDR, RTO | Shiprocket's own MCP/API per their docs | configure per vendor |

## Approval gates
Every agent's AGENTS.md and the relevant skills require a founder approval before money moves, messages go out, content or prices are published, or anything is signed or filed. Budget-changing tools (Meta/Google) and payment tools (Razorpay) must be called only after the approval is recorded with `brand-graph.record_decision`.
