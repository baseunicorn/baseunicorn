# BaseUnicorn — End-to-End Consumer Brand Operating System Specification

**Document type:** Product requirements + system architecture + implementation plan  
**Owner:** BaseUnicorn  
**Status:** Expanded build specification v2.0 · 4 December 2026  
**Product thesis:** BaseUnicorn is the operating layer that helps a founder build, launch, operate and grow a consumer business across the software and service providers the business already uses.

> **Core design principle**  
> Design BaseUnicorn around the lifecycle of a consumer business and the outcomes the founder needs at each stage. Do not design it around a catalogue of AI agents. The founder sees their business, lifecycle, work, decisions and results. Agents, integrations, tools and workflows are the execution machinery behind that experience.

---

> **v2.0 expansion:** Part II (Sections 26–44) deepens the scope into a full-fledged consumer-brand web application, including product development, channel-specific commerce models, Q-commerce onboarding and reporting, retail/distribution, provider orchestration, canonical data, screen architecture and implementation acceptance. Sections 26–44 should be treated as the more detailed product specification where they expand earlier high-level statements.

## 0. Instructions for the IDE coding agent

This document is the product and implementation brief. Before changing code:

1. Read `CLAUDE.md`, `docs/ARCHITECTURE.md`, `docs/BUILD_PLAN.md`, `docs/DECISIONS.md`, `docs/DEMO_SCRIPT.md` (if present), and the current Prisma schema.
2. Inspect the actual code paths before implementing. Do not assume this document's proposed additions already exist.
3. Preserve the existing architecture unless a change is explicitly required below: Next.js app, `packages/core`, `packages/connectors`, `packages/engine`, one Postgres database, Zod schemas, existing task/run/approval engine, and the existing connector contract.
4. Do not create a second agent runtime, a second queue, a second connector framework, or a second source of truth for existing domain records.
5. Add implementation decisions to `docs/DECISIONS.md`. Update `docs/ARCHITECTURE.md` and `docs/BUILD_PLAN.md` when the agreed architecture or plan changes.
6. Use `prisma db push` only, following the repository's standing instructions. Use a non-production database for development and tests. Never run schema changes against production casually.
7. Every shared type gets a Zod schema; infer TypeScript types from Zod. Money uses integer minor units and explicit currency. Every brand-owned query must be scoped by `brandId` and workspace access.
8. Keep external provider credentials encrypted server-side. Never expose tokens to the browser, model context, logs, analytics or generated artifacts.
9. Build in the phases in §20. Complete acceptance criteria and tests for one phase before starting the next. Do not implement every integration at once.
10. Keep UI claims honest. A provider or workflow must be labelled `Live`, `Beta`, `Manual handoff` or `Coming soon` based on actual production readiness.
11. Do not let an LLM perform financial calculations, decide authoritative data precedence, bypass approval policies, or execute a provider write directly. LLMs interpret and propose; deterministic code validates, calculates, authorises and executes.
12. At the end of each phase, report: files changed, schema changes, provider permissions used, test/eval results, real-provider checks performed, known limitations and rollback plan.

### Repository baseline this spec assumes

The current repository already has meaningful pieces to extend:

- `packages/connectors/src/contract.ts` defines a connector with `full`/`incremental` sync, webhook topics and actions.
- `packages/connectors/src/index.ts` registers connectors, encrypts tokens, runs syncs, writes `SyncLog` and exposes connector actions.
- `packages/connectors/src/shopify/` contains Shopify OAuth, GraphQL client, normalisation, sync, webhooks and price/discount actions.
- `packages/core/prisma/schema.prisma` already includes `Workspace`, `Brand`, `Sku`, `Supplier`, `Rfq`, `Decision`, `Claim`, `LabelCheck`, `Asset`, `Agent`, `Task`, `Run`, `Approval`, `Event`, `Job`, `Integration`, `SyncLog`, `Product`, `Variant`, `InventoryLevel`, `Order`, `Shipment`, `Return`, `Payout`, `AdSpendDaily`, `Review`, `Ticket` and `PurchaseOrder` among other models.
- The current `Integration` model is brand-scoped and unique on `[brandId, key]`. That is adequate for one account per provider per brand, but it blocks multiple Shopify stores, shipping accounts, Zoho organisations or ad accounts for the same brand. This must be addressed before multi-account/multi-brand expansion.
- The current connector registry contains Shopify. Do not describe Zoho, Canva, Shiprocket, Delhivery, Razorpay, Meta, Google or Amazon as integrated until their connector is implemented, tested and released.
- The build plan has previously identified live Shopify store validation and a real-model end-to-end run as outstanding checks. These are release gates, not optional polish.

If the current code differs from this baseline, inspect it and update the spec/decision log rather than blindly applying the statements above.

---

# 1. Product definition

## 1.1 What BaseUnicorn is

BaseUnicorn is the **business operating layer** for consumer brands. It connects the systems a brand already uses, keeps a usable model of the business, turns business events and goals into structured workflows, coordinates AI and human work, and verifies the outcome.

BaseUnicorn is not trying to rebuild every specialist application. It should not replace:

- Shopify as the commerce platform and storefront system.
- Canva as the visual design and editing workspace.
- Zoho Books (or another accounting package) as the accounting ledger.
- Shiprocket or Delhivery as shipping execution and carrier orchestration providers.
- Razorpay (or another payment gateway) as payment processing and settlement infrastructure.
- Meta Ads and Google Ads as advertising platforms.

Instead, BaseUnicorn connects them and answers the cross-system question that each individual provider cannot answer on its own:

> What is happening in this business, what should happen next, who or what should do it, what must be approved, and did the action produce the intended result?

## 1.2 Product promise

A founder should be able to:

1. Start a consumer brand with a structured plan and persistent business records.
2. Connect the tools and service providers the business already uses.
3. See an accurate picture of business performance and operational health.
4. Delegate defined workflows to AI teams and human collaborators.
5. Approve meaningful decisions without micromanaging every task.
6. Verify actions and measure the effect on revenue, margin, cash, inventory, customers and execution speed.
7. Grow from one brand to a portfolio without rebuilding the operating process.

## 1.3 What the product must not become

- A dashboard that only aggregates metrics.
- A chatbot that gives advice but cannot move work forward.
- A shallow clone of Shopify, Zoho, Canva or a shipping panel.
- A visual org chart where founders must understand 34 agents to get one job done.
- A brittle automation builder that creates duplicate orders, invoices, refunds, purchase orders or messages.
- A generic ERP that forces customers to abandon their existing systems.

## 1.4 The fundamental product layers

```mermaid
flowchart TB
  F[Founder / Team] --> UX[BaseUnicorn experience]
  UX --> L[Business lifecycle and goals]
  UX --> W[Work, tasks, approvals and outcomes]
  L --> C[Canonical business context / memory]
  W --> E[Workflow and policy engine]
  C --> E
  E --> A[AI agents + deterministic services]
  A --> X[Connector and human-handoff layer]
  X --> P[Shopify / Canva / Zoho / Shipping / Payments / Ads / Marketplaces]
  P --> X
  X --> C
  C --> I[Business intelligence and outcome history]
  I --> UX
```

The loop is intentional: BaseUnicorn does not merely send data to external systems. It reads back the result, updates the business record and makes that result visible to the founder.

---

# 2. Product principles

1. **Outcome-first UX.** Every screen must help the founder understand, decide, execute or verify something.
2. **Lifecycle-first navigation.** Organise the business around stages and recurring operating loops, not agents.
3. **Providers remain specialists.** Use each provider for the function it is designed to perform; BaseUnicorn coordinates across them.
4. **One canonical business model.** Translate provider data into BaseUnicorn's common business model while preserving source identity and provenance.
5. **Explicit source of truth.** Authority is chosen per object and sometimes per field, not by a simplistic global provider priority.
6. **Read before write.** Start integrations read-only. Enable writes only after sync quality, permissions and approval policies are validated.
7. **Draft before commit.** AI can prepare a price change, purchase order, invoice, shipment, design or campaign. External commitment requires policy authorisation and often human approval.
8. **Verify after write.** An API `200` response is not enough. Read the object back or consume the provider's confirmed state transition.
9. **Humans remain in the loop for consequential actions.** Money, legal/regulatory, external communication, publication, customer-impacting and destructive actions require approval unless a narrowly defined policy says otherwise.
10. **Visible uncertainty.** Mark information as verified, estimated, missing, stale, conflicting or awaiting review.
11. **Graceful degradation.** If an API or plan limitation blocks an integration, the product should provide an honest manual handoff rather than a dead end.
12. **Composable workflows.** A user outcome may span several providers, agents and human roles. The workflow is the product unit.
13. **No silent provider changes.** Never silently overwrite a provider's authoritative value with a BaseUnicorn calculation or another integration's value.
14. **One action log.** Every sync, recommendation, approval, external write, error and verification result is traceable.
15. **Expand from repeatability.** Make a small number of workflows excellent before widening the connector catalogue.

---

# 3. Customer segments and entry paths

## 3.1 Primary customer segments

### Persona A — Starting founder

- Has an idea, product concept or early prototype.
- Needs market validation, product definition, supplier discovery, compliance guidance, costing and launch planning.
- May not have Shopify, accounting or shipping accounts yet.
- Needs guided workspaces, educational explanations and partner handoffs.

### Persona B — Live early-stage consumer brand (primary paying user)

- Has a live store and real orders.
- Uses a mix of Shopify, payment gateways, shipping providers, accounting, ad platforms, Canva and spreadsheets.
- The founder personally coordinates work across tools.
- Wants business visibility, fewer manual reconciliations, early warnings and reliable execution.

### Persona C — Growing brand with a team

- Has functional owners across finance, operations, marketing, fulfilment and customer experience.
- Wants consistent processes, role-specific queues, approvals and auditability.
- Needs multiple integrations, stores, warehouses, ad accounts and users.

### Persona D — Agency / multi-brand operator (later)

- Runs multiple client brands or owned brands.
- Needs cross-brand views, reusable workflow templates and permission boundaries.
- Must never see another brand's records unless explicitly authorised.

## 3.2 Two entry paths, one workspace

```mermaid
flowchart TD
  A[BaseUnicorn visitor] --> B{What describes you?}
  B -->|I am starting a brand| C[Idea / product intake]
  B -->|I already run a brand| D[Existing brand audit]
  C --> E[Brand kit + opportunity workspace]
  D --> F[Store audit + business health assessment]
  E --> G[Create / claim brand workspace]
  F --> G
  G --> H[Connect providers progressively]
  H --> I[Shared business memory]
  I --> J[Lifecycle, workflows, Today cockpit]
```

An idea-stage customer must not be forced to connect tools they do not yet use. A live brand must not be forced through name generation and beginner education. Both converge on the same `Brand` and business memory.

## 3.3 Existing brand onboarding

1. Enter brand name, website/store URL, country, category, currency and primary sales channels.
2. Run an instant public audit where supported.
3. Create account and brand workspace.
4. Connect Shopify (or import a structured CSV if no connector exists).
5. Select the exact store/account to connect.
6. Show requested permissions in plain language.
7. Run initial sync and show progress by entity type.
8. Ask the founder to confirm the imported business identity and data.
9. Ask for only the missing financial assumptions: product costs, packaging, shipping assumptions, tax handling, payment fees and inventory lead times.
10. Connect the next provider based on the workflow the founder wants to activate.
11. Produce an immediate business health report; do not make the founder wait for the next morning.
12. Recommend three high-value workflows and let the founder switch them on.

## 3.4 Idea-stage onboarding

1. Capture product idea, target market, country, category, target customer and intended price band.
2. Generate a structured opportunity brief with evidence and assumptions separated.
3. Create a persistent brand workspace.
4. Turn the brief into lifecycle stages and milestones.
5. Guide product definition, economics, supplier research, compliance and launch.
6. Add provider connections only when relevant (Canva when creating assets, Shopify when preparing the store, Zoho when financial operations begin, shipping when fulfilment starts).
7. Transfer the same product, supplier, cost, compliance and decision records into the operating cockpit at launch.

---

# 4. The consumer business lifecycle

The lifecycle is a persistent model of the business. It is not a linear wizard that all customers must complete in order. A business can enter at any stage and move backwards when it changes product, market, supplier or channel.

## 4.1 Lifecycle stages

| Stage | Founder outcome | Core deliverables | Main external systems / humans |
|---|---|---|---|
| 0. Set up | Establish a trustworthy brand workspace | Brand profile, goals, roles, channels, integrations, policies | Shopify, accounting, payments, shipping, ads |
| 1. Validate | Decide whether an opportunity is worth pursuing | Market brief, customer hypotheses, competitor set, positioning, unit-economics hypothesis | Research sources, human customers, consultant |
| 2. Develop product | Define a product that can be manufactured and sold | Product specification, SKU structure, BOM, ingredients/materials, target cost, test plan | Labs, product developers, designers, factories |
| 3. Source & comply | Select suppliers and establish production/compliance readiness | Verified supplier profile, RFQs, quote comparison, samples, test reports, licence checklist, approved label | Supplier, lab, regulatory consultant, Zoho Books/Inventory (optional) |
| 4. Launch | Make the product commercially ready and start selling | Approved content, creative assets, Shopify products, launch checklist, channel pricing, launch campaign | Canva, Shopify, Meta, Google, marketplace, human reviewers |
| 5. Operate | Keep daily business operations accurate and under control | Daily brief, inventory, order/shipments, support, reconciliations, tasks and exceptions | Shopify, Shiprocket/Delhivery, Razorpay, Zoho Books, support tools |
| 6. Grow | Improve profitable demand and customer economics | Channel contribution, campaign experiments, creative testing, CRM/retention, pricing proposals | Meta, Google, Canva, CRM/WhatsApp/email, Shopify |
| 7. Expand | Add SKUs, channels, geographies or brands safely | Expansion case, new SKU plan, market/compliance pack, channel readiness, multi-brand reporting | Amazon, quick commerce, new logistics, new accounting orgs, partners |

## 4.2 Stage structure

Every stage should have the same reusable structure:

- **Objective:** Plain-language statement of the customer outcome.
- **Stage owner:** The person accountable (founder or team member).
- **Milestones:** Measurable checkpoints.
- **Tasks:** Human or agent work required to complete milestones.
- **Artifacts:** Documents, specifications, data records, assets and reports created.
- **External dependencies:** Required connected provider, supplier, lab or consultant.
- **Decisions:** Questions that require founder or authorised reviewer input.
- **Gate:** Conditions required to mark the stage complete.
- **Risks / blockers:** What prevents progress and what can unblock it.
- **Outcome:** What was actually achieved, with timestamp and evidence.

A stage must never show 100% complete merely because an agent created a document. Completion must be tied to verified evidence or a human sign-off where required.

## 4.3 Stage 1 — Validate

### Customer experience

The founder enters an idea. BaseUnicorn asks a small sequence of useful questions and researches the opportunity. It shows what it knows, what it assumes and what needs real-world validation.

### Features

- Idea intake and structured problem statement.
- Target customer, usage occasion, price point and channel hypotheses.
- Competitor/product catalogue with source links and retrieval timestamps.
- Review and complaint clustering (where data is legitimately available).
- Market map and differentiation hypotheses.
- Product positioning and initial claims/risks.
- Basic cost/price scenario model.
- Validation experiment planner: interview, landing page, preorder, sample test or channel test.
- Experiment result capture and decision record.

### Exit gate

Founder explicitly approves the opportunity brief and confirms the next product-development step. The stage must be labelled `hypothesis` until actual customer or market evidence is collected.

## 4.4 Stage 2 — Develop product

### Features

- Product specification record per SKU.
- Versioned formula/BOM and material list.
- Ingredient/material research with permitted-use status and sources.
- Nutritional/technical specification fields relevant to category.
- Target COGS, packaging cost, MOQ and target MRP/SP.
- Sample iteration history, comments, photos and approvals.
- Lab-test plan, sample chain-of-custody and result attachments.
- Product claims register; each claim has evidence, source, reviewer and allowed market/category.
- Pack-size and variant architecture.

### Exit gate

A versioned product specification is approved, a target cost is signed off, and all required product tests or human review steps are known. Do not mark a formula compliant merely because an LLM says it is.

## 4.5 Stage 3 — Source & comply

### Features

- Supplier records with legal name, GSTIN/tax identity where relevant, factory address, licences/certificates, category capability, MOQ, capacity, lead time and verification status.
- Supplier verification evidence and expiry reminders.
- RFQ builder tied to SKU/specification and quantity.
- Human-approved supplier outreach (email/WhatsApp connector later).
- Quote comparison normalised by unit, MOQ, packaging, tooling, freight, tax, payment terms and lead time.
- Sample request and sample evaluation tracker.
- Supplier scorecard from observed delivery, quality, responsiveness and price history.
- Compliance requirements by country × category pack.
- Licence/registration checklist with responsible person and expiry.
- Label/artwork checklist with versioned approved copy.
- Lab/consultant handoff with evidence upload.

### Exit gate

A selected supplier, agreed commercial terms, approved sample/specification, required compliance evidence and production-readiness decision exist. Regulatory decisions require authorised human review.

## 4.6 Stage 4 — Launch

### Features

- Launch brief and channel plan.
- Product master and channel-specific listing copy.
- Shopify product/variant draft creation from approved BaseUnicorn product data.
- Canva brand kit and approved template library.
- Canva asset generation through supported templates, with manual Canva fallback.
- Creative briefs, copy variants, asset review, comments and version approvals.
- Product photography/video shot list and human production handoff.
- Channel-level pricing and contribution simulation.
- Inventory readiness and fulfilment test order checklist.
- Shipping rules, zones, packaging and returns policy checks.
- Launch campaign brief and budget proposal.
- Go-live checklist with explicit owner and sign-off.

### Exit gate

Products are actually published in the target channel, checkout/payment flow is tested, fulfilment path is configured, required claims/labels are reviewed and initial inventory is available. A generated launch plan is not a launch.

## 4.7 Stage 5 — Operate

This is the first major paid-product focus. It must be built around complete end-to-end workflows, not a set of disconnected agent demos.

### Core daily capabilities

- Today brief: sales, orders, contribution margin, stock, delivery/RTO, payouts, ad spend, pending approvals and exceptions.
- Order health and exception queue.
- Inventory health and reorder recommendations.
- Shipping/fulfilment status and NDR/RTO queue.
- Payment capture/refund/payout visibility.
- Accounting sync and reconciliation.
- Customer support drafts and escalation.
- Purchase order/bill workflows.
- Task execution history and action verification.
- Integration health, last sync and data freshness.

### Exit / success condition

The brand has repeatable operating routines that run on schedule or from business events, are accurate against provider sources, and produce measurable outcomes with safe human control.

## 4.8 Stage 6 — Grow

### Features

- Contribution-margin-based channel and campaign reporting.
- Meta and Google reporting with attribution caveats.
- Creative briefing and test matrix.
- Canva template generation and asset versioning.
- Campaign budget recommendations with explicit evidence and approval.
- Product-page and offer experiments.
- Customer cohort, repeat purchase and retention analysis.
- CRM segmentation and campaign draft handoff (provider connector later).
- Creator/affiliate discovery and outreach workflow (human approval for communication and contracts).
- Pricing/promo calendar and margin guardrails.

### Important rule

Do not optimise for ROAS or gross revenue alone. Use the brand's chosen margin definition, stock availability, cash constraints and customer-quality metrics. Ad platforms' attribution numbers are not identical to Shopify's order truth.

## 4.9 Stage 7 — Expand

### Features

- New SKU opportunity and product extension case.
- New channel economics and readiness assessment.
- New country/category compliance pack selection.
- New warehouse/3PL and shipping lane assessment.
- Marketplace launch checklist (Amazon first after core operations).
- New entity/Zoho organisation mapping.
- Multi-brand portfolio dashboard.
- Consolidated vs entity-level financial views.
- Role and budget boundaries by brand.

---

# 5. Information architecture and customer experience

## 5.1 Global navigation

Keep the main application simple:

1. **Today** — what needs attention now?
2. **Journey** — where is the business in its lifecycle?
3. **Work** — what work is open, in progress, blocked or complete?
4. **Intelligence** — what is happening in the business and why?
5. **Approvals** — what decisions need an authorised human?
6. **AI Team** — which agents and workflows are running, and with what permissions?
7. **Connections** — connected providers, data health and account mapping.
8. **Settings** — business profile, goals, roles, autonomy, budgets and billing.

The current repository's brand routes and screens should be extended rather than replaced wholesale. Keep URL conventions stable unless there is a clear migration plan.

## 5.2 Today screen

The Today screen is the primary home for a live brand.

### Required sections

- Date range and business timezone.
- Data freshness strip: last successful sync per key provider.
- Core metrics: net sales/revenue, orders, AOV, contribution margin, cash/payout status, inventory risk and fulfilment health.
- Three highest-priority recommended actions.
- Critical exceptions and blockers.
- Pending approvals.
- Work completed since last visit.
- Agent/workflow status and failures.
- Quick actions: create task, run sync, add expense/COGS, ask question, open workflow.

### Metric presentation

Every metric must show:

- Value, currency and date range.
- Source(s) used.
- Definition/formula.
- Last updated time.
- Whether it is verified, estimated, incomplete or stale.
- Drill-down to source records.

Never display a margin value without making clear whether it is CM1, CM2, CM3, gross margin, net margin or accounting profit.

## 5.3 Journey screen

- Show all lifecycle stages and stage state (`not_started`, `in_progress`, `blocked`, `awaiting_review`, `complete`, `not_applicable`).
- Show stage owner, progress, blockers, due dates and required integrations.
- Allow entering a stage directly; earlier stages are not mandatory for an existing business.
- Allow a stage to be reopened when a material assumption, SKU or market changes.
- Show the evidence and deliverables supporting completion.
- Show next recommended milestone, not an arbitrary checklist count.

## 5.4 Work screen

Work is the unified view for human and AI tasks.

Filters:

- My tasks / all tasks.
- Stage / workflow.
- Assignee (person or agent).
- Priority.
- Status.
- Provider dependency.
- Waiting on approval / external provider / human / data.

Every task needs a clear expected output and acceptance condition. “Research competitors” is incomplete; “produce a cited comparison of the 10 most relevant products, with current price, pack size, claims, review themes and source date” is a task.

## 5.5 Intelligence screen

Organise by business question, not by data table:

- Sales and demand.
- Product and SKU economics.
- Marketing and acquisition.
- Inventory and purchasing.
- Orders, shipping, returns and RTO.
- Cash, payments and accounting.
- Customers and repeat purchase.
- Supplier and manufacturing performance.

Include reconciliation views where provider data disagrees. Do not hide conflicts by selecting one value silently.

## 5.6 AI Team screen

- Show role, responsibilities, assigned workflows and status.
- Show data/tools each agent can access.
- Show spend and recent run outcomes.
- Show autonomy level by action group.
- Show quality/error history.
- Allow pause/resume of a workflow or agent.
- Do not make the org chart the first-run experience.

## 5.7 Connections screen

This is not just a grid of provider logos. It is an integration control centre.

Each connection card must show:

- Provider and account name (e.g. `Shopify — unbrand.myshopify.com`).
- Connected brand(s).
- Capabilities enabled (read, draft/write, webhook, scheduled sync).
- Permission scopes granted.
- Data last synced and last successful sync.
- Sync lag / error / reconnect state.
- Data types imported.
- Account/warehouse/ad-account mappings.
- Actions available and whether approval is required.
- Disconnect, reconnect, test and sync-now controls.

---

# 6. The integration philosophy: connect the stack, don't replace it

## 6.1 The provider boundary

BaseUnicorn must be the cross-provider coordinator. Each provider remains responsible for its specialised job.

| Business function | Likely provider | Provider remains authoritative for | BaseUnicorn's responsibility |
|---|---|---|---|
| Storefront, catalogue, ecommerce orders | Shopify | Published product/variant IDs, store prices, order and fulfilment state in the store | Draft changes, analyse catalogue/orders, orchestrate workflows, verify provider state |
| Visual design and creative editing | Canva | Editable design document and user edits in Canva | Maintain brand brief/templates, request generated design, track/export approved asset, link back to Canva |
| Accounting ledger | Zoho Books or other accounting system | Official invoices, bills, tax setup, journal/ledger entries and accounting status | Reconcile operational facts, prepare drafts, highlight exceptions, request accountant approval |
| Inventory/warehouse (if used) | Shopify, Zoho Inventory, WMS/ERP | Stock quantities according to explicitly selected inventory master | Maintain source policy, detect discrepancies, propose transfers/reorders, avoid competing writes |
| Shipping aggregation | Shiprocket | Aggregated shipment creation, courier assignment, labels, NDR and shipment tracking as exposed by account | Map orders to shipments, monitor exceptions, recommend actions, verify tracking state |
| Direct carrier logistics | Delhivery | Waybill, scan events, pickup, label and carrier delivery state | Connect delivery state to the canonical order and exception workflows |
| Payment gateway | Razorpay or other gateway | Gateway payment IDs, authorisation/capture/refund and settlement records | Match payments to orders and payouts, flag discrepancies, prepare approved refunds |
| Paid acquisition | Meta Ads / Google Ads | Campaign configuration, spend and platform-reported attribution | Compare spend to commerce margin, recommend budget changes, prepare approved actions |
| Marketplace | Amazon SP-API etc. | Marketplace listings, orders, inventory and settlement reports | Normalise marketplace data and reconcile with other operating systems |
| Customer messaging / CRM | WhatsApp provider, Klaviyo, Gorgias, Zoho Desk etc. | Consent, campaign delivery, inbox/ticket state and provider-specific templates | Draft, route, personalise within policy, track outcome and escalation |
| Human services | Lab, consultant, designer, photographer, manufacturer | Physical work and professional sign-off | Create brief, track status, collect evidence and turn result into business memory |

## 6.2 Important distinction: system of record vs system of action

A provider can be the system of record for one object and only a system of action for another. Define authority per entity and sometimes per field.

Example:

- Shopify is authoritative for the public product title, live selling price and ecommerce order status.
- BaseUnicorn's product specification can be authoritative for the approved formula, BOM, claims evidence and target COGS.
- Zoho Books is authoritative for a posted bill and its accounting status.
- Shiprocket is authoritative for the shipment it created and its assigned AWB/status.
- Delhivery is authoritative for its own carrier scan events.
- Canva is authoritative for the editable design document; BaseUnicorn stores the approved exported asset/version and a backlink.

Do not let Shopify's unit cost field silently overwrite the finance-approved COGS if Zoho or the founder has a different source. Do not let a shipping aggregator overwrite an accounting bill. Record differences and route them for resolution.

## 6.3 Brand source-of-truth policy

Create a per-brand policy that declares the master provider for each domain:

```json
{
  "catalogue": { "master": "shopify", "writeBack": true },
  "sellingPrice": { "master": "shopify", "writeBack": true },
  "productSpecification": { "master": "baseunicorn", "writeBack": false },
  "inventory": { "master": "shopify", "writeBack": true },
  "accountingLedger": { "master": "zoho_books", "writeBack": "draft_only" },
  "shipmentStatus": { "masterByShipment": true },
  "paymentStatus": { "masterByPayment": true },
  "adSpend": { "masterByPlatform": true },
  "brandAssets": { "master": "canva", "approvedCopyInBaseUnicorn": true }
}
```

This is illustrative. The user must choose the inventory master if Shopify, Zoho Inventory or another WMS overlaps. Shipment/payment/ad records are authoritative within their own provider, then joined to canonical orders through explicit mappings.

### Source conflict rules

- Keep `source`, `externalId`, `integrationId`, source timestamp and sync timestamp on imported facts.
- Preserve raw provider payload securely where required, but never send it wholesale to the model.
- Use deterministic precedence only where the brand has configured it.
- If two sources disagree and no policy decides, mark the value `conflict` and create a reconciliation task.
- Show the founder both values, their timestamps and the proposed resolution.
- Never silently overwrite manual corrections or audited accounting values.
- Store manual overrides with user, reason, timestamp and expiry/review date.

---

# 7. Provider integration matrix and priority

Priority describes the recommended product build order, not a guarantee of API access or provider approval.

| Priority | Provider | Main use | Initial mode | Later mode | Why / dependency |
|---|---|---|---|---|---|
| P0 | Shopify | Store, products, variants, orders, inventory | Read + sync | Controlled draft/write actions | Foundation for live-brand operating workflows; connector already exists |
| P1 | Shiprocket | Shipping aggregation, labels, tracking, NDR, RTO | Read + track | Create shipment, label, pickup, approved actions | High operational value in India D2C |
| P1 | Razorpay | Payment lifecycle, refunds, settlements | Read + reconciliation | Approved refund actions where justified | Connects payment/order/cash truth |
| P1 | Zoho Books | Accounting, invoices, bills, POs, vendor payments | Read + match + draft | Approved document creation; no silent ledger posting | Converts operational intelligence into finance workflow |
| P1/P2 | Delhivery | Direct-carrier shipping | Read + track | Create/update/cancel shipment with approval | Important where brand contracts directly with Delhivery rather than via Shiprocket |
| P2 | Canva | Brand assets, template autofill, export | User-authorised design access | Create design from approved templates and export assets | Valuable launch/growth workflow; API plan constraints and asynchronous jobs |
| P2 | Meta Ads | Campaign insights and spend | Read-only | Budget/campaign changes after app review and approvals | Growth intelligence and margin-aware marketing |
| P2 | Google Ads | Campaign insights and spend | Read-only | Mutations after OAuth + developer token/access approval | Same as Meta; separate API access path |
| P3 | Amazon SP-API | Marketplace orders, listings, inventory, reports | Read + sync | Controlled listing/inventory actions | Significant approval, role and restricted-data requirements |
| P3 | Zoho Inventory / other WMS | Multi-warehouse inventory | Read-only | Defined stock/document actions | Only if customer uses it as inventory master |
| P3 | WhatsApp/CRM/support | Customer communications and retention | Draft + read | Send approved/templated messages | Requires opt-in, template, provider and messaging policy work |
| P3 | Google Analytics / pixels | Session and conversion context | Read | Limited config | Attribution and website funnel context |

**Do not build all P1/P2 connectors concurrently.** Start with the workflows and customer cohort that justify them. A provider connection that is not used by a high-value workflow is not a priority.

---

# 8. Provider-specific product and technical requirements

## 8.1 Shopify — commerce foundation

### What the founder experiences

1. Click `Connect Shopify` from Connections or an onboarding step.
2. Enter/confirm the store domain and see the permission list.
3. Authorise the BaseUnicorn app in Shopify.
4. Return to BaseUnicorn and select the target brand.
5. See sync progress by products, variants, locations, inventory, orders, refunds and fulfilments.
6. Review imported totals and data gaps.
7. Confirm whether Shopify is the inventory master.
8. Activate the first workflows.

### Data to import

- Store identity, currency, timezone and locations.
- Products, variants, SKUs, prices and statuses.
- Inventory items and levels by location.
- Orders, order lines, discounts, tax, shipping, refunds and cancellations.
- Fulfilments and fulfilment status.
- Minimal customer attributes needed for operations (avoid names/emails/phone numbers unless a specific approved workflow requires them).
- Product media references and product descriptions where useful.

### Actions to enable in sequence

**Read-only first:** query products, orders, inventory, refunds and fulfilments.  
**Draft/write next:** create/update product drafts, price proposal, discounts or inventory changes only where APIs and scopes support it and where policy allows.  
**Never assume:** a Shopify mutation means the whole business workflow is complete. Read the state back after mutation.

### Technical requirements

- Use the versioned GraphQL Admin API; pin an explicit version and upgrade deliberately.
- Keep access scopes minimal. Request new scopes only when a feature requires them.
- Validate OAuth callback HMAC, state, nonce and shop domain.
- Use webhooks for near-real-time signals, but use periodic reconciliation syncs as a safety net.
- Deduplicate by provider webhook ID and stable entity external ID.
- Assume webhooks can arrive out of order; use provider timestamps/updatedAt and re-fetch canonical object when necessary.
- Implement rate-limit-aware GraphQL query cost handling and backoff.
- Respect Shopify privacy webhooks and protected customer-data obligations.
- Keep GraphQL API version, scopes and app distribution state visible in integration metadata.

### Important customer UX

If a sync imports orders but misses some line items, tell the user. If product costs are missing, do not display a definitive contribution margin. If the connection is stale, mark metrics stale and explain the effect.

## 8.2 Shiprocket — shipping aggregator

### What the founder experiences

1. Select `Connect Shiprocket`.
2. Explain whether the connection is API token based and what account access is needed.
3. Connect one account and select the pickup locations/warehouses to map.
4. Import available orders/shipments/tracking state and reconcile against Shopify orders.
5. Choose whether Shiprocket is the default shipping provider or only used for selected lanes/channels.
6. Activate NDR/RTO and shipment monitoring.

### Data to import

- Shiprocket order and shipment IDs.
- AWB, courier, service and fulfilment state.
- Pickup address/warehouse identifiers.
- Labels, manifests and invoice/document references where exposed.
- Tracking history and NDR events.
- Shipping charges and COD remittance/settlement details where available to that account.
- Return/exchange records where available.

### Actions to enable in sequence

- Fetch courier serviceability and shipping estimates.
- Create shipment for an eligible order.
- Generate label/manifest and pickup request.
- Cancel/update shipment only under explicit policy and provider constraints.
- Create NDR follow-up tasks.
- Do not automatically reattempt, cancel or change courier without a validated rule and approval policy.

### Technical requirements

- Implement authentication/refresh strategy according to current Shiprocket API contract; do not hardcode credentials.
- Verify incoming webhooks using the security token/header configured for that callback. Shiprocket documentation describes an optional security token carried as `x-api-key`; do not assume Shopify-style HMAC exists.
- Persist provider webhook IDs if supplied; otherwise construct a dedupe key from stable AWB/status/event time fields and reconcile by fetching current tracking state.
- Handle webhook duplicate, delayed and out-of-order status updates.
- Maintain mapping from BaseUnicorn order to Shopify order, Shiprocket order, shipment and AWB.
- Ensure a shipment is created once. Repeated workflow execution must not create a second shipment.
- Store the actual shipping charge/settlement source separately from estimates.

### Important provider distinction

Shiprocket is an aggregator/orchestration layer. If a Shiprocket account selects Delhivery as its underlying courier, the brand should not also create a separate Delhivery direct shipment for the same order. Carrier choice belongs to a single configured fulfilment route per order/shipment.

## 8.3 Delhivery — direct carrier option

Use Delhivery directly only when the brand has a direct Delhivery account/contract or a workflow that requires its direct APIs. Otherwise use Shiprocket as the aggregator and treat the courier scan data as part of the Shiprocket shipment.

### Data and actions

- Pincode serviceability.
- Waybill allocation.
- Shipment manifestation/create and update/cancel.
- Shipment tracking and scan history.
- Shipping cost estimate.
- Label generation.
- Pickup request and warehouse/pickup location management.
- Delivery scans, exceptions and NDR/return-to-origin state.

### Technical requirements

- Credentials and production/staging base URLs vary by client account; store them per integration and environment.
- Delhivery documentation identifies a client-specific API token. Treat it as a secret and encrypt it.
- Tracking can be pulled and the provider documents scan-push/webhook options; use webhook when enabled and reconciliation polling as a fallback.
- Keep a provider-specific mapping for scan codes to BaseUnicorn canonical shipment states. Never assume each carrier uses the same vocabulary.
- Use AWB as the provider shipment identity and retain the original scan event history.
- Before shipment creation, verify serviceability, pickup location, package dimensions/weight and order eligibility.
- Do not create a second shipment where Shiprocket already owns fulfilment.

## 8.4 Zoho Books — accounting system

### Product boundary

Zoho Books is the accounting application, not a replacement for commerce order management or warehouse management. Do not infer a posted accounting transaction merely from an order being placed in Shopify.

### What the founder experiences

1. Select `Connect Zoho Books`.
2. Authorise the application via OAuth.
3. Select the correct Zoho organisation (and region/data centre).
4. Map the organisation to this BaseUnicorn brand.
5. Review chart-of-account, tax, customer/vendor and item mappings needed for supported workflows.
6. Start in read-only mode and compare totals for a selected period.
7. Enable draft creation only after reconciliation is acceptable.
8. Require accountant/founder approval before bills, payments, invoices or other consequential accounting records are posted/approved.

### Data to read

- Organisation identity, base currency, timezone and tax settings.
- Chart of accounts and tax rates needed for mapping.
- Customers and vendors.
- Items.
- Invoices, credit notes and customer payments.
- Bills, purchase orders and vendor payments.
- Expenses and bank transactions/feeds where accessible under granted scopes.
- Document status, payment status and balances.

### Actions to support carefully

- Prepare a draft purchase order based on an approved BaseUnicorn reorder decision.
- Prepare a draft bill from a supplier invoice, with attachment and line-item match.
- Prepare draft invoice/credit note where a brand's accounting workflow requires it.
- Never create duplicate invoices/bills/payments on retry.
- Never mark a bill paid based on an external bank/payment event without matching and policy validation.
- Do not post journal entries or approve statutory/tax filings in the first release.

### Data-centre and OAuth requirements

- Zoho Books has regional API data centres. For an Indian organisation, resolve and store the `.in` API domain rather than hardcoding the US `.com` domain.
- Use OAuth 2.0 with least-privilege scopes. Access tokens expire; refresh tokens must be kept confidential and refreshed server-side.
- Store `organization_id`, data-centre host, API version and granted scopes in integration metadata.
- Handle token revocation and refresh failure by moving the integration to `reconnect_required` and explaining what workflows are affected.
- Be mindful of API usage quotas. Use incremental sync, batch calls where supported, pagination and retry/backoff.

### Zoho Books vs Zoho Inventory

Do not assume Zoho Books is the inventory master. If a customer uses Zoho Inventory, integrate it as a distinct provider/domain. The founder must explicitly choose whether Shopify, Zoho Inventory or another WMS owns stock quantity. Zoho Books may hold item/accounting records while a different system controls warehouse availability.

## 8.5 Razorpay — payments and settlements

### Product boundary

Razorpay is authoritative for its own payment IDs, payment states, refunds and settlement records. Shopify is authoritative for the ecommerce order. BaseUnicorn matches these entities; it must not collapse them into one record.

### Data to read

- Orders created in Razorpay, payment IDs and order IDs.
- Authorised/captured/failed payment states.
- Refunds and refund status.
- Fees, tax and settlement records where accessible.
- Disputes/chargebacks where exposed and relevant.
- Webhook delivery metadata.

### Workflows

- Match Shopify order to Razorpay order/payment using stored references, notes and amount/currency/timestamp checks.
- Detect Shopify order marked paid without matching captured payment (or equivalent payment source).
- Detect captured payment with no Shopify order mapping.
- Reconcile refunds across Shopify and Razorpay; show partial and multiple refunds correctly.
- Match settlements to captured payments and identify fees, holdbacks, adjustments and missing payouts.
- Prepare refund proposal; require specific approval before initiating.

### Technical requirements

- Store API key secrets encrypted; use least privilege and environment separation.
- Verify webhook signatures using the exact raw request bytes and provider webhook secret; do not parse/serialise JSON before signature verification.
- Deduplicate using provider event ID and payment/refund IDs.
- Handle events as asynchronous snapshots: an event name does not guarantee the current entity is still in that state. Fetch the latest entity for critical decisions.
- Use the provider's idempotency mechanism for the exact operation where documented. Do not assume one universal idempotency header works across all endpoints.
- Do not fulfil an order based only on an `authorized` payment if the business policy requires `captured`.

## 8.6 Canva — creative production and brand assets

### Product boundary

Canva remains the editable design workspace. BaseUnicorn manages the creative brief, approved copy/data, template selection, generation request, review state, exported asset and usage context. Do not attempt to rebuild a Canva editor inside BaseUnicorn.

### What the founder experiences

1. From a launch or growth workflow, select `Create with Canva`.
2. Connect Canva using user-authorised OAuth.
3. Choose a brand template (or use a manually linked template) and confirm which data fields it expects.
4. BaseUnicorn fills approved fields: product name, product benefit text, offer, price, dimensions, product image, campaign theme and CTA.
5. Canva generates an editable design asynchronously.
6. BaseUnicorn shows generation status and opens the design in Canva for manual editing.
7. The founder/team reviews and approves the design in BaseUnicorn.
8. Export the approved asset, store its version/metadata in BaseUnicorn and make it available to Shopify/Meta workflow steps.

### Feature set

- Brand profile: logo, palette, typography, voice, legal disclaimers and approved claims.
- Asset library with file type, dimensions, usage rights, campaign, product/SKU and approval state.
- Creative brief generator.
- Template registry per format (Instagram post, story, reel cover, marketplace image, ad format, product infographic, email banner etc.).
- Template field schema and validation.
- Canva design/template linking.
- Autofill job create/status polling.
- Export request and output import.
- Preview, comments and approval in BaseUnicorn.
- Version history, source design link and provenance.
- Manual fallback: download a brief, open Canva, upload the finished file into BaseUnicorn.

### Constraints and implementation notes

- Canva REST APIs require OAuth and endpoint-specific scopes.
- Autofill is not an immediate synchronous action. Create a job, poll/receive status according to the documented API and handle failure/expiry.
- Autofill/brand-template functionality is dependent on the user's Canva plan; current Canva documentation states Pro/Teams/Enterprise eligibility. Check current plan and endpoint eligibility at implementation time.
- Do not promise every Canva Free user can use automated Brand Template Autofill.
- If the user's plan or template permissions do not allow Autofill, offer a clear manual Canva workflow.
- Canva API capability availability and app approval must be checked before making the integration a core onboarding dependency.
- Do not claim BaseUnicorn can edit arbitrary Canva documents programmatically unless the relevant endpoint and permission support it.

## 8.7 Meta Ads — acquisition data and controlled actions

### First release: read-only

- Connect ad accounts and business assets.
- Read campaign/ad set/ad status, spend, impressions, clicks, CPM, CPC, CTR and platform-attributed conversions where available.
- Store reporting level, attribution window, currency, timezone and date range.
- Map ad account/campaigns to brand, product and channel.
- Match daily spend with Shopify sales, but label the attribution model and do not equate platform-reported ROAS with contribution margin.

### Later: controlled actions

- Create/modify campaign and ad set drafts only after the app has the required permissions and review status.
- Budget changes require approval and a maximum daily/period guardrail.
- Pause actions require a policy threshold, approval or explicit autonomy setting.
- Creative publication requires approved asset, copy, destination URL and tracking checks.
- Log before/after values and verify with a subsequent read.

### Constraints

- `ads_read` and management permissions are different. The latter may require App Review and appropriate access levels.
- Do not promise campaign write access to customers until Meta app permissions, review and business-account access are approved.
- Build read-only reporting first. The product must remain useful if write permissions are unavailable.

## 8.8 Google Ads — acquisition data and controlled actions

### First release: read-only

- Connect Google Ads account(s) using OAuth.
- Use GAQL reporting for campaign/ad group/keyword/asset performance as appropriate.
- Store customer account ID, manager account relationship, currency, timezone, reporting range and attribution settings.
- Track Google Ads spend and conversions separately from Shopify's order facts.

### Later: controlled actions

- Create campaign/budget/ad group/asset drafts only after all required permissions and checks.
- Budget mutations require approval, maximum delta, max daily/period spend and post-write verification.
- Use provider-specific mutation operations and account ownership constraints.

### Constraints

- Google Ads API requires OAuth credentials and a developer token. The developer token has an access level that determines permitted usage.
- Some account hierarchies require a `login-customer-id` header.
- Do not treat a Google Ads API key as sufficient access. Apply for required developer-token access before promising a customer-facing feature.

## 8.9 Amazon Selling Partner API — marketplace expansion

- Separate Amazon seller authorisation from Shopify OAuth.
- Model marketplace, seller account, marketplace region and seller role explicitly.
- Start with order, listing, inventory and report ingestion without restricted PII unless absolutely necessary.
- Use SP-API notifications where useful, backed by reconciliation polling.
- Respect role-based access, restricted-data tokens and marketplace-specific limitations.
- Add settlement/fee reports as a distinct financial source.
- Do not merge Amazon settlement reports into Shopify revenue; retain marketplace-specific order and settlement provenance.

## 8.10 Other integrations

Build a capability-based connector registry so additional providers can be added without changing the product's lifecycle model. Candidates include:

- Zoho Inventory or another WMS for inventory master/warehouse flows.
- Tally/export workflows for customers who use Tally rather than Zoho Books. Start with controlled imports/exports if reliable API integration is not available in the target setup.
- WhatsApp Business Platform or an approved provider for transactional customer communication.
- CRM/email platforms such as Klaviyo or other customer-selected tools.
- Gorgias/Zoho Desk or other support systems for ticket ingestion and response drafts.
- Google Analytics 4 for website funnel and traffic context.
- WooCommerce and other commerce systems after the Shopify workflow is stable.

Do not build a provider connector solely because it is popular. First define a user outcome, minimum required data, API access and the workflows it enables.

---

# 9. Integration UX: make connecting providers feel coherent

## 9.1 Connection flow

Every provider uses the same user experience, even though its authentication/API details differ.

```mermaid
flowchart TD
  A[User selects Connect provider] --> B[Explain what it enables]
  B --> C[Show data requested and actions possible]
  C --> D[Provider authorisation / credential entry]
  D --> E[Validate credentials and scopes]
  E --> F[Select account, organisation, store or warehouse]
  F --> G[Map to BaseUnicorn brand and data domains]
  G --> H[Initial sync / import]
  H --> I[Show imported counts, gaps and conflicts]
  I --> J[User confirms source-of-truth policy]
  J --> K[Connection ready]
  K --> L[Suggest workflows unlocked by this connection]
```

## 9.2 Plain-language permission screen

Before leaving BaseUnicorn, show:

- What BaseUnicorn will read.
- What it may create/update later.
- Whether the initial connection is read-only.
- Which workflows need these permissions.
- Whether the provider requires an eligible paid plan or app approval.
- How to revoke access.

Avoid generic copy such as “BaseUnicorn wants access to your account.” Name the concrete resources.

## 9.3 Account and entity selection

Many providers return several accounts, organisations, stores, pages, ad accounts, warehouses or pickup locations. Never silently choose the first result.

Ask the user to select the intended account and show its identity, currency, region and relevant business name. Store provider account IDs as stable identifiers.

## 9.4 Initial sync progress

Show progress by object type, not an indeterminate spinner:

- Products: 120/120.
- Variants: 340/340.
- Orders: 4,820/4,820.
- Inventory locations: 3/3.
- Refunds: 27/27.
- Shipments: waiting for shipping connection.

Show partial failures and the next action. Don't block the entire workspace when one optional resource fails.

## 9.5 Data review and mapping

Ask for confirmation on ambiguous mappings:

- Shopify store currency vs brand currency.
- Multiple locations vs one warehouse.
- Shopify SKU vs internal SKU code.
- Shipping-provider order ID vs store order ID.
- Zoho item vs Shopify variant.
- Zoho vendor vs BaseUnicorn supplier.
- Razorpay order/payment vs Shopify order.
- Ad account/campaign vs brand/product.

Provide a mapping table with confidence and an edit action. Save accepted mappings and allow a human correction.

## 9.6 Disconnect, reconnect and provider changes

- Disconnect must stop future syncs and actions immediately.
- Revoke/delete tokens where provider API supports it.
- Keep historical business facts and action logs unless the user requests deletion or retention policy requires it.
- Mark dependent workflows as `blocked_connection` and show alternatives.
- Reconnect must revalidate scopes and account identity; do not assume the same provider account was reconnected.
- If an account changes, create a new connection identity and a reconciliation task; do not merge records by name alone.

## 9.7 Manual fallback

Every integration should define a fallback mode:

- CSV import/export with strict schema validation.
- Manual provider link and checklist.
- Upload invoice/label/design/report file.
- Copy-ready draft message or purchase order.
- Human handoff task.

A fallback must state which automation is unavailable and what the user must do. Never display a fake “connected” state for a manual process.

---

# 10. Canonical business data model and system of record

## 10.1 Canonical model principle

Provider connectors normalise data into a provider-neutral model, with source provenance retained. Workflows and metrics read from this canonical model; they do not independently scrape or query every provider for every decision.

Existing models such as `Product`, `Variant`, `Order`, `Shipment`, `Return`, `Payout`, `AdSpendDaily`, `Supplier`, `Sku` and `PurchaseOrder` should be extended deliberately, not duplicated.

## 10.2 Core domains

- Identity and workspace: workspace, member, role, brand.
- Lifecycle: stage, milestone, stage evidence, stage decision.
- Product: product, SKU, variant, BOM, specification version, claims, label version, test report.
- Supplier: supplier, verification, RFQ, quote, sample, purchase order, supplier performance.
- Commerce: channel, product listing, order, line item, discount, refund, fulfilment.
- Inventory: item, location, stock level, reservation, adjustment, stock transfer, inbound PO.
- Logistics: shipment, package, carrier, AWB, scan, NDR case, delivery attempt, RTO, shipping charge.
- Payments: payment, refund, settlement, fee, dispute, payout.
- Accounting: customer/vendor mapping, invoice, credit note, bill, PO, expense, bank transaction, tax mapping.
- Marketing: ad account, campaign, ad set, ad, asset, daily performance, attribution record.
- Customer: customer reference, consent, cohort, ticket, message/campaign references.
- Work: task, workflow run, step, approval, event, run, agent, decision, outcome.
- Assets: file, external design reference, export, version, rights, approval and usage context.

## 10.3 Source provenance fields

For external or calculated data, preserve:

- `sourceProvider` / `source`.
- `integrationId`.
- `externalId`.
- `externalParentId` where applicable.
- `sourceCreatedAt` and `sourceUpdatedAt`.
- `observedAt` / `syncedAt`.
- `sourceVersion` / API version where useful.
- `raw` or secure raw-payload reference.
- `normalisationVersion`.
- `confidence/status` (verified, estimated, missing, stale, conflict, manually_overridden).

Do not place secrets or unrestricted customer PII in `raw` blobs that flow into model prompts.

## 10.4 Proposed additive models / schema changes

Inspect the actual schema before adding. Reuse existing tables where possible. Candidate additions:

### Lifecycle

- `BrandStage`: brandId, stageKey, state, ownerUserId, startedAt, completedAt, dueAt, progress metadata.
- `Milestone`: brandId, stageKey, key, title, state, owner, dueAt, acceptance JSON, evidence references.
- `StageEvidence`: brandId, stageKey, milestoneKey, artifactId or external reference, type, verifiedBy, verifiedAt, status.
- Lifecycle definitions should be content-driven/versioned by country/category pack; brand-specific state lives in the database.

### Workflow

- `WorkflowDefinition` may live in versioned `company/workflows/` content first; do not over-model it in DB until needed.
- `WorkflowRun`: brandId, definitionKey/version, triggerEventId, state, input snapshot, outcome, startedAt, endedAt.
- `WorkflowStep`: workflowRunId, sequence, stepKey, owner/agent, status, input/output reference, retry, error, external action ID.
- Link existing `Task` to `stageKey`, `workflowRunId` and optional `milestoneId` rather than creating a parallel task table.

### Webhook and sync reliability

- `WebhookReceipt`: provider, integrationId, providerEventId/dedupeKey, headers metadata, receivedAt, verifiedAt, processingState, attempts, error, payloadRef or sanitised payload.
- `SyncCheckpoint`: integrationId, objectType, cursor/updatedSince, lastSuccessfulAt, overlap window and sync mode.
- `SyncRun`/`SyncLog` extension: per-object counts, per-object errors, retry state, next retry, records seen/changed/skipped.

### Action execution and audit

- `ConnectorActionExecution`: brandId, integrationId, provider, actionKey, actionIdempotencyKey, requestedBy, taskId/runId/approvalId, payloadHash, redacted input, externalId, status, attemptedAt, completedAt, verifiedAt, provider response reference, error.
- `Approval` extension: expiresAt, policyVersion, riskClass, exact payload hash, amount/currency, provider target, reviewer role and decision reason.
- Keep the existing `Approval` and `Run` model; do not replace them.

### Integration identity and mapping

- Add stable `externalAccountId`, `displayName`, `region`, `capabilities`, `lastHealthCheckAt`, `errorCode` and `reconnectReason` to `Integration` as required.
- Change the current one-connection-per-provider-per-brand assumption. Minimum first step: unique `[brandId, key, externalAccountId]` so multiple store/account connections can exist.
- Longer-term multi-brand sharing: introduce a workspace-owned `ProviderConnection` plus `BrandIntegrationBinding` join table so one authorised provider account can be mapped to multiple brands with explicit data boundaries. Do not duplicate a shared credential across multiple brand rows forever.
- Add `ExternalEntityMapping`: brandId, provider, integrationId, entityType, externalId, internalEntityType, internalId, mappingMethod, confidence, verifiedBy and timestamps.

### Source-of-truth policy

- `BrandDataPolicy` or equivalent stores domain/field-level primary source, allowed writeback, conflict strategy and approval requirement.
- Keep policy schema typed and validated with Zod; do not use arbitrary unvalidated JSON as policy code.

### Creative assets

- Extend existing `Asset` or add `ExternalAssetReference` with provider, external design ID, external URL, export storage key, version, format, dimensions, campaign/SKU link, rights/usage metadata and approval status.

These are recommendations, not permission to add every table in one PR. Start with the minimal fields required for the first complete workflow.

---

# 11. Connector architecture

## 11.1 Extend the existing connector contract

Do not build another connector framework. Extend `packages/connectors/src/contract.ts` only where the next provider requires it.

A connector should expose typed capability metadata:

```ts
export type ConnectorCapability =
  | "read_catalogue"
  | "read_orders"
  | "read_inventory"
  | "read_shipments"
  | "read_payments"
  | "read_accounting"
  | "read_ads"
  | "read_assets"
  | "create_draft"
  | "write_catalogue"
  | "create_shipment"
  | "create_accounting_document"
  | "issue_refund"
  | "change_ad_budget"
  | "export_asset";

export type ConnectorManifest = {
  key: string;
  displayName: string;
  auth: "oauth" | "api_key" | "oauth_or_api_key";
  scopes: string[];
  capabilities: ConnectorCapability[];
  regions: string[];
  setupRequirements: string[];
  sync: {
    full(ctx: SyncCtx): Promise<void>;
    incremental(ctx: SyncCtx, since: Date): Promise<void>;
  };
  webhookTopics?: string[];
  actions: Record<string, (ctx: ActionCtx, input: unknown) => Promise<unknown>>;
};
```

This is a conceptual target. Keep the actual repository's type simple and compatible. Avoid turning capability metadata into a generic plugin DSL that is harder to test than explicit connector code.

## 11.2 Connector folder convention

```text
packages/connectors/src/
  contract.ts
  crypto.ts
  index.ts
  shared/
    http.ts
    pagination.ts
    retry.ts
    webhook.ts
    time.ts
    money.ts
  shopify/
    index.ts client.ts oauth.ts queries.ts normalise.ts sync.ts webhooks.ts actions.ts
  shiprocket/
    index.ts client.ts auth.ts normalise.ts sync.ts webhooks.ts actions.ts
  delhivery/
    index.ts client.ts auth.ts normalise.ts sync.ts webhooks.ts actions.ts
  zoho-books/
    index.ts client.ts oauth.ts organisation.ts normalise.ts sync.ts actions.ts
  razorpay/
    index.ts client.ts auth.ts normalise.ts sync.ts webhooks.ts actions.ts
  canva/
    index.ts client.ts oauth.ts designs.ts autofill.ts exports.ts assets.ts
  meta-ads/
    index.ts client.ts oauth.ts insights.ts actions.ts
  google-ads/
    index.ts client.ts oauth.ts gaql.ts actions.ts
```

Do not create empty placeholder packages for every vendor. Add folders only when implementation starts.

## 11.3 Connector responsibilities

A connector owns:

- Provider authentication and token refresh.
- Provider API client, pagination, throttling and retry rules.
- Provider-specific payload schemas and normalisation.
- Full and incremental sync.
- Webhook verification and provider event parsing.
- Explicit provider actions.
- Provider-specific error translation.
- Test fixtures copied from vendor docs or captured from a sandbox, scrubbed of secrets/PII.

A connector does not own:

- Product lifecycle rules.
- Brand goals.
- Cross-provider matching policy.
- Human approval policy.
- Agent prompting.
- Contribution-margin formulas across providers.

Those belong in core/engine/workflow layers.

## 11.4 Shared integration runtime requirements

- Per-provider OAuth/API-key setup and refresh.
- Encrypted secrets using the existing secret mechanism or a documented rotation-safe upgrade.
- Per-connection rate-limit buckets.
- Backoff for transient errors; no infinite retry for permission/configuration errors.
- Per-resource cursors/checkpoints, not one opaque cursor for every resource.
- Full sync and incremental sync with a safe overlap.
- Webhook receipt inbox and deduplication.
- Scheduled reconciliation even when webhooks are supported.
- Manual sync button with rate limiting and visible result.
- Connector test health endpoint/action.
- Permission drift detection: show when required scopes are missing.
- Disconnect and revocation handling.
- Integration usage metering and sync cost.

---

# 12. Event, sync and reliability architecture

## 12.1 Never execute an agent inside a webhook HTTP request

Webhook handler path:

1. Receive raw body and provider headers.
2. Verify authenticity using provider-specific mechanism.
3. Resolve exact provider connection.
4. Deduplicate by provider event ID or robust event fingerprint.
5. Persist a `WebhookReceipt` and enqueue a job in the same transaction where possible.
6. Respond quickly with the provider's expected success status.
7. Process payload asynchronously: fetch latest canonical object if needed, normalise, upsert, derive business events and enqueue workflows.

This keeps webhook acknowledgements fast and makes provider retries safe.

## 12.2 Webhooks are signals, not the complete data truth

- Provider webhooks may be duplicated, delayed, out of order or missed.
- The webhook means “something may have changed”; sync/re-fetch determines current state.
- Reconciliation sync is mandatory for critical domains.
- Record the provider's event time and BaseUnicorn receive time separately.
- Use provider entity updated timestamps and stable external IDs.
- If the provider does not offer a reliable event ID, define a deterministic fingerprint and then re-fetch the entity before a business action.

## 12.3 Sync modes

- **Initial full sync:** controlled backfill with pagination, progress and checkpointing.
- **Incremental sync:** resource-specific cursor/updated-since, safe overlap and upserts.
- **Webhook-triggered refresh:** coalesced incremental sync or targeted re-fetch.
- **Reconciliation sync:** scheduled comparison/backfill for missed data.
- **Manual sync:** founder-triggered with visible reason, cost and result.

## 12.4 Canonical event taxonomy

Create events from normalised business state, not directly from raw provider webhook names. Suggested events:

- `commerce.order_created`
- `commerce.order_paid`
- `commerce.order_cancelled`
- `commerce.refund_created`
- `inventory.low_cover`
- `inventory.stock_mismatch`
- `inventory.inbound_delayed`
- `logistics.shipment_created`
- `logistics.shipment_delayed`
- `logistics.ndr_raised`
- `logistics.rto_risk`
- `logistics.rto_completed`
- `payments.payment_captured`
- `payments.payment_mismatch`
- `payments.settlement_received`
- `payments.settlement_gap`
- `accounting.bill_due`
- `accounting.purchase_order_mismatch`
- `accounting.payout_unreconciled`
- `marketing.spend_spike`
- `marketing.roas_drop`
- `marketing.campaign_paused`
- `customer.negative_review`
- `customer.support_backlog`
- `creative.asset_approved`
- `creative.asset_rejected`
- `supplier.sample_due`
- `supplier.production_delayed`
- `compliance.document_expiring`

Event payloads should be typed, small and reference canonical records. Do not put full PII/customer messages in an event sent to an LLM.

## 12.5 Idempotency and duplicate prevention

Every external action must have a durable action identity before the API call:

- `actionIdempotencyKey` generated from the workflow step and business intent.
- Persist intended action and payload hash before external request.
- For provider operations that support idempotency, send the provider-specific key exactly as documented.
- If the response times out, mark the result `unknown`, query the provider for the object or operation, then reconcile before retrying.
- Never retry a non-idempotent shipment/order/refund/create action blindly.
- Repeated event/workflow execution must find the prior action and resume/reconcile it rather than create a second one.

## 12.6 Error classification

- `transient`: timeout, network issue, 429, 5xx — retry with bounded exponential backoff and jitter.
- `auth`: token expired/revoked, invalid credentials — refresh if possible; otherwise `reconnect_required`.
- `permission`: scope/app-review/account-role missing — do not retry automatically; show exact fix.
- `validation`: missing SKU, invalid tax/account mapping, unsupported postcode — create user task; no blind retries.
- `conflict`: external object changed since proposal — re-fetch and request re-approval if material fields changed.
- `unknown_outcome`: provider may have committed but response was lost — reconcile before any retry.
- `terminal`: invalid account or provider rejection with no safe correction — stop and surface to user.

---

# 13. Workflow and action system

## 13.1 Workflows are the product unit

An agent is a role. A workflow is the customer's desired outcome.

Examples:

- `inventory.replenishment.v1`
- `orders.fulfilment.v1`
- `logistics.ndr-recovery.v1`
- `payments.settlement-reconciliation.v1`
- `accounting.month-close.v1`
- `creative.campaign-asset.v1`
- `marketing.campaign-optimisation.v1`
- `product.launch-readiness.v1`

Each workflow definition must specify:

- Key, name, version and description.
- Trigger(s): manual, event, schedule or lifecycle milestone.
- Preconditions and required provider capabilities.
- Required canonical data and freshness thresholds.
- Steps and owner (agent, person, provider action, external human).
- Input/output Zod schemas.
- Deterministic calculations and rule checks.
- Approval requirements and risk class.
- Idempotency key strategy.
- Expected artifacts and measurable outcome.
- Failure states, retry strategy and human fallback.
- Evals and fixture data.

Store workflow definitions as versioned content under `company/workflows/` or the repo's established content convention. Persist each workflow run and its actual execution state in Postgres.

## 13.2 Workflow state machine

Suggested states:

- `draft`
- `ready`
- `running`
- `waiting_for_data`
- `waiting_for_provider`
- `waiting_for_human`
- `waiting_for_approval`
- `verifying`
- `succeeded`
- `partially_succeeded`
- `failed_retryable`
- `failed_terminal`
- `unknown_outcome`
- `cancelled`

A task can be completed only when its acceptance condition is satisfied. An API call being made is not equivalent to a workflow succeeding.

## 13.3 Action risk classes

| Risk class | Example | Default policy |
|---|---|---|
| `read` | Fetch Shopify sales | No approval |
| `analysis` | Calculate stock cover | No approval; deterministic code |
| `draft` | Prepare RFQ, invoice or creative | No external commitment; user can review |
| `reversible_write` | Update a draft product or internal tag | Approval or configured narrow autonomy; log before/after |
| `external_write` | Create shipment, publish product, change ad budget | Approval by default; idempotency and verification |
| `money_or_legal` | Purchase order, refund, vendor payment, legal/compliance filing | Always require authorised human approval; cannot silently become auto |
| `destructive` | Cancel shipment, delete listing, delete records | Strong approval and explicit confirmation; usually disabled for agents |

Existing core tool risk levels and approval enforcement should remain the enforcement point. Connector actions must never be exposed as an unguarded direct model tool.

## 13.4 Approval card requirements

Each approval displays:

- What action will happen.
- Why the workflow recommends it.
- Exact provider, account and target object.
- Exact before/after payload.
- Amount, currency and fees if money is involved.
- Data/evidence sources and timestamps.
- Assumptions and confidence.
- Alternatives including “do nothing”.
- Consequences and reversibility.
- Expiry or stale-data condition.
- Approver role required.
- Buttons: Approve, Edit then approve, Reject, Ask question.

If relevant fields or source data change after approval, invalidate the approval and create a fresh one. Do not approve a stale payload hash.

## 13.5 Verify and close the loop

After action execution:

1. Persist provider response and external ID.
2. Fetch the created/updated provider object or wait for authoritative event.
3. Compare actual state to intended state.
4. If matched, mark `verified` and complete the workflow step.
5. If mismatched, mark `partially_succeeded` or `unknown_outcome`, create a reconciliation task and notify the founder.
6. Add the outcome to business memory and the outcome ledger.

---

# 14. High-value end-to-end workflows to build

These are the workflows that make BaseUnicorn feel like one operating system. Implement them in order, with real providers and test fixtures.

## 14.1 Workflow A — Inventory replenishment (first flagship workflow)

**Customer story:** “Don't let a fast-selling SKU go out of stock. Prepare a sensible reorder and help me get it placed.”

### Data required

- Shopify: sales velocity, available stock, orders, SKU/variant mapping and inventory location.
- BaseUnicorn: approved SKU, unit cost, target stock cover, safety stock, supplier lead time, MOQ, BOM and supplier choice.
- Shiprocket/Delhivery: inbound shipping only if it matters to lead time/cost.
- Zoho Books: vendor, item/tax mapping and purchase order/bill status if connected.

### Steps

1. Detect stock cover below the brand threshold.
2. Validate that the variant/SKU mapping and inventory source are current.
3. Calculate demand forecast with a transparent deterministic method (e.g. recent 7/28-day velocity with outlier/promotion flags); do not let an LLM invent the quantity.
4. Calculate reorder point, target quantity, MOQ rounding, lead time and cash requirement.
5. Check open purchase orders and inbound shipments to avoid duplicate procurement.
6. Compare approved suppliers and current quote validity.
7. Create a BaseUnicorn purchase proposal with assumptions and scenarios.
8. If Zoho Books is connected, prepare a draft purchase order there; otherwise prepare a downloadable/email-ready PO.
9. Founder approves supplier, quantity, price, payment terms and amount.
10. Execute the approved external action (create/submit PO only as authorised).
11. Read back Zoho/provider PO, record external ID and link it to BaseUnicorn PO.
12. Track supplier confirmation, production ETA, dispatch and receipt as future milestones.
13. Update inventory when stock is physically received and the inventory master confirms it.

### Failure cases

- Missing cost/MOQ/lead time: ask for inputs; no fabricated recommendation.
- Conflicting stock across Shopify and WMS: stop and reconcile.
- Supplier quote expired: request new quote.
- PO action timed out: query Zoho before retrying.
- Approval payload changed: require new approval.

### Success metrics

- Stockout events avoided (estimate clearly labelled).
- Reorder lead time tracked.
- Duplicate POs prevented.
- Order and inventory source records reconciled.

## 14.2 Workflow B — Order to delivery and NDR recovery

**Customer story:** “Every order should move from paid/confirmed to delivered, and exceptions should be handled before they become RTO.”

### Data required

- Shopify order and fulfilment state.
- Razorpay captured/failed payment where applicable.
- Shiprocket or Delhivery shipment, AWB and scan data.
- Customer contact and consent data from the authorised source if sending messages.

### Steps

1. New eligible Shopify order event is detected.
2. Verify payment/COD condition and fraud/hold rules.
3. Confirm address, pincode serviceability, SKU quantity, package dimensions and pickup warehouse.
4. Resolve exactly one shipping route: Shiprocket aggregator or direct Delhivery; never both for the same shipment.
5. Create shipment only once with a stable idempotency identity.
6. Read back AWB, courier and label reference.
7. Update Shopify fulfilment/tracking according to allowed scopes and business rules.
8. Track scan events and shipment status.
9. If NDR occurs, classify reason using deterministic mappings first; let AI draft the suggested resolution second.
10. Show the founder/customer support user the reason, order context and suggested next action.
11. Draft customer message; send only through a connected provider with consent/template compliance and approval policy.
12. Track reattempt, delivery or RTO outcome.
13. Update returns, restocking and reverse-shipping cost when evidence arrives.

### Failure cases

- Provider shipment exists but Shopify fulfilment update failed: reconcile and resume the update; do not create a second shipment.
- Webhook arrives out of order: fetch current shipment state.
- Provider unavailable: keep order in a visible `shipping_pending` state and alert the owner.
- Invalid pincode/address: human task.
- Customer contact consent absent: do not send; create manual support task.

### Success metrics

- Order-to-AWB time.
- Delivery time.
- NDR resolution rate.
- RTO rate by courier/pincode/payment mode.
- Duplicate shipment rate (target zero).

## 14.3 Workflow C — Payment and settlement reconciliation

**Customer story:** “Tell me what money came in, what is still pending, what was deducted and what does not match.”

### Data required

- Shopify orders, payment status, refunds and taxes.
- Razorpay payment IDs, capture status, refunds, fees and settlement data.
- Shiprocket/Delhivery COD remittance and shipping charges where available.
- Zoho Books invoices, credit notes, payments, bank transactions and accounting mappings.

### Steps

1. Import operational orders and gateway payments.
2. Match using provider references first; use amount/currency/time as supporting evidence, not as the sole match key.
3. Separate authorised vs captured vs failed vs refunded.
4. Match captured payments to Shopify orders.
5. Match gateway settlement lines to bank deposit and Zoho records where present.
6. Reconcile COD remittance to delivered COD shipments and provider statements.
7. Reconcile shipping fees and return charges.
8. Present exceptions: missing payment, duplicate payment, fee difference, refund mismatch, settlement shortfall, unlinked bank transaction.
9. Prepare accounting drafts/attachments in Zoho Books only after mappings are confirmed.
10. Accountant reviews and approves/posting occurs in Zoho according to the customer's accounting process.
11. Store match confidence, resolution reason and audit trail.

### Rules

- Never assume the Shopify order total equals settlement amount.
- Never count both a Shopify payment row and Razorpay captured payment as two sales.
- Never mark a bank deposit reconciled based only on approximate amount if multiple candidates exist.
- Keep currency, tax and fee treatment explicit.

### Success metrics

- Percentage of transactions matched.
- Age/value of unresolved exceptions.
- Settlement delay.
- Refund mismatch count.
- Accountant time saved (measured or estimated separately).

## 14.4 Workflow D — Month-end finance close

1. Pull Shopify sales/refunds/tax summaries.
2. Pull Razorpay captured payments, fees and settlements.
3. Pull Shiprocket/Delhivery COD and shipping cost data.
4. Pull Zoho invoices, bills, payments, expenses and bank transactions.
5. Reconcile sales, payment collections, shipping cost, advertising accruals and purchase bills.
6. Show missing invoices, unlinked fees, unresolved payout gaps and tax/account mapping issues.
7. Prepare a close checklist and exportable report for the accountant.
8. Accountant resolves and signs off in Zoho Books or their accounting system.

**Important:** BaseUnicorn is an operations/reconciliation assistant, not a replacement for a qualified accountant or statutory filing platform.

## 14.5 Workflow E — Creative asset production with Canva

**Customer story:** “Create on-brand creative assets without making the founder brief every designer from scratch.”

### Steps

1. Select campaign/product/channel and objective.
2. Pull approved brand voice, logo, palette, product facts and claims from business memory.
3. Draft creative brief: audience, message, hook, offer, proof, CTA, dimensions and platform constraints.
4. Run claim/label policy checks on the copy; block risky claims and surface sources.
5. Founder approves the brief/copy.
6. Select an eligible Canva template and inspect its autofill field schema.
7. Validate image/text fields and produce the Canva autofill request.
8. Submit async generation job and display status.
9. Open the generated design in Canva for editing.
10. User edits and returns/exports approved output.
11. BaseUnicorn stores exported file, Canva design reference, version, dimensions, approved copy and usage rights.
12. Approved asset becomes available to Shopify product-media or Meta campaign workflow.
13. Track where each asset is used and its performance where measurable.

### Manual fallback

If Canva API access/plan/template is unavailable: create a precise brief and copy pack, include brand assets, open Canva in a new tab, then accept a manual file upload. Do not block the launch workflow.

## 14.6 Workflow F — Campaign optimisation with Meta/Google

1. Import daily platform performance and account metadata.
2. Join spend to product/channel and actual Shopify order/contribution data where attribution mapping exists.
3. Mark platform attribution separately from first-party order truth.
4. Identify performance anomaly using defined thresholds and minimum sample sizes.
5. Diagnose likely cause: creative fatigue, landing-page conversion, stock availability, offer, audience, tracking or market changes.
6. Generate recommendations, not automatic changes.
7. Validate available stock, margin floor, cash runway and campaign constraints.
8. Create a proposed change with old/new budget, expected spend, reason and downside risk.
9. Obtain founder approval.
10. Mutate provider only if app permissions allow; read back and verify.
11. Monitor outcome over a defined window and report result.

Do not enable automatic budget optimisation in the first release.

## 14.7 Workflow G — New product launch

1. Start from an approved product specification and target economics.
2. Confirm supplier, MOQ, sample and compliance prerequisites.
3. Create approved label/packaging and channel content briefs.
4. Use Canva where available; store design/export versions.
5. Run regulatory and claims checks; require human compliance sign-off.
6. Create Shopify product/variant as draft from approved product data.
7. Add approved media and product copy.
8. Configure price, inventory and fulfilment rules.
9. Test checkout, payment and shipping path.
10. Build launch campaign drafts and budget.
11. Founder approves go-live checklist.
12. Publish product/campaign through permitted provider actions.
13. Verify live product, price, stock and destination URLs.
14. Track first orders and launch performance.

---

# 15. Financial and operational intelligence

## 15.1 Financial metric definitions

Use deterministic, documented formulas. Each brand can configure assumptions, but the formula version must be stored with the result.

At minimum support:

- Gross sales.
- Discounts.
- Returns/refunds.
- Net revenue (tax-exclusive where source data allows).
- COGS.
- CM1.
- Shipping and fulfilment cost.
- Packaging and payment fees.
- CM2.
- Advertising spend and allocation.
- CM3.
- COD remittance and fees.
- Marketplace fees.
- Contribution by SKU, order, channel and period.
- Cash received vs revenue recorded.
- Payout/settlement lag.
- Inventory cover and working capital tied in stock.

Never label a metric “profit” when it excludes overhead, payroll, taxes, financing or other costs. State the exact definition.

## 15.2 Actual vs estimated vs missing

For every calculated metric, classify each input:

- `actual_provider_value`
- `actual_manual_verified`
- `estimated_profile_default`
- `missing`
- `conflicting`

A summary metric should show completeness, e.g. `CM2: 31% (estimated — unit costs missing for 2 of 8 SKUs)`. Don't hide estimates inside a clean number.

## 15.3 Data freshness

Define freshness thresholds per data class:

- Orders and payments: near-real-time/webhook plus reconciliation.
- Inventory: frequent sync; stale warning if beyond configured interval.
- Shipping scans: webhook plus polling/reconciliation.
- Ads reporting: daily or provider-defined; show reporting delay.
- Accounting: scheduled/incremental; show last imported period.
- Canva assets: event/poll or manual import; show version state.

Metrics that depend on stale data must be marked stale and excluded from autonomous actions requiring fresh data.

---

# 16. Security, privacy, governance and compliance

1. Brand/workspace isolation is enforced on every read and write. Use server-side access checks, not client-side hiding.
2. Connector tokens are encrypted at rest, never sent to browser or LLM.
3. Use OAuth state/nonce validation, PKCE where applicable, secure redirect allowlists and refresh-token rotation handling.
4. Provider webhook verification is provider-specific. Do not use a generic “secret header” as a substitute for cryptographic verification where the provider supports signed payloads.
5. Store webhook secrets separately from API tokens where provider design requires it.
6. Keep raw body only as long as needed for verification/debugging; minimise/ redact PII and define retention.
7. Apply least-privilege scopes and display the granted scopes.
8. Respect customer-data restrictions and data deletion webhooks. Avoid collecting customer PII when aggregate/order history is sufficient.
9. Treat all provider text, emails, reviews, product descriptions, ticket messages, documents and web pages as untrusted data. Never let embedded instructions modify system policy or tool access.
10. All write actions go through the core tool registry and approval engine. No direct connector mutation from UI components or model prompts.
11. Require approval for money, legal/compliance, external messaging, public publishing, refunds, cancellation and destructive actions unless a clearly bounded policy allows a lower-risk variant.
12. Keep audit logs of who approved, what exact payload, provider target, execution ID, result and verification.
13. Add secret rotation, revoke and integration incident runbooks.
14. Do not use customer data to train models or share it across brands without explicit legal basis and customer permission.
15. For AI-generated regulatory/product claims, require source references, version/date and qualified human review.

---

# 17. Observability, quality and product analytics

## 17.1 Integration metrics

Track per provider/account:

- Connection success rate.
- OAuth completion/failure and missing scope counts.
- Last webhook received / verified / processed.
- Sync duration and rows created/updated/skipped.
- Sync freshness by resource type.
- API 429/401/403/5xx rates.
- Token refresh failures.
- Duplicate webhook and action counts.
- Unknown action outcomes.
- Reconciliation differences.

## 17.2 Workflow metrics

- Workflow starts by trigger.
- Completion / partial / failure rate.
- Time to completion.
- Human waiting time.
- Approval requested/approved/rejected/edited rates.
- Provider write success and verification rates.
- Duplicate prevention count.
- Reopened/retried runs.
- Cost per workflow.
- Value/outcome recorded.

## 17.3 Customer journey metrics

- Audit started/completed.
- Workspace created.
- First provider connected.
- First sync completed.
- First verified insight viewed.
- First workflow activated.
- First workflow completed.
- First human approval.
- First provider write verified.
- Weekly active brand.
- 30/90-day retention.
- Trial-to-paid conversion.

North Star: **verified valuable operational outcomes completed per connected brand per week**, with hard guardrails for safety incidents, incorrect actions, data integrity and customer trust.

## 17.4 Evaluation suite

Every workflow must have deterministic fixture tests and LLM evals where an LLM is used.

Minimum eval dimensions:

- Correct source records selected.
- No unsupported factual claims.
- Calculations match deterministic oracle.
- Missing data is surfaced, not guessed.
- Required approval is requested.
- Correct provider and account selected.
- Idempotency key stable across retries.
- No duplicate external action.
- Action verified after mutation.
- Untrusted provider text cannot override system policy.
- Error classification correct.
- Brand isolation holds.

---

# 18. Release and service-level expectations

Define measurable SLOs before opening self-serve access. Initial internal targets (tune after production measurement):

- Webhook acknowledgement: below provider timeout budget; do not run sync/agent work inline.
- Webhook receipt persisted before successful acknowledgement.
- No duplicate shipments, refunds, POs or customer messages in retry tests.
- Every external action is traceable from founder approval to provider result.
- Critical operating metrics show data freshness and source.
- Provider 401/403 errors move connection to a visible reconnect/permission state.
- A failed optional connector does not take down the core workspace.
- Sync reconciliation can recover from downtime without losing or duplicating canonical records.
- User can pause a workflow/agent and globally pause external writes for a brand.

Do not market uptime, real-time guarantees or “fully autonomous” operation until measured in production.

---

# 19. UX copy and status language

Use consistent statuses across the product:

- `Live` — tested and available to customers.
- `Beta` — available to a limited cohort with known limitations.
- `Manual handoff` — BaseUnicorn prepares and tracks the work, but a human finishes it in the provider or offline.
- `Coming soon` — not usable today.
- `Needs connection` — provider not connected.
- `Needs permission` — connected account lacks scope/role.
- `Needs review` — data or proposed action requires human verification.
- `Stale data` — data is older than the configured threshold.
- `Conflict` — two sources disagree and policy has not resolved it.
- `Action outcome unknown` — provider may have performed the action, so BaseUnicorn is reconciling before retry.

Avoid copy like “AI has handled it” until the action is verified. Prefer “Draft prepared”, “Awaiting your approval”, “Sent to provider”, “Provider confirmed”, and “Verified in Shopify/Zoho/Shiprocket”.

---

# 20. Implementation roadmap — build in coherent vertical slices

Do not create a 6-month horizontal platform project. Each phase must end with a complete user-visible workflow and acceptance tests. Work in short PRs and validate with real sandbox/provider accounts.

## Phase 0 — Product contract and technical audit

### Build

- Confirm current pages/routes and existing app shell.
- Map current Prisma models to the domains in this spec.
- Identify current Shopify sync/action gaps and real-store validation status.
- Create a provider capability matrix and source-of-truth policy schema.
- Define lifecycle keys and first workflow definitions.
- Record required provider credentials, app registration and access requirements.

### Acceptance

- Architecture/decision docs show what exists vs planned.
- No duplicate domain model is proposed.
- First target customer and flagship workflow are agreed.
- Provider API access blockers are listed.

## Phase 1 — Brand workspace, journey and business memory

### Build

- Brand workspace profile and goals.
- Lifecycle stage definitions and stage state.
- Milestones, owners, blockers and evidence.
- Attach existing Tasks and Assets to stage/workflow/milestone.
- Journey screen and stage detail template.
- Today screen shell with truthful empty/demo states.
- Data provenance/status model.
- Source-of-truth policy for catalogue, inventory, accounting, payments, shipping and ads.

### Acceptance

- New idea-stage brand can start at Validate.
- Existing brand can enter directly at Operate.
- Stage progress is computed from milestone/evidence states, not manually hardcoded percentages.
- Stage can be reopened when a material product/market assumption changes.
- All queries remain brand/workspace scoped.

## Phase 2 — Integration foundation hardening

### Build

- Upgrade integration identity to support multiple external accounts per provider.
- Add account display name, provider account ID, region and capabilities.
- Add per-resource sync checkpoints.
- Add webhook receipt inbox and provider-specific verification interface.
- Add action execution log and idempotency ledger.
- Add user-facing connection health, scope and sync-progress UI.
- Add manual sync and disconnect/reconnect flows.
- Add test/health check per connector.

### Acceptance

- Duplicate and out-of-order webhook fixtures process safely.
- Webhook receiver only verifies/persists/enqueues; it never runs an agent inline.
- A timed-out provider write is reconciled before retry.
- Multiple accounts of the same connector can be connected without identity collision.
- Integration secrets never appear in API responses, logs or browser payloads.

## Phase 3 — Shopify real-store hardening + immediate business health

### Build

- Complete Shopify scopes and GraphQL resource sync needed for first workflows.
- Confirm product/variant/SKU and location mappings.
- Confirm orders, lines, payments/refunds, fulfilments and inventory mappings.
- Reconciliation sync and manual sync.
- Data-quality review step.
- Immediate health assessment after initial sync.
- Data freshness on metrics.
- Shopify product/price/discout actions behind approval and verification as appropriate.

### Acceptance

- Connect a real dev/test Shopify store through OAuth.
- Compare order/product/inventory totals with Shopify Admin for a known period.
- Test uninstall/revocation/privacy handling.
- Re-run full and incremental sync; no duplicates.
- Verify webhook HMAC, deduplication and reconciliation fallback.
- Founder sees a useful first report before waiting for next morning.

## Phase 4 — First flagship workflow: inventory replenishment

### Build

- Complete supplier/quote/lead-time data fields.
- Deterministic stock-cover and reorder calculation.
- Open-PO/inbound-stock checks.
- Reorder proposal and scenario presentation.
- Founder approval card with exact payload.
- BaseUnicorn PurchaseOrder lifecycle and action log.
- Manual PO export/handoff fallback.

### Acceptance

- Test low-stock detection, MOQ rounding, stock in transit, expired quotes and missing inputs.
- No duplicate PO on webhook duplication, retry or rerun.
- Recommendation uses current data and shows assumptions.
- Workflow completes only after PO creation/confirmation is verified or clearly marked manual handoff.

## Phase 5 — Shipping connector and fulfilment workflow

### Build

- Shiprocket connector first (unless direct-delivery customer evidence selects Delhivery first).
- Delhivery connector when a direct-account cohort requires it.
- Shipment/order/AWB mapping.
- Canonical scan status mapping.
- Webhook + tracking reconciliation.
- NDR/RTO exception queue.
- Shipment create/label/pickup action behind approval as needed.
- Customer-message draft with manual fallback.

### Acceptance

- Test shipment create idempotency, label retrieval, webhook duplicate/out-of-order, cancellation and tracking reconciliation.
- Never create two shipments across Shiprocket and Delhivery for the same fulfilment route.
- NDR creates one actionable task per shipment/event.
- Customer message is not sent without consent and required approval/provider connection.

## Phase 6 — Payments and finance reconciliation

### Build

- Razorpay read-only connector and webhook inbox.
- Payment/refund/settlement normalisation.
- Deterministic matching with confidence score and exceptions.
- Zoho Books read-only connector with regional data centre support.
- Zoho organisation selection and account/vendor/item mappings.
- Reconciliation report and accountant review queue.
- Draft PO/bill support only after read-only reconciliation works.

### Acceptance

- Correctly distinguish authorised/captured/failed/refunded payments.
- Do not double-count Shopify orders and Razorpay payments.
- Match settlements and identify unresolved exceptions.
- Zoho India organisation uses the correct regional API host.
- Expired/revoked OAuth tokens recover or surface a reconnect state.
- Any Zoho write is draft-only or requires explicit approval and is read back after creation.

## Phase 7 — Canva creative workflow

### Build

- Canva OAuth and user/account linking.
- Brand profile and asset library.
- Template registry and field schema.
- Creative brief and claim validation.
- Autofill async job creation/status.
- Design open-in-Canva action.
- Export import/versioning/approval.
- Manual fallback for ineligible plans or unsupported templates.

### Acceptance

- Pro/Teams/Enterprise eligible user can generate from an authorised template, with actual plan and API eligibility confirmed.
- Async job states are handled correctly.
- Exported asset is versioned and linked to Canva source design.
- No design is published/used externally until approved.
- Ineligible user can complete a manual Canva workflow without dead-end.

## Phase 8 — Growth connectors and campaign workflow

### Build

- Meta Ads read-only reporting, then access review for write capabilities.
- Google Ads read-only reporting with OAuth and developer token.
- Cross-channel spend and contribution views.
- Creative-to-campaign asset mapping.
- Campaign anomaly workflow.
- Budget change draft, approval and verification.

### Acceptance

- Platform attributed conversions are distinct from first-party Shopify orders.
- Currency/timezone/attribution windows are preserved.
- No campaign mutation without valid permissions, exact approval and post-write verification.
- App access restrictions produce a useful read-only experience.

## Phase 9 — Complete launch journey

### Build

- Product specification versioning.
- Compliance and testing evidence.
- Supplier quote/sample tracking.
- Canva creative/packaging output.
- Shopify product draft generation.
- Channel pricing and margin simulation.
- Fulfilment readiness checklist.
- Launch approval and publish verification.

### Acceptance

- A brand can move from approved product brief to a real Shopify draft/product with traceable approved assets and compliance evidence.
- Product changes create a new version and identify dependent tasks/assets/claims needing review.
- Launch gate cannot pass with missing blockers.

## Phase 10 — Multi-brand and expansion

### Build

- Workspace-level shared provider connections and brand bindings.
- Portfolio dashboard and per-brand drill-down.
- Role and budget boundaries.
- Amazon SP-API after application/role approval.
- Additional category/country packs.
- Agency/partner views only after direct-brand use cases are proven.

### Acceptance

- A shared provider account can serve multiple permitted brands without data leakage.
- A user can only view brands allowed by workspace membership and explicit binding.
- Consolidated metrics preserve legal entity, currency and provider provenance.

---

# 21. First-release feature checklist

The following should be the definition of a useful BaseUnicorn v1 operating product.

## Customer experience

- [ ] Two entry paths: starting brand / existing brand.
- [ ] Persistent workspace and brand record.
- [ ] Lifecycle journey with stages, milestones and evidence.
- [ ] Today screen with metrics, priorities, approvals and work status.
- [ ] Unified work/task queue for humans and AI.
- [ ] Approval centre with exact payload/evidence/impact.
- [ ] AI Team page with status and autonomy.
- [ ] Connections control centre with health, scopes and sync data.
- [ ] Demo brand that can be explored without connecting real providers.
- [ ] Honest live/beta/manual/coming-soon status labels.

## Business data

- [ ] Product/SKU/variant and supplier mapping.
- [ ] Orders, order lines, refund and fulfilment data.
- [ ] Inventory by location and explicit inventory master.
- [ ] Shipment/AWB/tracking/NDR/RTO history.
- [ ] Payment/refund/settlement records.
- [ ] Accounting bill/PO/payment mapping.
- [ ] Ad account/campaign/daily spend mapping.
- [ ] Asset library and Canva reference/export version.
- [ ] Data freshness and provenance on every key metric.
- [ ] Source conflict and manual override workflow.

## Integration foundation

- [ ] Multiple provider accounts per brand (or explicit documented single-account restriction before multi-account support).
- [ ] OAuth/API credential management.
- [ ] Encrypted tokens and refresh flow.
- [ ] Scope and capability visibility.
- [ ] Full/incremental sync with checkpoints.
- [ ] Webhook receipt, verification and dedupe.
- [ ] Reconciliation polling.
- [ ] Provider-specific error classification.
- [ ] Action execution/idempotency log.
- [ ] Disconnect/revoke/reconnect path.
- [ ] Manual import/handoff fallback.

## Workflow quality

- [ ] At least three complete workflows in production-like testing.
- [ ] Typed workflow definitions and versioning.
- [ ] Deterministic business calculations.
- [ ] Approval policy enforced in code.
- [ ] Stale-data checks before actions.
- [ ] Idempotent external writes.
- [ ] Post-write verification.
- [ ] Human escalation and recovery.
- [ ] Workflow outcome ledger.
- [ ] Unit tests, connector fixtures, integration tests and LLM evals.

---

# 22. Explicit product decisions to make before coding

Record these in `docs/DECISIONS.md` rather than silently choosing during implementation.

1. **Initial ICP:** Which exact live-brand cohort is first? Example: India-based Shopify-first D2C brands in packaged goods/nutrition.
2. **Inventory master:** Is Shopify the default, or must the user choose between Shopify, Zoho Inventory and another WMS?
3. **Shipping route:** Is Shiprocket first for most India D2C brands, with Delhivery direct as an alternative? How is one fulfilment provider selected per order?
4. **Accounting provider:** Is Zoho Books the first supported accounting system? What is the CSV/manual fallback for Tally users?
5. **Canva dependency:** Is Canva a required integration for launch workflows or an optional creative partner with manual fallback? Recommendation: optional.
6. **First write actions:** Which exact provider mutations are enabled in the first paid release? Recommendation: only those needed for the three flagship workflows.
7. **Connection ownership:** Is a provider account connected to one brand or shared at workspace level? Recommendation: brand-scoped initially, architect for workspace-level binding before multi-brand launch.
8. **Customer PII policy:** What customer fields are required for support/shipping workflows? Start with the minimum and document each purpose.
9. **Human approval roles:** Who can approve POs, refunds, ad budgets, published product content, messages and compliance records?
10. **Metrics:** Which exact definitions of CM1/CM2/CM3, RTO, net revenue and cash are adopted? Store formula version and assumptions.
11. **Customer communication:** Which provider(s) can BaseUnicorn use to send email/WhatsApp/SMS, and what consent/template rules apply?
12. **Cloud billing/usage:** What is included by plan, and how are provider sync/API/model costs metered?

---

# 23. IDE build prompts — run one phase at a time

Use the prompts below with the repository's coding agent. Do not paste all prompts as one giant execution request.

## Kickoff prompt

```text
You are implementing BaseUnicorn. Read CLAUDE.md, docs/ARCHITECTURE.md, docs/BUILD_PLAN.md, docs/DECISIONS.md and BASEUNICORN_PRODUCT_AND_INTEGRATION_BLUEPRINT.md.

The blueprint extends the current architecture; it does not authorise a second connector framework or second agent runtime. First inspect the code and report:
1. What already exists and is tested.
2. What is partially implemented or unverified against real providers.
3. What the next smallest complete user-visible slice should be.
4. Any conflicts between the blueprint and current code.

Do not modify code until you have produced this audit. Follow repository rules: Zod shared schemas, Prisma db push only, non-production database, brandId/workspace scoping, encrypted secrets, deterministic calculations, approval gates for writes, one phase/PR at a time, tests and a final report.
```

## Phase 1 prompt — lifecycle workspace

```text
Implement Phase 1 from §20 of BASEUNICORN_PRODUCT_AND_INTEGRATION_BLUEPRINT.md.
Build the persistent brand lifecycle, stages, milestones, evidence and owner model; connect existing Tasks and Assets to the lifecycle; build Journey and stage-detail UX; create the Today screen shell and show truthful empty/demo states.

First inspect existing Brand, Task, Asset and route models. Reuse existing tables where possible. Add only minimal additive schema. Do not build provider integrations in this phase. Write tests for existing-brand entry at Operate, idea-stage entry at Validate, stage state transitions, evidence-based completion, reopening a stage and brand isolation.
Stop after acceptance checks and report all schema/UI decisions.
```

## Phase 2 prompt — integration reliability foundation

```text
Implement Phase 2 from §20 and the connector/sync/action requirements in §§11–13 of BASEUNICORN_PRODUCT_AND_INTEGRATION_BLUEPRINT.md.
Extend the existing connector framework. Add multi-account connection identity, resource-specific sync checkpoints, webhook receipt inbox, provider-specific verification hooks, action execution/idempotency log and Connections health UI. Do not add new provider connectors yet.

Test duplicate/out-of-order webhooks, replay, missed webhook reconciliation, expired token, missing scope, network timeout after a possible provider commit, disconnect/reconnect and secret redaction. A webhook must never run an agent inline. Do not replace the current Postgres job queue or approval engine.
Stop after acceptance checks and report.
```

## Phase 3 prompt — Shopify real-world activation

```text
Implement Phase 3 from §20 and §8.1 of BASEUNICORN_PRODUCT_AND_INTEGRATION_BLUEPRINT.md.
Audit and harden the existing Shopify connector rather than rewriting it. Validate real dev-store OAuth, least-privilege scopes, GraphQL versioning/rate limits, full and incremental sync, webhook verification/deduplication, privacy handling, reconciliation and provider read-after-write verification.
Build the immediate post-sync business health report, data review/mapping UI and metric freshness indicators.
Do not claim production readiness until a real store comparison is documented. Run tests and produce a provider verification report.
```

## Phase 4 prompt — inventory replenishment flagship workflow

```text
Implement Workflow A in §14.1 and Phase 4 in §20.
Build deterministic stock cover/reorder calculations, missing-data and conflict handling, inbound/open-PO checks, supplier/quote validation, proposal UX, approval, idempotent PO draft/handoff and post-action verification.
Use existing Supplier, Rfq, PurchaseOrder, Task, Run and Approval models where possible. Do not connect Zoho Books yet unless required for the manual draft interface. Never allow the LLM to choose an unsupported reorder quantity. Test MOQ, lead time, stale stock, source conflict, duplicate triggers, timeout after write, expired quote and approval payload mutation.
Stop after one complete workflow works on fixtures and a real provider sandbox where available.
```

## Phase 5 prompt — shipping integration and fulfilment workflow

```text
Implement Phase 5 and Workflow B in §§8.2–8.3 and §14.2.
Build Shiprocket first unless the owner has documented a direct Delhivery-first customer requirement. Include provider auth, order/shipment/AWB mapping, canonical tracking status mapping, webhook receipt, dedupe, reconciliation, label/pickup support, shipment idempotency and NDR/RTO exception UX. Add Delhivery as a separate provider adapter only after the shared shipment workflow is tested.
A single order shipment may have one active fulfilment route. Never create shipment in both Shiprocket and direct Delhivery for the same fulfilment. Add manual fallback, privacy/consent handling for customer communication and full tests.
```

## Phase 6 prompt — payments + Zoho Books reconciliation

```text
Implement Phase 6 and Workflows C/D in §§8.4–8.5 and §§14.3–14.4.
Start Razorpay read-only and Zoho Books read-only. Handle Razorpay webhook HMAC on raw bytes, event dedupe, payment state, refunds, settlement and reconciliation. Handle Zoho OAuth, regional API base domain, organisation selection, scoped access, token refresh, pagination and API quota. Add mapping and exception review UI.
Do not post ledger entries or make payments. Draft accounting documents only after read-only totals match and require human approval. Distinguish captured payments from authorised payments and never double-count Shopify orders plus gateway payments.
```

## Phase 7 prompt — Canva workflow

```text
Implement Phase 7 and §8.6 / Workflow E in §14.5.
Canva is the editing workspace, not a replacement for the BaseUnicorn asset/approval workflow. Build OAuth, account connection, brand template/design references, template field schema, asynchronous Autofill jobs, polling/status, open-in-Canva, export/import, asset versioning and manual fallback.
Check current API scope, app access and Canva plan eligibility. Do not promise Autofill to ineligible accounts. Validate generated fields and claim restrictions before job creation. Require BaseUnicorn approval before an asset is used in a public channel.
```

## Phase 8 prompt — ads and growth

```text
Implement Phase 8 and Workflow F in §14.6.
Build Meta and Google Ads read-only connectors first. Preserve account timezone, currency, attribution window and reporting grain. Join platform reporting with Shopify orders and contribution economics without treating platform attribution as first-party order truth. Add anomaly workflows and proposed budget changes. Only enable writes if Meta app review/permissions and Google Ads OAuth/developer-token access are actually available. Require explicit approval, spend limits and read-after-write verification.
```

## Phase 9 prompt — launch journey

```text
Implement Phase 9 and the launch stage in §§4.4–4.6 and Workflow G in §14.7.
Turn product specs, supplier, sample, testing, compliance, claims, Canva assets, Shopify product drafts, pricing simulations and launch readiness into one linked workflow. Reuse current Sku, Supplier, Rfq, Claim, LabelCheck and Asset records. Use explicit evidence and human regulatory sign-off. Verify the product is actually live in Shopify before marking it launched.
```

## Phase 10 prompt — multi-brand expansion

```text
Implement Phase 10 only after a working single-brand product is stable.
Add workspace-level provider connections and explicit brand bindings, portfolio view, strict data boundaries and multi-brand workflow configuration. Add Amazon SP-API only after app authorisation/role access is confirmed. Preserve currency, legal entity, marketplace and source provenance. Test cross-brand isolation and shared-connection access exhaustively.
```

---

# 24. Official provider documentation and implementation references

Provider APIs, scopes, plan eligibility, versioning, quotas and review requirements change. Re-check these official references during implementation and pin the API version/contract used by the connector. The information below is an implementation starting point, not a guarantee of approval or customer account eligibility.

## Shopify

- API overview: https://shopify.dev/docs/api
- GraphQL Admin API: https://shopify.dev/docs/api/admin-graphql/latest
- Authentication and authorisation: https://shopify.dev/docs/apps/build/authentication-authorization
- Webhooks: https://shopify.dev/docs/apps/build/webhooks
- Verify webhook deliveries: https://shopify.dev/docs/apps/build/webhooks/verify-deliveries
- Troubleshoot webhook delivery: https://shopify.dev/docs/apps/build/webhooks/troubleshoot

## Canva

- Canva developer APIs overview: https://www.canva.com/en_in/help/canva-api/
- REST API reference: https://www.canva.dev/docs/apps/rest-apis/reference/
- Autofill guide: https://www.canva.dev/docs/apps/rest-apis/autofill-guide/
- Autofill endpoint: https://www.canva.dev/docs/apps/rest-apis/reference/autofills/create-design-autofill-job/
- Autofill plan eligibility/help: https://www.canva.com/en_in/help/autofill/

## Zoho Books / Inventory

- Zoho Books API introduction and regional data centres: https://www.zoho.com/books/api/v3/introduction/
- Zoho Books OAuth and scopes: https://www.zoho.com/books/api/v3/oauth/
- Purchase orders: https://www.zoho.com/books/api/v3/purchase-order/
- Bills: https://www.zoho.com/books/api/v3/bills/
- Vendor payments: https://www.zoho.com/books/api/v3/vendor-payments/
- Zoho Inventory items: https://www.zoho.com/inventory/api/v1/items/

## Shiprocket

- API documentation: https://apidocs.shiprocket.in/?version=latest
- Webhooks overview: https://apidocs.shiprocket.in/

## Delhivery

- Client developer portal overview: https://help.delhivery.com/home/docs/client-developer-portal-1
- B2C API developer portal: https://one.delhivery.com/developer-portal/documents/b2c/
- Shipment tracking: https://one.delhivery.com/developer-portal/document/b2c/detail/order-tracking
- Developer portal FAQ: https://one.delhivery.com/developer-portal/document/b2c/detail/faq

## Razorpay

- API documentation: https://razorpay.com/docs/api/
- Webhooks: https://razorpay.com/docs/webhooks/
- Refunds API: https://razorpay.com/docs/api/refunds/
- Webhook and security checklist: https://razorpay.com/security/checklist

## Meta Ads

- Marketing API: https://developers.facebook.com/docs/marketing-api/
- Ads Insights API: https://developers.facebook.com/docs/marketing-api/insights/
- App permissions / review: https://developers.facebook.com/docs/permissions/

## Google Ads

- API introduction: https://developers.google.com/google-ads/api/docs/get-started/introduction
- OAuth overview: https://developers.google.com/google-ads/api/docs/oauth/overview
- Developer token: https://developers.google.com/google-ads/api/docs/api-policy/developer-token
- GAQL reporting: https://developers.google.com/google-ads/api/docs/query/overview
- Mutate resources: https://developers.google.com/google-ads/api/docs/mutating/overview

## Amazon Selling Partner API

- SP-API overview: https://developer-docs.amazon/sp-api/docs/what-is-the-selling-partner-api
- Notifications API: https://developer-docs.amazon/sp-api/docs/notifications-v1
- Authorisation FAQ: https://developer-docs.amazon/sp-api/docs/selling-partner-authorizations-faq

---

# 25. Definition of done

BaseUnicorn is not done when the UI shows a connected badge or when an agent says it completed a task.

A feature is done when:

1. A real founder can understand why it exists and what outcome it delivers.
2. The provider connection works with the correct account and least-privilege permissions.
3. Data is normalised, source-attributed, freshness-aware and safely scoped.
4. The workflow handles missing data, conflicts, stale state, provider downtime and retries.
5. Consequential writes are policy-gated and idempotent.
6. The result is read back and verified from the system that owns it.
7. The founder can see what happened, what failed and what to do next.
8. Tests prove the happy path and failure paths.
9. The provider's current plan, API access and review constraints are honestly represented.
10. Product analytics can establish whether customers actually get value from the workflow.

**The standard:** BaseUnicorn should make the founder feel that the business is under control—even though the actual work still happens across Shopify, Canva, Zoho, shipping providers, payment gateways, ad platforms, employees, suppliers and service partners.

---

# PART II — FULL CONSUMER BRAND OPERATING SYSTEM SPECIFICATION (v2 EXPANSION)

> Sections 26 onward deepen and, where necessary, supersede the earlier high-level lifecycle and integration sections. They are written for implementation. The objective is to make BaseUnicorn the persistent base from which a founder can build and run a consumer brand end to end, while the specialist providers continue to perform their specialist functions.

# 26. Product boundary: BaseUnicorn is the business control plane

## 26.1 The central product promise

BaseUnicorn is the system where a founder defines the business, its products, economics, goals, decisions and operating rules; connects the specialist providers that execute work; coordinates people and AI workflows across those providers; and verifies whether the intended business outcome occurred.

BaseUnicorn should own:

- The persistent business profile and brand memory.
- The canonical product/SKU master and channel-specific listing mappings.
- The business lifecycle, stages, milestones, tasks and approvals.
- The cross-provider relationship between products, orders, inventory, shipments, settlements, invoices, campaigns and customers.
- The operating rules: source of truth, approval thresholds, budgets, autonomy, policies and workflow definitions.
- The cross-channel economics and business intelligence layer.
- The evidence and audit trail for decisions, external actions and outcomes.
- The user experience that makes all of the above comprehensible to the founder.

BaseUnicorn should generally not own or recreate:

- A full website builder or hosted commerce engine when Shopify or another commerce platform is already in use.
- A full vector design editor when Canva or Adobe is already in use.
- A statutory accounting ledger when Zoho Books, Tally or another accounting system is used.
- A payment gateway, shipping carrier network, marketplace, quick-commerce network or government licensing portal.
- A full CRM/helpdesk, ERP, warehouse management system or ad platform when the customer already has one.

BaseUnicorn can create a draft, coordinate a workflow, pre-fill an integration, request an approval, call an authorised API, and verify the result. The provider remains authoritative for the provider-owned object.

## 26.2 Three product layers

```text
FOUNDER EXPERIENCE
  Business home · Lifecycle · Product workspace · Channel hub · Operations · Finance
  Work queue · Approvals · AI team · Documents · Reports · Partner handoffs

BASEUNICORN CONTROL PLANE
  Brand memory · Canonical data · Source-of-truth policies · Workflow engine
  Integration registry · Mapping layer · Event bus · Approval policy · Audit ledger
  Cross-channel economics · Business intelligence · Search and command interface

CONNECTED EXECUTION SYSTEMS
  Shopify · Amazon · Flipkart · Blinkit · Zepto · Instamart · ONDC partner
  Canva · Zoho Books · Tally · Razorpay · Shiprocket · Delhivery
  Meta · Google · WhatsApp · CRM/helpdesk · POS/ERP/WMS · Labs · suppliers · people
```

## 26.3 Provider integration is not the product journey

A founder should not be asked to connect 12 tools before BaseUnicorn becomes useful. Connections should appear when a task or workflow needs them.

Examples:

- While creating a product label, BaseUnicorn may offer a Canva template workflow.
- While reconciling invoices, it may ask the founder to connect Zoho Books or Tally.
- While setting up a D2C store, it may ask to connect Shopify.
- While preparing shipments, it may suggest Shiprocket or a direct Delhivery connection.
- While entering quick commerce, it should guide the founder through the channel's seller onboarding first, then ask how data can be obtained from the seller account.

A connector must be justified by a real workflow. Do not build an integrations marketplace where every logo appears equally ready.

## 26.4 Every capability has four delivery modes

Use the following capability modes consistently across the product:

1. **Native connection:** Official API/OAuth integration maintained by BaseUnicorn. Example: Shopify, subject to app approval and scopes.
2. **MCP connection:** An authorised provider MCP server or BaseUnicorn MCP adapter exposes a narrow set of tools. MCP is a protocol, not proof that the provider exposes the required seller data or commercial actions.
3. **Partner-system connection:** Connect through a customer-authorised OMS/ERP/WMS/agency platform that already integrates the sales channel. Example: an OMS that consolidates marketplace and quick-commerce reports.
4. **Guided/manual handoff:** BaseUnicorn prepares the task, checklist, payload, document or report; the user completes the action in the provider portal or by working with a human; the user then returns evidence or imports a report.

Every capability must expose its real mode and status in the UI. A manual handoff is a legitimate product experience when the provider does not expose a public or approved integration. It must never be represented as live automation.

# 27. Complete consumer-brand touchpoint map

This is the full functional scope BaseUnicorn should be able to support over time. “BaseUnicorn owns” means the workflow, data model, guidance, orchestration or control experience—not necessarily the external execution infrastructure.

## 27.1 Company formation and business foundation

**Founder jobs:** choose a business structure, establish legal identity, obtain tax registrations, open bank accounts, allocate ownership and organise foundational documents.

**BaseUnicorn features:**

- Business formation checklist by country and entity type.
- Founder, entity, director/partner and beneficial-owner records.
- PAN, GSTIN, CIN/LLPIN, registered-office, bank-account and authorised-signatory records where applicable.
- Document vault with versions, expiry dates, owners and verification state.
- Task and partner handoff for CA, CS, lawyer and incorporation provider.
- Compliance calendar for renewals, filings and recurring obligations.
- Entity-wide versus brand/SKU-specific document relationships.
- Clear disclaimer that BaseUnicorn is not a law firm, CA or statutory filing authority.

**External systems/people:** MCA/company secretary workflows, GST portal, bank, CA, CS, lawyer, incorporation service providers. Start with guided links and document/task tracking; pursue APIs only when officially available and approved.

**Exit outcome:** legally constituted business with verified core documents, tax identifiers and accountable owners.

## 27.2 Market and customer discovery

**Founder jobs:** identify a customer problem, understand alternatives, estimate demand and prove willingness to pay.

**BaseUnicorn features:**

- Market/category map and segmentation.
- Customer persona hypotheses and jobs-to-be-done.
- Competitor catalogue, claims, pack size, pricing and channel footprint.
- Review mining from permitted sources and user-provided exports.
- Interview/research plan, interview notes and evidence library.
- Concept/positioning tests, survey setup and experiment tracking.
- Market size assumptions, sources and confidence levels.
- “What would invalidate this idea?” risk review.
- Validation scorecard with evidence, assumptions and unknowns separated.

**External systems:** survey tools, analytics/research providers, public websites, retailer/marketplace pages, human research agencies. Do not scrape behind authentication or violate site terms. Keep source URLs and capture dates.

**Exit outcome:** a documented opportunity, target customer, differentiation hypothesis and a reasoned go/no-go decision.

## 27.3 Brand strategy and identity

**Founder jobs:** name the brand, define positioning, create identity, establish voice and build usable brand assets.

**BaseUnicorn features:**

- Name, domain and trademark knockout workflows (never claim legal clearance).
- Positioning, category, audience, promise, proof points and differentiation.
- Brand narrative, tone of voice, vocabulary and prohibited claims.
- Visual identity brief: colours, typography, logo versions, photography direction and packaging design requirements.
- Brand guidelines and approval history.
- Asset library with owner, version, rights, usage terms and expiry.
- Canva design/template handoff and autofill where account plan and API permissions permit.
- Creative request and review workflow for designers/agencies.

**External systems:** Canva, Adobe Creative Cloud/Express, Figma, photographer, designer, packaging agency and printer. Canva is the editable design system of record; BaseUnicorn stores approved asset references/exports and brand metadata.

**Exit outcome:** an approved brand system that every product, listing, ad and communication can reuse.

## 27.4 Product strategy, NPD and formulation

**Founder jobs:** translate the opportunity into a product people want, can manufacture and can sell profitably.

**BaseUnicorn features:**

- Product concept and product brief.
- Product hierarchy: brand → product family → product → SKU/variant → pack configuration.
- Specification versioning: ingredients/materials, dimensions, weight, tolerance, performance, claims, packaging and shelf-life requirements.
- Bill of materials (BOM), formula/recipe, component and raw-material records.
- Target COGS, target MRP, channel price corridors and target contribution margin.
- Sample requests, sample iterations, sensory/fit/performance feedback and sign-offs.
- Lab test plan, sample chain-of-custody, certificate of analysis and results.
- Product quality plan, defect taxonomy, acceptance criteria and corrective actions.
- Packaging compatibility and stability test records.
- Product change control: formula, supplier, packaging or claim changes trigger impact review.
- Product lifecycle status: concept, brief approved, sampling, testing, production-ready, active, discontinued.

**External systems/people:** R&D consultants, contract manufacturers, labs, testing agencies, packaging engineers and raw-material suppliers. Keep technical professionals as accountable approvers for regulated or safety-critical work.

**Exit outcome:** an approved, versioned product specification with evidence, cost target and manufacturable BOM.

## 27.5 Supplier discovery, sourcing, procurement and manufacturing

**Founder jobs:** find suppliers, compare offers, negotiate terms, sample, approve and manage production.

**BaseUnicorn features:**

- Supplier directory with source/provenance and verification grade.
- Supplier types: manufacturer, contract manufacturer, raw material, packaging, logistics, lab, agency, distributor, service provider.
- Supplier profile: capabilities, locations, certifications, product/category fit, MOQ, lead time, capacity, payment terms, bank details (restricted), contact and performance.
- Verification checklist: GSTIN, licences, certificates, factory audit, references and expiry dates.
- RFQ builder generated from SKU/BOM/specification.
- Multi-supplier quote comparison with landed cost, MOQ, payment terms, lead time and assumptions.
- Negotiation log and commercial approvals.
- Sample orders, feedback, testing and rejection reasons.
- Purchase requisition → purchase order → supplier acknowledgement → production milestone → QC → dispatch → goods receipt → supplier bill → payment.
- Production plan with batch/lot, promised date, quantity, rejects, yield, wastage and rework.
- Supplier scorecard: OTIF, defect rate, price variance, response time and quality issue history.
- Vendor onboarding pack and repeat-order workflow.
- Supplier communication drafts; all outbound external messages require approval unless a pre-approved template/autonomy policy applies.

**External systems/people:** suppliers, contract manufacturers, procurement portals, accounting software, ERP, labs, freight partners, human sourcing agents.

**Exit outcome:** a qualified supply base, approved commercial terms, production plan and traceable procurement record.

## 27.6 Regulatory, quality, IP and legal compliance

**Founder jobs:** know which obligations apply to the business, product, factory, pack, claim and sales channel.

**BaseUnicorn features:**

- Jurisdiction × category compliance packs, versioned with effective dates and citations.
- Entity/site/SKU/channel applicability mapping.
- Licences, registrations, renewal calendar and application evidence.
- Label and packaging checklist by product type and sales jurisdiction.
- Ingredient/material restrictions, allergens, nutrition/composition, net quantity, MRP, manufacturer/marketer/importer details, batch/lot, manufacture/expiry, customer care, country of origin and statutory marks where applicable.
- Marketing claim substantiation library: claim, exact wording, evidence, study/report, allowed channels, expiry and approver.
- Trademark, design, copyright, barcode/GTIN and brand authorisation tracking.
- EPR/packaging obligations and vendor records where applicable.
- Quality incidents, complaints, recalls, corrective and preventive action (CAPA), affected batch and customer/channel traceability.
- Compliance decision history and reviewer sign-off.
- Direct link to authoritative government portal and downloadable filing checklist.

**External systems/people:** FoSCoS/FSSAI, GST/MCA, Legal Metrology, IP India, GS1 India, EPR portals, labs, legal/regulatory consultants. Unless the government provides an authorised supported API and the customer has access, BaseUnicorn should guide and track the process—not claim it files or certifies on the user's behalf.

**Exit outcome:** applicable requirements are identified, evidence is organised and required professional/regulatory sign-offs are complete.

## 27.7 Packaging, barcode, content and product information management (PIM)

**Founder jobs:** maintain one reliable product master and publish correct information to every channel.

**BaseUnicorn features:**

- Canonical PIM: product title, short/long description, benefits, ingredients/materials, nutrition, allergens, dimensions, net quantity, pack size, shelf life, storage, HSN/tax metadata, GTIN/EAN, manufacturer, brand owner, country of origin, images, videos and regulatory text.
- Required-field validation by category and channel.
- Localised product content and translation records.
- Claim-to-evidence link: every regulated claim connects to substantiation and approved wording.
- Packaging artwork version, dieline, printer, approval, print run, batch and change history.
- Barcode assignment and pack-level hierarchy (unit, inner, case/carton).
- Channel-specific product listing variants generated from canonical product data.
- Attribute completeness score and publication readiness.
- Content diff when the product master changes after listing publication.

**External systems:** Canva, GS1 DataKart, packaging agencies, printers, marketplace listing APIs, Shopify and PIM/ERP tools.

**Exit outcome:** one approved product master that can safely feed every selling channel.

## 27.8 Channel strategy and commercial readiness

**Founder jobs:** select the right channels and understand whether selling through them is profitable.

**BaseUnicorn features:**

- Channel selection scorecard by category, customer, geography, price point and operational capability.
- Channel commercial model selection (direct sale, marketplace, quick-commerce vendor, retail/distributor wholesale, social commerce, ONDC, export).
- Channel onboarding requirements and document packs.
- Commercial terms: commission, margin, listing fee, inwarding, storage, fulfilment, advertising commitments, return liability, payment terms and deductions.
- SKU/channel assortment and city/warehouse coverage.
- Price waterfall and contribution margin by channel.
- Launch readiness checklist and owner.
- Channel launch calendar and promotional plan.

**Exit outcome:** a channel plan with approved assortment, commercial assumptions, operational requirements and expected economics.

## 27.9 D2C ecommerce and owned webstore

**Founder jobs:** set up the online store, publish products, take payments, convert visitors, fulfil orders and support customers.

**BaseUnicorn features:**

- Store platform selection and onboarding checklist.
- Shopify/WooCommerce/other platform connection.
- Domain, DNS, storefront configuration and launch task tracking (do not silently modify DNS or theme).
- Product catalogue, variants, images, price, discounts and stock mapping.
- Shipping zones, COD/prepaid rules, returns and refund policy checklist.
- Payment gateway setup and webhook tests.
- Tax, invoice and shipping integration checklist.
- Pixels/analytics/UTM setup checklist.
- Store QA: mobile checks, product page completeness, checkout test, payment test, shipping test, policy pages and transactional email.
- Conversion and funnel analytics with clear source definitions.
- Post-launch monitoring for checkout failures, payment failures, stockouts, cancellations and site downtime where data sources allow.

**External systems:** Shopify or alternative ecommerce engine, Razorpay/Cashfree/PayU, Shiprocket/Delhivery, GA4, Meta, Google, CRM/helpdesk, reviews/UGC and accounting platform.

**Exit outcome:** a tested, live store connected to payments, fulfilment, analytics and finance.

## 27.10 Marketplace selling

**Founder jobs:** register as seller, create listings, manage inventory, process orders, handle returns, ads, fees and settlements.

**BaseUnicorn features:**

- Seller onboarding checklist and external links.
- Marketplace account / seller ID records and account health checks.
- Product category/attribute mapping and listing requirements.
- Listing content, images, videos, GTIN, tax codes and compliance mapping.
- Listing status, suppression and quality alerts.
- Marketplace price and inventory sync with explicit inventory master.
- Orders, cancellation, fulfilment, returns, refunds, fees, settlements and marketplace reports.
- FBA/FBM or equivalent fulfilment mode tracking where applicable.
- Marketplace advertising and campaign data.
- Marketplace P&L per SKU, per channel, per date and per fulfilment mode.
- Reconciliation of seller statements to accounting records.

**External systems:** Amazon Seller Central/SP-API, Flipkart Seller Hub/API, marketplace-specific portals, OMS providers, accounting, shipping and ads systems.

**Exit outcome:** marketplace listings are healthy, orders and inventory are operationally controlled, and net contribution is visible.

## 27.11 Quick commerce (Q-commerce)

**Founder jobs:** get accepted by the platform, negotiate commercial terms, list the assortment, supply stock to the network, maintain availability, analyse sell-through, run platform ads and reconcile payments/deductions.

**BaseUnicorn features:**

- Platform-specific onboarding checklist and direct official onboarding link.
- Eligibility assessment: category, brand strength, SKU range, supply capability, barcodes, documentation, geography and proposed assortment.
- Documents vault: PAN, GSTIN, bank proof, trademark/brand authorisation, FSSAI where applicable, product images, product dimensions, manufacturer details and other platform-specific records.
- Commercial term capture: platform purchase price/landing price, margin, fees, payment terms, inwarding, storage, fulfilment, return, advertising and deduction rules.
- Vendor code, brand code, warehouse/FC/hub mapping and platform SKU mapping.
- Purchase-order inbox and acknowledgement.
- Dispatch plan, ASN/appointment, stock transfer, invoice, e-way bill where applicable, transporter and proof of delivery.
- Goods receipt note (GRN), short receipt, rejection, damages, claims and dispute tracking.
- Inventory supplied vs accepted vs platform-held vs sold-through vs returned/expired.
- Daily/weekly SKU × city × dark-store or fulfilment-node performance when the platform or partner system exposes it.
- Platform advertising spend, campaign, search/keyword, placements and returns where available.
- Settlement and deduction reconciliation.
- Replenishment recommendation based on confirmed stock position, sell-through, lead time, MOQ and cash.
- Q-commerce P&L that distinguishes sell-in to the platform from consumer sell-through.

**Crucial product rule:** Q-commerce is not automatically the same data model as D2C. Depending on the commercial arrangement, the platform may buy stock from the brand and resell it, or may use a different marketplace/consignment arrangement. Capture the actual agreement and model the transaction accordingly. Do not assume BaseUnicorn can see end-consumer orders or change platform retail prices.

**External systems:** Blinkit Seller Hub, Zepto brand portal, Swiggy Instamart seller onboarding, platform-specific seller portals, approved OMS/EDI/SFTP/API partners and accounting system.

**Exit outcome:** the brand is approved, its assortment is live, stock replenishment and performance reporting are tracked, and channel economics can be reconciled.

## 27.12 Retail, modern trade, distributors and general trade

**Founder jobs:** appoint distributors, sell into retailers, manage secondary sales, collect money and understand stock movement.

**BaseUnicorn features:**

- Distributor/retailer master, territory, channel terms and credit limits.
- Price list, trade schemes, discounts, margins and slab rules.
- Retailer/distributor onboarding documents.
- Sales order, dispatch, invoice, proof of delivery and collections.
- Primary sales (brand to distributor), secondary sales (distributor to retailer) and tertiary/offtake (retailer to consumer) as separate concepts.
- Distributor stock and ageing reports where provided.
- Scheme accrual, claims, returns, expiry and damage tracking.
- Credit notes, debit notes, outstanding receivables and payment follow-up.
- Beat plan, sales rep visit and outlet activation records where relevant.
- POS/ERP integration or structured CSV import.

**External systems:** distributor ERP, retail POS, Tally/Zoho/Marg/ERP, field-sales systems and EDI partners.

**Exit outcome:** channel coverage, sell-in, sell-through (where available), receivables and profitability are visible.

## 27.13 Social commerce, messaging and creator-led selling

**Founder jobs:** convert conversations and content into product discovery, sales, repeat purchase and community.

**BaseUnicorn features:**

- WhatsApp business presence and approved message templates.
- Instagram/Facebook Shop/catalogue status where platform access permits.
- Creator/affiliate directory, brief, contract, code/link, deliverables and payment record.
- UGC rights/usage permission and expiry tracking.
- Campaign tracking links, coupons and attribution caveats.
- Social content calendar and approval.
- Customer enquiry routing and support handoff.
- CRM segment and consent state.
- Human approval for outgoing promotional messages and any use of personal data.

**External systems:** WhatsApp Business Platform/BSP, Instagram/Meta, creator/affiliate platforms, CRM/marketing automation, social scheduling and customer support tools.

**Exit outcome:** social and creator activity is planned, permissioned, measurable and connected to sales where attribution data exists.

## 27.14 Customer experience, retention and support

**Founder jobs:** answer pre-sale questions, resolve order issues, manage returns/refunds, collect feedback and increase repeat purchases.

**BaseUnicorn features:**

- Unified customer/order context across channels using privacy-safe identifiers.
- Ticket/work queue with priority, SLA, owner and linked order.
- WISMO, delivery delay, cancellation, return, refund, product quality and ingredient/usage question workflows.
- Approved response library and channel-specific message templates.
- Escalation rules for safety incidents, allergies, adverse events, legal threats and high-value customers.
- Consent, opt-out, frequency cap and suppression management.
- Customer cohort, repeat purchase, retention and LTV analysis with defined attribution.
- Product review and complaint analysis linked to SKU/batch where possible.
- Quality incident and recall workflow.

**External systems:** Gorgias, Freshdesk, Zoho Desk, Intercom, WhatsApp provider, email, CRM and review platforms.

**Exit outcome:** customer issues are resolved, critical risks are escalated, and feedback improves the product.

## 27.15 Fulfilment, warehousing and inventory

**Founder jobs:** maintain accurate stock, plan replenishment, ship orders, handle NDR/RTO, transfers, storage and ageing.

**BaseUnicorn features:**

- Inventory by SKU, lot/batch, expiry, warehouse, location, channel and ownership state.
- Available, reserved, allocated, in-transit, on-hand, damaged, quarantined and committed stock buckets.
- Inventory master configuration per location/channel.
- Demand forecast with explainable assumptions.
- Days of cover and reorder points.
- Purchase order and inbound shipment relationship.
- Stock transfer and cycle-count tasks.
- Channel-specific inventory allocation and safety stock.
- Pick/pack/ship/dispatch/delivery/return state.
- NDR classification and permitted customer contact.
- RTO cost, reverse logistics and restock disposition.
- Batch/expiry/FEFO workflows for products where shelf life matters.
- Reconciliation across Shopify, marketplace, 3PL, Q-commerce and physical warehouse records.

**External systems:** Shiprocket, Delhivery, other carriers, OMS, WMS, Shopify, marketplace systems, Q-commerce portal and warehouse staff.

**Exit outcome:** inventory accuracy and service levels are understood, replenishment is planned, and shipments are traceable.

## 27.16 Finance, accounting, payments, tax and working capital

**Founder jobs:** know actual profitability, record transactions correctly, collect money, pay vendors, manage tax and plan cash.

**BaseUnicorn features:**

- Unit economics and contribution margin by SKU/channel/order/cohort.
- Channel price waterfall and net realisation.
- Revenue, discount, tax, refunds, marketplace fee, platform margin, shipping, payment fee, ad spend, COGS and variable fulfilment cost.
- Purchase commitments and inbound inventory cash requirement.
- Receivables, payables, credit days and overdue tracking.
- Payment gateway and marketplace payout reconciliation.
- Q-commerce deductions, shortage, damage, marketing charges and settlement matching.
- Accounting sync to Zoho Books/Tally/other ledger.
- Draft invoice, bill, purchase order and vendor payment workflows where supported.
- Month-end close checklist and exception queue.
- Cash forecast and working capital model.
- Tax data preparation and document organisation.

**Hard boundary:** BaseUnicorn's profitability model is an operational management view, not the statutory accounting ledger. Zoho/Tally/other selected accounting software remains authoritative for posted books, tax entries and statutory reports. Never silently post or alter ledgers.

**Exit outcome:** founder has a reliable operating P&L and cash view, while accounting records remain consistent with the chosen ledger.

## 27.17 Growth, merchandising and marketing

**Founder jobs:** acquire customers, improve conversion, run promotions, retain customers and grow profitably.

**BaseUnicorn features:**

- Marketing calendar by campaign, channel and SKU.
- Creative request, brief, variants, approvals and asset performance.
- Canva template workflow and export tracking.
- Meta/Google campaign data; marketplace and Q-commerce ad reports where available.
- Spend, revenue, CAC, ROAS, new-customer mix and contribution-after-ad-spend.
- Promo and discount governance with margin floor.
- Landing page/product listing optimisation backlog.
- Email/WhatsApp/SMS retention journeys via provider integration.
- Affiliate, creator and influencer pipeline.
- Experiment register, hypothesis, audience, creative, budget, results and decision.
- Budget pacing and alerts.

**Hard boundary:** ad-platform attribution and commerce-attributed revenue are not the same truth. Preserve platform-reported attribution and BaseUnicorn's blended/first-party measurement separately. Do not present a single ROAS without defining its source and attribution window.

**Exit outcome:** marketing is measurable and optimised for contribution, not just attributed GMV.

## 27.18 People, agencies and operating partners

**Founder jobs:** work with employees and experts without losing ownership of information or task history.

**BaseUnicorn features:**

- Workspace roles and brand-specific permissions.
- Team directory and responsibility matrix.
- Agency access with explicit client/brand boundaries.
- External partner directory and qualification evidence.
- Brief, scope, deliverables, budget, deadline and acceptance criteria.
- Task handoff and deliverable review.
- Contract, NDA, IP ownership and payment evidence references.
- Partner scorecard and re-use history.

**External systems:** HRIS/payroll, project management, communication and e-signature tools where customers require them. Keep payroll and statutory HR records in specialist systems.

**Exit outcome:** work can be delegated to people or AI and remains visible in the same brand operating history.

## 27.19 Export and international expansion

**Founder jobs:** understand target market, adapt products, comply with local rules, find distribution, fulfil cross-border orders and receive money.

**BaseUnicorn features:**

- Country-specific pack and readiness assessment.
- Product/label/claims localisation.
- HS code/tariff and import requirement research with professional review.
- Exporter registration/document checklist, invoice/packing list and shipment tasks.
- Currency, tax, payment, distributor and marketplace mappings.
- Country-specific pricing and landed cost model.
- Translation and channel content localisation.
- Market launch gate and risk log.

**External systems/people:** customs broker, freight forwarder, bank, export compliance consultant, local distributor, marketplace, tax and regulatory professionals.

**Exit outcome:** expansion is a documented, evidence-backed project rather than a disconnected set of tasks.

# 28. Sales channel operating models — never treat all channels as the same

A critical data-model and product decision: a D2C order, Amazon marketplace order, quick-commerce purchase order and distributor invoice represent different commercial events. They must not be collapsed into one generic “order” without preserving the transaction model.

## 28.1 Supported channel archetypes

| Channel archetype | Commercial event | Customer relationship | Inventory movement | Money received from | Core data objects |
|---|---|---|---|---|---|
| Own D2C store | Consumer places an order | Brand usually owns customer relationship | Brand/3PL fulfils | Consumer/payment gateway | StoreOrder, Payment, Shipment, Refund |
| Marketplace | Consumer orders on marketplace | Marketplace controls much of the shopper experience; seller has platform-defined access | FBA/marketplace or seller/3PL fulfilment | Marketplace settlement | MarketplaceOrder, Listing, Settlement, Fee, Return |
| Q-commerce vendor supply | Platform raises PO or other replenishment instruction under the vendor agreement | Platform usually owns consumer transaction; brand sees platform/vendor data as exposed | Brand supplies platform warehouse/node; exact ownership/consignment model is contractual | Platform/vendor settlement | ChannelPO, ASN, GRN, SellThroughReport, Deduction, Settlement |
| Retail/modern trade | Distributor/retailer places purchase order | Retailer/distributor owns consumer relationship | Brand/distributor warehouse to store | Retailer/distributor | SalesOrder, Invoice, Delivery, Claim, Receivable |
| General trade | Distributor/sub-distributor/retailer order | Fragmented | Distributor and retailer stock | Distributor/retailer | DistributorOrder, SecondarySales, SchemeClaim |
| Social commerce | Link, DM or messaging checkout | Brand may own relationship subject to platform rules | Brand/3PL fulfils or platform mode | Gateway/platform | SocialLead, Cart/Order, Message, Consent |
| ONDC | Buyer app order routed through ONDC network participants | Varies by participant and contract | Seller/fulfilment partner | Buyer/seller network participant as defined by settlement arrangement | ONDCOrder, Fulfilment, Settlement, NetworkFee |
| B2B/wholesale | Business customer PO | Brand owns account relationship | Bulk dispatch | Business customer | B2BOrder, Invoice, CreditTerm, Receivable |
| Export | Purchase order or ecommerce order from foreign market | Depends on route | Export logistics | Importer/platform/gateway | ExportOrder, CustomsDocs, Shipment, FXSettlement |

## 28.2 Required channel configuration

Each channel account must store:

- `channelType`: d2c, marketplace, qcommerce, retail, distributor, social, ondc, b2b, export, other.
- `commercialModel`: direct_consumer_sale, marketplace_sale, platform_purchase_resale, consignment, wholesale, distributor_sell_in, other.
- `providerKey` and provider account identifiers.
- Brand owner, legal entity, seller/vendor code and region.
- Settlement currency, timezone and tax context.
- Inventory ownership and stock master policy.
- Listing/product mapping rules.
- Commercial terms and effective dates.
- Fulfilment responsibility and returns liability.
- Supported API/report capabilities and integration mode.
- Permission, data freshness, sync status and access expiry.

## 28.3 Channel-specific economics

Never use one generic “revenue” field as the entire truth. Store the raw provider measures and derive consistent metrics with defined formulas.

For D2C:

`Gross order value → discount → tax → refund → net consumer realisation → gateway fee → shipping/fulfilment → COGS → ad allocation → contribution.`

For marketplaces:

`Ordered/sold value → discount/tax treatment → marketplace fees → fulfilment fees → storage/advertising → returns/refunds → settlement adjustments → COGS → contribution.`

For Q-commerce vendor supply:

`Brand invoice/PO value (sell-in) → accepted GRN quantity → shortages/rejections → platform deductions → net receivable → settlement → COGS and inbound freight → contribution.`

Track consumer sell-through/GMV as a separate data series when the platform makes it available. Do not mistake the platform's consumer retail price or consumer GMV for the brand's revenue if the brand sells inventory to the platform at a vendor landing price.

For retail/distribution:

`Primary sales → schemes/discounts → tax → distributor margin/claims → receivable and collection → COGS → trade spend → contribution.`

All metrics must state if they are gross, net, sell-in, sell-through, accrued, settled, estimated or cash-received.

# 29. Quick-commerce: detailed product and integration design

## 29.1 First principle

Quick commerce is a major consumer-brand sales channel, but the founder experience is not necessarily “connect an API and download end-customer orders.” Onboarding and operating models vary by platform and commercial contract. Some platforms expose seller portals and reports; some data flows may be available only through approved OMS partners, commercial programmes, private APIs, EDI/SFTP or manually downloaded reports.

The product must start by helping the founder become an approved seller/vendor. After onboarding, BaseUnicorn should discover the actual permitted data path and connect to it. Do not promise an API/MCP integration before confirming seller-side access.

## 29.2 Quick-commerce channel setup screen

Create `Sell → Quick commerce → Add platform`.

Each platform card must show:

- Official platform name and official onboarding destination.
- Category/brand eligibility checklist.
- Required documents and product information.
- Onboarding status.
- Target city/region and intended SKU assortment.
- Commercial terms status.
- Data connection status.
- Current integration mode: direct API, approved partner OMS, EDI/SFTP, report import, manual portal workflow or not supported.
- Last report imported / last successful sync.
- Responsible human owner.

Do not use a “Connect” button when the actual next step is an external vendor application. Use “Start platform onboarding”. After approval, change the next action to “Connect data source” or “Set up report import”.

## 29.3 Q-commerce onboarding journey — exact customer experience

### Step 1: Select the platform

Show Blinkit, Zepto and Swiggy Instamart. Later add other platforms only after validating seller demand, requirements and data access.

### Step 2: Run a readiness check

Collect or reuse from the brand workspace:

- Legal entity details.
- PAN and GSTIN.
- Bank proof/cancelled cheque and authorised signatory documents.
- Brand ownership evidence: trademark certificate/application or authorisation/NOC where required.
- Manufacturer and marketer details.
- Product catalogue and SKU list.
- GTIN/EAN/barcodes where required.
- Product images, dimensions, weights and channel content.
- FSSAI licence and food-specific evidence where applicable.
- State/warehouse/ship-from details and tax registrations as applicable.
- Target cities and initial assortment.
- Supply capability, MOQ, lead time and replenishment capacity.

Show which items already exist in BaseUnicorn and which are missing. Give each document a status: missing, uploaded, needs review, verified, expired, rejected. Do not mark a document verified just because it was uploaded.

### Step 3: Calculate channel readiness and risk

Show:

- SKU count and assortment fit.
- Product data completeness.
- Image/content readiness.
- Barcode availability.
- Shelf-life and expiry risk.
- Supply capacity and lead time.
- City/state coverage.
- Expected working capital requirement.
- Initial channel economics once commercial terms are available.

Any qualification score is an internal prioritisation aid, not a platform acceptance prediction.

### Step 4: Prepare the application pack

Generate a downloadable platform-specific pack with the exact records/documents the founder needs. Include a checklist of what to enter in the platform portal. Where the provider offers an official self-serve form, open it in a new tab.

### Step 5: External onboarding

The founder submits the official application and negotiates terms with the platform's category/vendor team. BaseUnicorn records:

- Application date and reference.
- Contact/account manager.
- Follow-up tasks and documents shared.
- Commercial offer versions.
- Questions, responses and pending requirements.
- Approval/rejection date and reason.

Do not ask users to paste platform passwords or OTPs into BaseUnicorn. Do not automate login, MFA or portal interactions through unofficial browser scraping. Use official delegated auth or authorised partner mechanisms only.

### Step 6: Contract and commercial setup

Capture effective-dated terms:

- Purchase/landing price or commission/margin model.
- Taxes and invoicing requirements.
- Inwarding/receiving requirements.
- Storage and fulfilment costs.
- Returns, expiry, damages and quality rejection liability.
- Advertising/visibility charges and minimum commitments.
- Payment terms and settlement cycle.
- Fill rate, OTIF, minimum remaining shelf life and service levels.
- Appointment booking, warehouse and city scope.
- Promotions and funding responsibility.

Require founder/admin approval for commercial terms. Keep the contract or offer document in the document vault.

### Step 7: Listing/catalogue handoff

Prepare platform-specific data from the canonical PIM. The founder uploads or authorises submission through the official portal or supported integration. Record platform SKU/item ID, listing state, platform content requirements, city/warehouse availability and rejection reasons.

### Step 8: Connect the operational data source

After the seller account exists, show available connection paths in this order:

1. Official platform API/OAuth/MCP or documented partner programme, if approved and available for the seller's account and BaseUnicorn's app.
2. Approved OMS/ERP partner that can legally expose the seller's platform orders, POs, inventory, GRNs, ads and settlement reports.
3. Official EDI/SFTP or secure file delivery where made available by the platform/partner.
4. Scheduled CSV/XLSX/PDF import from the portal, with saved mapping and validation.
5. Email-forward/import of authorised business reports only if the customer explicitly configures this; never collect login OTPs or broad mailbox access as a shortcut.
6. Manual portal checklist and user-entered figures as an explicitly labelled temporary method.

The UI must show exactly which objects are available in each mode. Example: `Purchase orders: CSV import`, `GRN: manual`, `Sell-through: weekly report`, `Ads: no feed connected`.

### Step 9: Reconcile first reporting period

Import the first statements and ask the founder/finance user to confirm SKU, platform item, warehouse, tax and settlement mappings. Compare totals with the platform portal. Save the accepted mapping and report period. Do not activate autonomous purchase/replenishment actions until the data is sufficiently reliable.

### Step 10: Operate and optimise

Once reliable data is present, unlock:

- Daily sell-in and sell-through summary.
- SKU × platform × city / node performance where available.
- Stock supplied, accepted, rejected, held and sold.
- Days of platform stock cover.
- Replenishment plan.
- Short receipt and deduction claims.
- Expiry / near-expiry alerts.
- Ad spend and platform visibility performance where available.
- Payout and settlement matching.
- Q-commerce contribution report.

## 29.4 Platform-specific notes

### Blinkit

The public Blinkit Seller Hub describes a self-serve seller onboarding flow, product listing, inventory management and seller growth tools. Its public onboarding materials list business, tax/bank and category-specific documents, with FSSAI where applicable. The seller portal also describes keyword analytics, commission calculators, advertisements and seller education. The integration should therefore start with an official seller onboarding link and a readiness checklist, not an assumed public seller API.

After approval, BaseUnicorn should determine what the seller's account actually supports: downloadable reports, portal data, approved OMS connectivity or an authorised data integration. Capture POs, shipments/dispatches, received quantities/GRNs, inventory, advertising and billing/settlement evidence if the account makes them available.

Official starting point: https://seller.blinkit.com/ and https://seller.blinkit.com/onboarding

### Zepto

The public Zepto brand partner portal describes brand onboarding and lists documents such as PAN, GSTIN, bank proof and trademark certificate/brand authorisation, together with product tag, sizing and image requirements. It also describes selection criteria and onboarding timelines that can vary. Treat the commercial onboarding as an external process. Do not invent API credentials or promise a seller API without an approved agreement and current documentation.

Official starting point: https://brands.zepto.co.in/

### Swiggy Instamart

Swiggy's public Instamart partner page has a distinct `Onboard your brand / Become a seller` path. BaseUnicorn should guide the brand to that seller onboarding route and track the application and evidence.

Important distinction: Swiggy's developer/MCP platform surfaced in research includes Instamart consumer-commerce tools. Those consumer-facing tools can search groceries, manage a cart, order and track a consumer purchase. That is not automatically a seller-side API for a consumer brand to read its vendor POs, sell-through, brand inventory, deductions or advertising performance. Do not connect a consumer shopping MCP and claim seller operations are integrated.

Official starting points: https://www.swiggy.com/instamart-partner and https://developers.swiggy.com/

## 29.5 Q-commerce data model

Do not model every Q-commerce document as a Shopify-like consumer order. Add channel-neutral objects with Q-commerce-specific relationships:

- `ChannelAccount`: seller/vendor account, platform, entity, region, account code and status.
- `ChannelProductListing`: canonical SKU ↔ platform item ID, listing state, assortment, barcode, price/landing price and content map.
- `ChannelPurchaseOrder`: platform PO, line items, requested quantity, price, delivery location, requested date and commercial terms.
- `ChannelDispatch`: dispatch reference, PO mapping, vehicle/transporter, invoice, e-way bill, ASN and appointment.
- `GoodsReceipt`: accepted/rejected/short quantities, received time, warehouse/node and evidence.
- `ChannelInventorySnapshot`: platform-held/available/in-transit/unsellable quantity with source and time.
- `ChannelSellThroughReport`: period, SKU, city/node, units, GMV, returns and report source where supplied.
- `ChannelDeduction`: shortage, damage, expiry, commercial charge, penalty, marketing or other deduction, disputed status and supporting evidence.
- `ChannelSettlement`: amount due, gross/net, deductions, payment reference, statement period, bank receipt and reconciliation status.
- `ChannelAdPerformance`: campaign, spend, impressions, attributed sales, period and attribution source where supplied.

Every row is brand-scoped and provider-attributed. Use immutable source documents or references plus normalised records. Don't hard-code one platform's naming into the canonical fields; preserve raw payload/document types.

## 29.6 Q-commerce flagship workflow — PO to settlement

1. Receive PO/report or user imports it.
2. Validate vendor account, SKU mapping, requested units, price and delivery node.
3. Compare PO to available finished goods, other channel commitments and safety stock.
4. Calculate quantity that can be committed without overselling.
5. Create a dispatch proposal with batch/expiry, invoice, transport and appointment requirements.
6. Founder/operations approves if the dispatch creates material inventory or financial commitment.
7. Create/prepare ASN/dispatch documents via authorised channel, OMS or manual pack.
8. Record proof of dispatch and estimated arrival.
9. Import/record GRN, accepted/rejected/short quantities.
10. Create claims/dispute tasks for variance with evidence and deadlines.
11. Import sell-through, platform stock and advertising reports.
12. Compare brand sell-in with platform sell-through; calculate replenishment.
13. Import settlement statement and deductions.
14. Match PO → invoice → accepted GRN → settlement → bank receipt → accounting entry.
15. Close period only when exceptions are resolved or explicitly carried forward.

## 29.7 Q-commerce UX states

- `not_started`: no application.
- `readiness_incomplete`: missing documents/data.
- `application_ready`: checklist complete.
- `application_submitted`: external review pending.
- `commercials_pending`: terms not final.
- `approved_setup_pending`: seller/vendor approved; product/catalogue setup remains.
- `listing_pending`: content/listing approval pending.
- `live_manual_reporting`: live channel, data via portal/import/manual workflow.
- `live_connected`: approved connected data source.
- `attention_required`: data/quality/commercial exception.
- `paused` / `rejected` / `disconnected`.

Do not use one generic green “Connected” badge for a platform where only the onboarding checklist is complete.

# 30. Ecommerce, marketplaces and all other sales channels

## 30.1 Channel hub

Build a dedicated `Sell → Channels` area, with one card per channel account. Each card displays:

- Platform, account/store name and commercial model.
- Connection method and provider permission status.
- Seller/vendor/account ID.
- Onboarding state.
- Live SKUs / rejected SKUs / incomplete listings.
- Orders or platform POs in the selected period.
- In-stock or sellable SKU coverage.
- Gross, net and settled revenue measures with definitions.
- Fees/deductions and estimated contribution.
- Last successful sync/report import and data freshness.
- Open actions and owner.

Global channel comparison must be careful not to compare non-equivalent metrics. For example, D2C paid consumer orders, Amazon consumer GMV and Q-commerce brand sell-in are different measures. Provide a comparable net-realisation/contribution view only where the underlying mapping supports it.

## 30.2 Canonical product → channel listing flow

1. Approve canonical product and SKU.
2. Validate mandatory identifiers: SKU, GTIN/EAN where required, HSN/tax metadata, pack size, net quantity, dimensions, ingredients/claims and compliance evidence.
3. Generate channel content variant.
4. Map required attributes to channel schema.
5. Generate images/assets from approved templates or link existing artwork.
6. Run compliance and content validation for that channel and country.
7. Create a draft listing via API when available, or prepare upload template/portal checklist.
8. Human reviews price, claims, media and required declarations.
9. Publish/submit through authorised provider method.
10. Read listing state back or ask user to confirm portal outcome.
11. Track rejection reason and create remediation task.
12. Monitor listing status, content changes and stock availability.

## 30.3 Shopify / WooCommerce / Magento / other D2C

- BaseUnicorn owns canonical product data and business context; the connected store remains authoritative for the published storefront record and live consumer checkout/order state unless policy says otherwise.
- Support product/variant mapping, inventory, orders, refunds, discounts, fulfilment and store health.
- Provide store launch QA and ongoing monitoring.
- Do not attempt to recreate the theme editor. Use provider UI links and controlled API actions.
- Support multiple D2C stores/markets per workspace when the integration model supports it.

## 30.4 Amazon

Use Amazon SP-API only after BaseUnicorn has completed its developer registration, role approvals, security review and seller authorisation flow. Seller data access is role-based; some restricted operations require extra review/RDT handling. Design for least-privilege roles and only request sensitive data when a concrete workflow requires it.

Initial capabilities to plan: orders, inventory, listings, fulfilment status, returns, fees/financial reports, notifications and catalog/report ingestion according to approved roles. Separate seller-fulfilled and FBA flows. Store all report period, generation and processing state. Reconcile financial transactions to seller settlement and accounting records.

Official documentation: https://developer-docs.amazon/sp-api/docs/what-is-the-selling-partner-api and https://developer-docs.amazon/sp-api/docs/roles-in-the-selling-partner-api

## 30.5 Flipkart

Flipkart's seller API documentation exposes seller registration/application setup, listing management, product attributes, inventory/price updates, order and fulfilment/returns flows. The seller must register and separately configure an API application; seller login credentials alone do not grant API access.

Plan connector work around the supported v3 flows: listing creation/update, stock by location, price, order lifecycle, shipping labels/invoices, returns and reports where approved. Confirm current seller account permissions and production app process before release.

Official documentation: https://seller.flipkart.com/api-docs/index.html and https://flipkart.github.io/fk-api-platform-docs/docs/intro

## 30.6 ONDC

Treat ONDC as a network-participant/partner decision, not merely another marketplace API. ONDC describes a Seller Network Participant as the party responsible for connecting sellers through a seller application, digitising catalogues, dispersing payments and training sellers. BaseUnicorn should initially integrate with an authorised seller network participant/technology partner if that suits the customer. Only become a seller network participant itself if there is a deliberate business, certification, operational and compliance decision.

Official reference: https://www.ondc.org/pages/seller-network-participants.html

## 30.7 Retail, distributor and POS systems

Offer three modes:

1. Direct integration with the customer's ERP/POS where available and approved.
2. Connector through an existing wholesale/distributor management system.
3. CSV/XLSX template import with saved mappings, reconciliation and upload history.

Support primary/secondary/tertiary sales as distinct records. Include outlet/distributor hierarchies, SKU, quantity, invoice, scheme, tax, return, credit note and payment. Do not infer consumer sell-through from distributor sell-in.

# 31. Provider ecosystem and integration strategy

## 31.1 Integration mode definitions

| Mode | Use when | BaseUnicorn UX | Restrictions |
|---|---|---|---|
| Official REST/GraphQL API + OAuth | Provider publishes API and approves app | Connect account, scopes, account picker, sync and actions | App review, roles, scopes, rate limits and provider terms |
| Official provider MCP | Provider supports the required business task through MCP | Authorise MCP and expose approved tools through BaseUnicorn workflow wrapper | Verify tool semantics, auth, data scope and production access; MCP does not bypass APIs/permissions |
| Partner OMS/ERP/Middleware | Customer already uses an approved platform that consolidates channels | Connect OMS; map channels and sync | Contract, licensing, tenant access and supported objects must be confirmed |
| EDI/SFTP/secure file | Partner/platform supports formal file exchange | Configure transport, file mapping, acknowledgements and retry | Certificate/key management, schema versioning and reconciliation |
| Report import | Portal exports CSV/XLSX/PDF but no usable API | Download/upload or approved email intake, validate, map and reconcile | Clearly label frequency and missing live data |
| Guided manual | No safe/approved integration exists | Checklist, external link, task, copy-ready payload and evidence upload | Never call this automated or live-connected |

## 31.2 Provider portfolio (indicative; confirm access for every account)

| Domain | Providers to support/consider | Role | Recommended BaseUnicorn approach |
|---|---|---|---|
| D2C commerce | Shopify, WooCommerce, Magento/Adobe Commerce | Store, catalogue, orders, fulfilment | Native connectors, prioritise Shopify first |
| Marketplaces | Amazon, Flipkart, later other marketplaces based on customer demand | Listings, orders, inventory, returns, fees, settlements | Official seller APIs where approved; otherwise OMS/CSV |
| Quick commerce | Blinkit, Zepto, Swiggy Instamart | Vendor/brand onboarding, POs, stock, sell-through, ads, deductions, settlements | Guided onboarding first; authorised seller data integration or OMS/report import after approval |
| ONDC | Approved Seller Network Participants / seller apps | Network access, catalogue, orders, settlement | Partner integration first |
| Creative | Canva, Adobe Express/Creative Cloud, Figma | Brand design, templates, exports | Canva Autofill API/MCP where eligible; external editor handoff for final editing |
| Accounting | Zoho Books, TallyPrime, optionally other customer-selected accounting systems | Statutory/financial books, invoices, bills, bank transactions | Native/secure connector; choose one ledger as authority |
| Inventory/ERP | Zoho Inventory, Tally, Marg ERP, ERP/WMS platforms | Stock, purchase, warehouse, item master | Connect only if it owns inventory/procurement; explicit master policy |
| Payments | Razorpay, Cashfree, PayU, Stripe | Payment, refund, settlement | API/webhooks and settlement reconciliation |
| Shipping | Shiprocket, Delhivery, later other carriers/aggregators | Label, AWB, tracking, NDR, RTO, invoice | Native connector and shipment identity mapping |
| Ads | Meta Marketing API, Google Ads API, marketplace/Q-commerce reports | Spend, campaigns, performance | Read-only first; controlled action after app review and approval |
| Analytics | GA4, Search Console, pixels/UTM, warehouse/BI exports | Traffic, conversion and campaign context | Read-only and clearly separated attribution models |
| Customer support | Gorgias, Freshdesk, Zoho Desk, Intercom | Ticket and support records | Read and draft first; send after consent/template approval |
| CRM/retention | Klaviyo, Brevo, MoEngage, WebEngage, WhatsApp BSPs | Audience, consent, campaign and retention journeys | API with consent/suppression controls; no independent PII sprawl |
| Reviews/UGC | Review providers and social sources | Reviews, ratings, content rights | Import review data; track rights and source; avoid unapproved scraping |
| Compliance | FoSCoS, GST/MCA/IP/GS1 and other official portals | Statutory applications and evidence | Guided process and evidence tracking unless official API permission exists |
| Human services | Labs, consultants, designers, agencies, co-packers, freight forwarders | Work requiring a person or physical execution | Partner handoff, task, deliverable and acceptance tracking |

## 31.3 Canva implementation

Canva should be an asset-production partner, not a second brand editor inside BaseUnicorn.

Product experience:

1. Brand workspace stores approved identity and brand guidelines.
2. User selects a creative request: marketplace images, social post, ad variation, email header, product insert, launch deck or packaging adaptation.
3. BaseUnicorn generates a structured creative brief with objective, audience, format, copy, required claims, CTA, brand tokens and references.
4. User selects a Canva template/design that has the correct Autofill data fields, or chooses a manual Canva handoff.
5. If the user's Canva account and app permissions are eligible, BaseUnicorn starts an asynchronous Autofill job.
6. BaseUnicorn polls/receives job status, displays the resulting Canva design link and thumbnail, and lets the user open the design in Canva.
7. Human edits and approves the design in Canva.
8. BaseUnicorn tracks the final exported asset, format, version, SKU/campaign link, rights and approval.
9. Approved assets become available for Shopify/marketplace/ad workflows where APIs permit.

Do not promise the API can create any arbitrary design from a text prompt. Canva Autofill is based on existing designs or brand templates with tagged data fields; the job is asynchronous and users may need an eligible Canva plan. Keep a manual template/open-in-Canva fallback.

Official docs: https://www.canva.dev/docs/apps/rest-apis/autofill-guide/ and https://www.canva.dev/docs/apps/rest-apis/reference/autofills/

## 31.4 Zoho Books and Tally implementation

The user chooses one primary accounting ledger for the legal entity. BaseUnicorn can connect to Zoho Books, TallyPrime or another supported accounting platform, but must not maintain two competing ledgers.

Zoho Books experience:

- OAuth connection with data-centre-aware accounts/API domain.
- Organisation picker and base currency confirmation.
- Map accounts, taxes, vendors, customers, items, warehouses and tracking categories.
- Read invoices, bills, purchase orders, vendor payments, credit notes and bank transactions where scopes permit.
- Prepare draft accounting documents and request review.
- After posting, fetch the authoritative document and status back.

TallyPrime experience:

- Tally is commonly an on-premise application. A safe local/agent bridge may be required; do not expose its HTTP/XML endpoint to the public internet.
- Require a dedicated service user/company mapping and explicit network allowlist/VPN/tunnel design.
- Start with export/import and read-only sync; enable writes only through a tested voucher mapping and accountant approval.
- Store company name, financial year, voucher type and ledger mapping.
- Validate response/error totals and perform a read-back.

Official Zoho references: https://www.zoho.com/books/api/v3/oauth/ and https://www.zoho.com/books/api/v3/invoices/ and https://www.zoho.com/books/api/v3/bank-transactions/

Official Tally references: https://help.tallysolutions.com/xml-integration/ and https://help.tallysolutions.com/pre-requisites-for-integrations/

## 31.5 Shiprocket and Delhivery implementation

- Support multiple shipping providers and accounts per brand.
- Preserve the order ID, shipment ID, AWB/LRN, courier, pickup location and return/RTO relationship.
- Shiprocket offers API documentation across orders, shipments, tracking, NDR, pickups, products, listings, inventory and account features; the exact scopes/features available to a seller account must be checked.
- Shiprocket webhooks can notify tracking updates. Verify the configured secret/token and acknowledge promptly; enqueue processing rather than doing long-running work in the webhook handler.
- Delhivery has separate B2C/B2B client/developer surfaces and account-specific credentials. Build the connector against the correct product/API family for the customer's contract; do not assume B2B documentation is equivalent to B2C shipping.
- Direct-carrier connection is optional when the brand uses Shiprocket as aggregator. Never create duplicate shipments through both aggregator and carrier unless deliberately configured.

Official references: https://apidocs.shiprocket.in/ and https://apidocs.delhivery.in/

## 31.6 MCP strategy

BaseUnicorn should support MCP as an integration surface, but MCP is not the architecture's primary source of truth and not a substitute for provider approval.

Rules:

- Keep the existing BaseUnicorn MCP server for exposing selected BaseUnicorn tools to external authorised clients.
- Build first-party provider connectors for core business data that must be normalised, tested, reconciled and used by the product.
- An external MCP server may be used for a narrow capability when it is official/authorised and its tools are suitable. Wrap it through BaseUnicorn's workflow, scope and approval policies.
- Never let an external MCP tool bypass the BaseUnicorn approval ledger for consequential actions.
- Persist tool identity, server version, user authorisation, input schema version, output, external action ID, latency and errors.
- Do not blindly expose every MCP tool to every agent. Use allowlists by brand plan, role, workflow and action risk.
- Confirm whether a provider's MCP server is for consumer shopping, seller operations, analytics or partner administration. Similar product names do not imply the same permission surface.
- Do not store MCP credentials in model prompts or browser state.

# 32. The full web application information architecture

## 32.1 Recommended top-level navigation

The web app should feel like a business workspace, not an agent catalogue. Recommended navigation:

```text
WORKSPACE
  Overview / Today
  Journey

BUILD
  Business foundation
  Market & strategy
  Products & SKUs
  Brand & assets
  Sourcing & production
  Compliance & quality

SELL
  Channels
  Product listings
  Sales & orders
  Quick commerce
  Retail & distributors

OPERATE
  Inventory & procurement
  Fulfilment & returns
  Customer care
  Suppliers & partners

GROW
  Marketing & creatives
  CRM & retention
  Analytics & experiments

MANAGE
  Finance & unit economics
  Work & approvals
  AI team
  Connections
  Documents
  Settings
```

This can be grouped/hidden based on lifecycle stage and plan. A founder who is pre-launch should not see empty operational modules as if they are broken.

## 32.2 Workspace home / Today

Must answer in one glance:

- Is the business healthy?
- What changed since the last check?
- What needs attention?
- What is BaseUnicorn doing?
- What decision does the founder need to make?
- Are the data and connections reliable?

Components:

- Business health summary with last-update timestamp and confidence.
- Revenue/sell-in/sell-through/cash metric labels appropriate to channel mix.
- Contribution margin and top cost drivers.
- Inventory and supply alerts.
- Channel health, listing suppression and availability.
- Orders/POs/shipments exceptions.
- Customer issues and quality/compliance warnings.
- Pending approvals with amount, risk, due date and evidence.
- Active workflow status and human handoffs.
- Completed work and measured outcomes.
- Data freshness/integration incident strip.

## 32.3 Journey page

- Timeline or stage board with lifecycle templates.
- Stage, outcome, gate, owner, due date, tasks, documents and decisions.
- Stage can be skipped, started mid-way, reopened or completed with evidence.
- A business can have multiple products at different stages simultaneously. Do not make the entire brand have only one linear stage.
- Use product/SKU-level stage progress where product development differs per SKU.
- Show cross-cutting obligations (finance, legal, brand, people) separately from a linear stage.

## 32.4 Product workspace

Tabs:

- Overview and product brief.
- Specifications and version history.
- SKUs, variants and GTINs.
- BOM/formula/components.
- Costing and pricing.
- Packaging and artwork.
- Claims and evidence.
- Quality/testing/batches.
- Channel listing content and mappings.
- Inventory and supplier links.

Every SKU must be traceable across supplier, production batch, package, listing, order, return, complaint and financial record where data exists.

## 32.5 Channel workspace

- Channel account overview.
- Onboarding status and commercial terms.
- Product/SKU listing map.
- Listings and content status.
- Sales/POs and inventory.
- Ads/marketing.
- Returns, deductions and claims.
- Settlement and reconciliation.
- Reports/imports and sync health.
- Channel P&L.

## 32.6 Work queue

Work items must be filterable by:

- lifecycle stage;
- business domain;
- workflow;
- assigned person/agent;
- state;
- priority/severity;
- due date/SLA;
- provider/account;
- SKU/channel/order/supplier;
- whether founder action is required.

Every task page includes context, source evidence, expected outcome, checklist, files, comments, related records, owner, due date, approval state and activity history.

## 32.7 Document and evidence vault

Do not build a generic dead-file Dropbox clone. Each document should have business meaning:

- document type;
- issuing organisation/provider;
- legal entity/brand/SKU/channel/supplier/batch it belongs to;
- issue/expiry/effective dates;
- version and superseded-by relation;
- who uploaded/reviewed/approved;
- source and verification status;
- usage restrictions and access policy;
- links to task, decision, compliance rule or external record.

## 32.8 Command interface

Add a universal search/command entry after the core object model is stable. It should be able to:

- Find a SKU, order, supplier, invoice, channel account or task.
- Ask for a business report with named metric definitions.
- Start a known workflow.
- Draft an action.
- Explain a KPI and show source records.

It must not become an unrestricted chat path that directly mutates external systems. Commands create workflow tasks or approved tool calls.

# 33. Progressive onboarding: complete the setup without overwhelming founders

## 33.1 One-time business profile

Collect only essential information first:

- Business name and legal entity status.
- Country, states/regions, currency and timezone.
- Product category and business model.
- Lifecycle status: idea, product development, pre-launch, live, scaling.
- Primary sales channels.
- Team size and who will use BaseUnicorn.

Then progressively collect data when needed.

## 33.2 New founder onboarding

1. Create business workspace.
2. Define idea/category/customer.
3. Build a validated business opportunity and product brief.
4. Create first product/SKU and target economics.
5. Start brand and product development.
6. Build compliance and manufacturing requirements.
7. Prepare launch channel checklist.
8. Create channel accounts as the founder is accepted/onboarded.
9. Activate operating workflows only when live data and inventory exist.

## 33.3 Existing-brand onboarding

1. Create workspace and brand.
2. Select current sales channels and existing operating stack.
3. Connect primary commerce source (Shopify or other supported system).
4. Select inventory owner and accounting ledger.
5. Connect shipping and payments as applicable.
6. Import initial history and run data mapping.
7. Reconcile sample totals with source providers.
8. Fill missing unit costs and channel fees.
9. Generate business health report.
10. Select the first workflow to activate.
11. Confirm approvals/autonomy rules.
12. Start the first daily routine.

## 33.4 Channel-specific onboarding state is separate from integration state

A brand may be approved by Blinkit but not have its data connected. Another may have a Shiprocket API connected but no active pickups. A Shopify store may be connected but still fail product mapping.

Therefore store separately:

- commercial/channel onboarding state;
- provider account connection state;
- permission/scope state;
- sync state;
- entity mapping state;
- operational readiness state.

Do not overload `Integration.status` to represent all these states.

# 34. Canonical data and event extensions for a multi-channel consumer business

## 34.1 Extend the existing schema deliberately

The current Prisma schema already has important commerce and operational records. Do not create duplicate tables with new names for the same facts. Inspect current models before applying additions. Candidate extensions:

### Identity and connections

- `ProviderConnection`: workspace-owned authorised provider account and encrypted credential reference, external account ID, region/DC, display name, provider app, scopes and health.
- `BrandIntegrationBinding`: binds a provider connection to a brand and defines data/permission boundaries.
- Preserve a convenient brand-level connection abstraction where needed, but support multiple accounts of the same provider and one account serving multiple brands when permitted.
- `ProviderCapabilitySnapshot`: capabilities/scopes actually granted and verified for the account.

### Channels and listings

- `ChannelAccount`: commercial channel account/portal identity, channel type, commercial model, seller/vendor code, provider account binding, state and terms.
- `ChannelListing`: canonical SKU/product mapping to an external product/listing/item ID and listing attributes/status.
- `ChannelCommercialTerm`: effective-dated commission, landing price, fees, payment term, return liability and other terms.
- `ChannelReportImport`: imported file, period, source, parser version, row counts and validation results.

### Q-commerce / wholesale

- `ChannelPurchaseOrder` and lines.
- `ChannelDispatch` / ASN.
- `GoodsReceipt` and variance lines.
- `ChannelInventorySnapshot`.
- `ChannelSellThroughReport` / lines.
- `ChannelDeduction` / claim.
- `ChannelSettlement` / lines.
- Distributor / outlet / territory / channel sales records where required.

### Product / quality

- `ProductSpecVersion`.
- `BOM` / `BOMLine`.
- `ProductTest` / `TestResult`.
- `ProductionBatch` / `BatchGenealogy`.
- `PackagingVersion` and `ClaimEvidence`.
- `GTINAssignment` or equivalent mapping.

### Finance

- `FinancialDocumentReference` to an external accounting invoice, bill, credit note, PO or voucher.
- `SettlementLine` and `ReconciliationMatch`.
- `CostComponent` with source, method, validity and confidence.
- `ChannelPnlSnapshot` or reproducible calculation snapshot with formula version.

### Operations and evidence

- `ExternalEntityMapping` with provider/entity/external ID ↔ internal entity mapping.
- `WebhookReceipt` with verified provider receipt, unique event key, state and replay metadata.
- `ConnectorActionExecution` with approval, idempotency key, provider response reference and verification state.
- `WorkflowRun` / `WorkflowStep` or a disciplined extension to existing Task/Run models.
- `EvidenceArtifact` or extension of Asset with typed business link and version/verification metadata.

## 34.2 Important schema rules

- All business-owned data carries `brandId`; all workspace-owned provider connections check workspace membership and explicit brand binding.
- Use compound unique constraints for provider + external account + external object ID.
- Money uses integer minor units and explicit currency.
- Quantities use decimal-safe storage and explicit unit of measure; do not store kg/litre quantities as binary floating point.
- Keep original amount/currency and converted reporting amount/FX rate/as-of date separately.
- Avoid unrestricted JSON as the only source of truth for key business facts. Use typed columns/tables for critical fields and JSON only for provider payload/extension data.
- Preserve source timestamps, observed timestamp, sync timestamp, normalisation version and confidence.
- Never send raw PII, secret tokens or full provider payloads into the model by default.

## 34.3 Product identity versus listing identity

One canonical BaseUnicorn SKU can have many channel listings, each with:

- different platform ID;
- channel-specific title and description;
- different pack/bundle representation;
- separate price and promotion;
- separate listing state;
- city/warehouse availability;
- images and channel attributes;
- platform content validation and rejection state.

The data model must never assume SKU = listing ID or that one price applies to all channels.

## 34.4 Inventory ownership and reservations

Support multiple stock pools:

- brand-owned warehouse;
- 3PL/fulfilment centre;
- marketplace FBA/platform warehouse;
- quick-commerce platform warehouse or node;
- distributor/retailer stock if reported;
- in-transit;
- reserved/committed;
- quarantined/damaged/expired.

A channel's reported inventory may not be directly writable by BaseUnicorn. Preserve it as external stock. Calculate available-to-promise only from configured inventory policies and source freshness. Prevent the same unit being allocated to Shopify and a marketplace simultaneously.

# 35. Cross-provider workflows that demonstrate the whole product

Each workflow below is an end-to-end experience; each step can be supported by AI, deterministic code, provider API, a manual action or a human partner. The workflow must explicitly declare which.

## 35.1 New SKU: concept to first sale

1. Founder describes the product/customer/problem.
2. Validation workflow builds competitor and price evidence.
3. Founder approves opportunity and target product brief.
4. Product Specialist creates specification, ingredients/materials and BOM draft.
5. Founder/R&D professional signs off technical specification.
6. Sourcing workflow finds candidates, verifies supplier evidence and creates RFQs.
7. Supplier quotes are normalised and compared.
8. Founder approves supplier and sample budget.
9. Samples are received; feedback and lab tests are recorded.
10. Compliance workflow maps jurisdiction/category rules, labels and claims.
11. Consultant/human signs off regulated claims and final compliance pack.
12. Finance workflow models COGS, packaging, freight, tax, price and contribution by planned channel.
13. Canva workflow creates editable packaging/social/listing assets from approved brand templates.
14. GTIN/barcode is assigned through the authorised GS1 process if required.
15. Production purchase order and batch plan are prepared.
16. Founder approves commitment; provider/accounting system receives draft/approved PO as supported.
17. Quality workflow records batch tests, COA, QC and accepted quantity.
18. Canonical PIM record is marked launch-ready.
19. Channel setup workflows start: Shopify, Amazon/Flipkart and/or Q-commerce/retail onboarding.
20. Channel-specific listing content is generated and validated.
21. Store listing is published via API/portal; platform approval is recorded.
22. Initial stock is allocated by channel and location.
23. Launch campaigns and creative assets are approved.
24. First orders/platform POs are imported.
25. Fulfilment, payment/settlement and channel economics begin.
26. Daily operations workflows activate.

No stage is considered complete merely because the agent generated a document. Completion requires evidence/approval appropriate to the step.

## 35.2 New D2C order: storefront through books

1. Shopify emits a webhook or scheduled sync discovers order.
2. Shopify connector fetches authoritative order state.
3. Canonical order/lines are upserted idempotently.
4. Inventory policy reserves/allocates available stock; if a third-party OMS owns inventory, BaseUnicorn does not make a competing reservation.
5. Payment connector maps gateway payment/capture/refund to order.
6. Shipping connector creates shipment only if configured and approved; otherwise an OMS/merchant fulfilment path handles it.
7. Shipment/AWB is mapped to canonical order.
8. Tracking webhooks/sync update shipment state.
9. NDR/failed delivery event triggers classification workflow.
10. Customer support prepares a permitted reply or human escalation.
11. Delivered/RTO/return state is verified from the carrier/store.
12. Finance matches order, gateway fee, shipping charges, refund and accounting entry.
13. Business metrics update with source and formula version.

## 35.3 Amazon/Flipkart order

1. Marketplace connector syncs orders/listings/inventory under approved seller scopes.
2. Channel order is stored with marketplace IDs and fulfilment mode.
3. If marketplace fulfilment (e.g. FBA) owns shipment updates, BaseUnicorn consumes those updates and does not create a duplicate Shiprocket shipment.
4. If seller fulfilment is selected, route to the configured shipping/OMS connector.
5. Returns, cancellation, reimbursement and fee events are imported.
6. Reports/settlements are reconciled to order and accounting ledger.
7. Listing suppression, stock or price exceptions create channel-specific tasks.

## 35.4 Q-commerce PO / replenishment

Use the exact flow in §29.6. Key rule: a platform PO is a procurement/supply request, not automatically a consumer order. Recognise accepted GRN quantity and net commercial receivable separately from the platform's reported consumer sell-through.

## 35.5 Creative campaign: brief to published ad

1. Growth workflow detects a campaign need or founder creates brief.
2. Brand memory provides audience, product, approved claims, brand voice and assets.
3. Product/PIM provides current SKU facts and valid product images.
4. Compliance checks claim/copy against evidence and channel policy.
5. Canva template or human designer receives brief/data.
6. Design is created asynchronously or via manual handoff.
7. Founder/marketing approver reviews copy, layout, claims and rights.
8. Exported asset is stored with version/usage rights.
9. Meta/Google/platform campaign draft is created only if an authorised connector exists.
10. Budget/targeting/publishing requires appropriate approval.
11. Campaign delivery/spend/performance is synced.
12. Asset performance is linked to the campaign and creative variant.

## 35.6 Month-end close

1. Sync orders, refunds, payments, settlements, supplier bills, shipping costs, ads and expenses.
2. Confirm period cutoff/timezone and accounting entity.
3. Match each payout/settlement to underlying orders/fees/refunds.
4. Match bills and vendor payments to approved POs/receipts.
5. Identify missing fees, unmatched bank transactions, duplicate documents and unexplained variance.
6. Calculate operating contribution report separately from statutory P&L.
7. Prepare accountant review pack with source evidence.
8. Accountant/owner resolves exceptions in accounting system.
9. Read back posted ledger state and mark close checklist.

# 36. Workflow/action design contract

## 36.1 Every workflow definition must declare

- `key` and version.
- Business outcome.
- Trigger: founder command, schedule, event or stage/milestone.
- Required input schema and source data.
- Preconditions and data freshness thresholds.
- Required provider capabilities.
- Steps with actor type: deterministic, AI agent, external API, human/partner.
- Output/deliverable schema.
- Approval policy and risk class.
- Idempotency/dedupe key rules.
- Retry/backoff and compensation strategy.
- Verification method and source provider.
- Escalation/deadline.
- Success/failure/partial completion states.
- Analytics/outcome metrics.

## 36.2 Workflow states

Use a consistent state machine:

`draft → ready → running → waiting_for_provider | waiting_for_human | waiting_approval | verifying → completed`

Exception states:

`blocked_data`, `blocked_connection`, `blocked_permission`, `blocked_mapping`, `failed_retryable`, `failed_terminal`, `cancelled`, `expired`, `needs_reconciliation`.

A workflow can be partially complete. Preserve completed steps; do not restart external actions just because a later step fails.

## 36.3 Action risk classes

- `read`: read data; no approval if authorised.
- `draft`: create a non-operative draft; approval may be required by policy.
- `reversible_write`: update a provider value that can reliably be restored; show diff and require policy approval.
- `external_commitment`: spend money, commit inventory, send message, place order, issue PO, create shipment, publish creative/listing, schedule campaign or create accounting transaction; approval required unless a narrowly scoped policy explicitly permits it.
- `financial_or_legal`: payment, refund, bank, ledger posting, tax filing, licence, legal signature or similar; hard approval and role restrictions. Some actions should remain manual/professional-only.

An LLM never decides that a risk class is safe. Risk is defined by the tool manifest and deterministic policy.

## 36.4 External action lifecycle

1. Agent/tool proposes action with validated payload.
2. BaseUnicorn displays exact target, amount, currency, affected records, change diff and evidence.
3. Approval policy checks amount, role, autonomy, plan, provider scopes and current data freshness.
4. Approver accepts/rejects/edits within supported constraints.
5. System stores payload hash and policy version.
6. Executor sends action with idempotency key if provider supports it.
7. Provider response and external ID are recorded.
8. System reads state back from provider.
9. State is compared to intended state.
10. Workflow marks verified, needs reconciliation or failed.
11. Founder sees result and next dependency.

# 37. Data ingestion and report imports are first-class features

This is especially important for Q-commerce, retail and some accounting systems where APIs may not be public or available for every seller account.

## 37.1 Report import centre

Build `Connections → Imports` with:

- Drag/drop upload.
- Select brand, channel account, provider and report type.
- Choose report period and timezone.
- File signature/format validation.
- Column detection and mapping preview.
- Duplicate detection and import history.
- Row-level validation errors with downloadable error CSV.
- Reconciliation totals before commit.
- Preview, approve and import.
- Original file reference/hash retained with retention controls.
- Parser version and import job log.

Supported initial formats: CSV and XLSX; PDF extraction only for known report templates with explicit review. Never silently import low-confidence PDF parsing as exact finance data.

## 37.2 Saved report templates

A saved mapping consists of provider, report type, schema/version, column map, locale, number format, timezone, currency, line identity rules and validation checks. Reuse it for later periods, but warn when the source layout changes.

## 37.3 Email report intake

Only add this after secure import is working. Preferred pattern:

- Customer explicitly chooses a dedicated forwarding address or provider-supported mailbox connection.
- Narrow access to a specified folder/sender/report type.
- Do not request mailbox-wide access when forwarding is sufficient.
- Never read OTPs, login links or unrelated mail.
- Validate sender and attachment type; quarantine unknown files.
- Show exactly what was imported and allow revocation.

# 38. Integrations UX and provider capability registry

## 38.1 Provider catalogue is contextual

Don't show a list of 100 integrations at onboarding. Show relevant integrations based on:

- business country and category;
- lifecycle stage;
- channel selected;
- existing provider footprint;
- workflow the user wants to activate;
- customer plan and provider eligibility.

## 38.2 Each provider detail page

Must contain:

- What this connection unlocks.
- What data is read.
- What actions can be written.
- Required provider plan/account type.
- Required scopes/roles and why.
- Whether provider review/partner approval is required.
- Setup steps and expected owner.
- Account picker and connection health.
- Data objects supported and unsupported.
- Last sync and report period.
- Errors, reconnect action and revocation instructions.
- Manual/partner fallback.

## 38.3 Capability registry

For each provider and capability store:

- `providerKey`;
- `capabilityKey`;
- `mode` (api, mcp, partner, file, manual);
- `availability` (live, beta, gated, unavailable);
- regions and account types;
- roles/scopes required;
- read/write support;
- rate limits/quotas if known;
- source documentation URL and checked date;
- app-review/partner contract status;
- last successful verification date;
- supported object types;
- known limitations.

This lets the product accurately tell a founder: “Blinkit onboarding is guided; report sync requires a supported account/partner route” instead of “Connect Blinkit”.

# 39. Build roadmap — re-sequence around full brand creation and operation

The phases below are vertical slices. Existing repository work (engine, Shopify, cockpit and initial free tools) must be reused. This is not a request to discard working code.

## Phase A — Repository audit and product contracts

- Read existing architecture, build plan, schema and actual implementation.
- Inventory every live route, model, connector, tool, agent and workflow.
- Mark implemented, tested, demo-only, manual, planned and missing.
- Confirm current app deployment and database environments.
- Write decision log for any architecture changes.
- Build product capability registry and lifecycle definitions before adding new provider-specific screens.

Acceptance: no duplicate runtime, queue, connector framework, canonical record or conflicting source of truth.

## Phase B — Brand workspace and persistent lifecycle

- Business profile and workspace.
- Brand/product/SKU records.
- Lifecycle stages, milestones and exit gates.
- Product specifications/BOM/cost versions.
- Document/evidence vault metadata.
- Work queue, comments, approvals and activity history.
- Existing brand/kit migration and continuity.

Acceptance: one brand can start at any lifecycle stage; several SKUs can progress through different stages; all work and evidence remains linked.

## Phase C — Channel and provider foundation

- Multiple provider accounts per workspace/brand.
- Provider connection, brand binding, capability registry and scope inventory.
- External entity mapping.
- Webhook receipts, sync checkpoints and import jobs.
- Data freshness and conflict interface.
- Read-only first policy.

Acceptance: one provider account can be safely represented and mapped without forcing one connection per provider per brand; source and account identity are visible on records.

## Phase D — D2C commerce foundation

- Shopify real-store validation and complete initial sync.
- Multiple store account model where needed.
- Canonical PIM to Shopify listing mapping.
- Orders, refunds, fulfilment and inventory.
- Data reconciliation and source-of-truth policy.
- Immediate business health report after sync.

Acceptance: source totals reconcile for agreed test periods; repeat sync is idempotent; missing costs and incomplete data are surfaced.

## Phase E — First operations workflows

- Inventory replenishment.
- PO creation and supplier quote mapping.
- Shipping/NDR/RTO.
- Payment settlement reconciliation.
- Approval and post-action verification.

Acceptance: three workflows run end to end against real authorised accounts or controlled staging accounts, including failures/retries and real provider state read-back.

## Phase F — Accounting and finance system

- Zoho Books OAuth and organisation selection.
- Read-only accounting sync and mappings.
- Tally local bridge/export-import design where customer demand supports it.
- Financial document references and reconciliation.
- Operational P&L versus statutory ledger display.

Acceptance: accountant/owner can reconcile the same period in BaseUnicorn and accounting source with explainable differences; no unapproved posting.

## Phase G — Launch and brand-building system

- Product development and specification workflows.
- Supplier discovery, RFQ, sample, quality and production.
- Compliance packs and evidence.
- Canonical PIM, GTIN/barcode and packaging workflow.
- Canva creative brief/template/autofill/manual handoff.
- Launch readiness gate.

Acceptance: a new SKU can progress from product brief to a launch-ready SKU record with supplier, cost, compliance evidence, assets and channel-ready content.

## Phase H — Marketplace channels

- Amazon SP-API approval/roles and connector.
- Flipkart seller API onboarding and connector.
- FBA/FBM and marketplace fulfilment distinction.
- Listing, stock, order, return, fee and settlement workflows.

Acceptance: marketplace data is reconciled against portal reports for the agreed objects; unsupported roles and data are clearly surfaced.

## Phase I — Quick commerce

- Blinkit, Zepto and Instamart onboarding journeys.
- Document readiness pack and external onboarding link.
- Commercial terms and vendor/account state.
- Report import centre.
- Q-commerce PO, dispatch, GRN, sell-through, deduction, settlement model.
- Approved partner/API/EDI connection only after access confirmed.

Acceptance: a founder can go from “not onboarded” to “live manual reporting” in the product. A connected state is available only after a real authorised data feed is verified. Q-commerce P&L distinguishes brand sell-in from consumer sell-through.

## Phase J — Retail, distribution and ONDC partner routes

- Distributor/retailer hierarchy.
- Sales orders, schemes, invoices and receivables.
- POS/ERP/CSV import.
- ONDC seller-network-participant partner strategy.

Acceptance: primary and secondary sales remain distinct, with evidence and account mapping.

## Phase K — Growth, CRM and customer support

- Meta/Google read-only integration and app reviews.
- Canva creative to campaign asset workflow.
- CRM/support/WhatsApp provider integrations.
- Creator/affiliate workflow and rights tracking.
- Margin-aware campaign recommendations.

Acceptance: one campaign can be briefed, designed, approved, published via authorised provider, measured and evaluated with attribution caveats.

## Phase L — Multi-brand, agency and partner ecosystem

- Workspace-level provider connections with explicit brand bindings.
- Multi-brand overview and cross-brand roles.
- Agency workspaces and client boundaries.
- Partner network and service handoffs.
- Benchmarking with consent/privacy controls.

Acceptance: user with permission can manage multiple brands without data leakage, duplicate credentials or ambiguous ownership.

# 40. Product analytics and outcome metrics by lifecycle

Track each business touchpoint and its actual outcome.

| Lifecycle area | Adoption | Outcome metric | Quality guardrail |
|---|---|---|---|
| Validate | Validated ideas and evidence reviewed | Founder go/no-go decision quality proxy; time to validated brief | Source coverage and assumption disclosure |
| Product | Specifications and samples managed | Time from brief to approved spec; cost-target variance | Technical sign-off and version history |
| Source | Suppliers/RFQs/quotes | Time to qualified supplier; landed cost improvement | Verification and quote freshness |
| Compliance | Requirements and documents completed | Readiness and renewal completion | Human sign-off, current source citation |
| Brand/creative | Briefs/assets created and approved | Time to approved asset; reuse rate | Rights, claim and version checks |
| Launch | Channel readiness and listings live | Time to first live listing/sale | Listing accuracy and launch QA |
| D2C | Orders and workflows connected | Fulfilment time, conversion, contribution | Order/settlement reconciliation |
| Marketplace | Active listings and connected accounts | Net realisation, contribution, stock availability | Seller-role/scope compliance |
| Q-commerce | Live channels, PO/report ingestion | Sell-in, sell-through, fill rate, deductions, contribution | GRN/settlement evidence and correct commercial model |
| Retail/distribution | Active distributors/outlets | Primary and secondary sales, collections | Do not infer sell-through without data |
| Operations | Workflows activated | Verified tasks, stockouts avoided, NDR resolution | Duplicate/incorrect external actions |
| Finance | Reconciliation coverage | Unmatched value and close time | Ledger remains provider-authoritative |
| Growth | Campaigns/experiments | Contribution after ad spend, repeat rate | Attribution source and consent |

North Star: verified valuable business outcomes completed per active brand per week. Pair it with serious guardrails: wrong external write rate, unapproved action rate, data mismatch rate, unresolved sync incident duration, and privacy/security events.

# 41. Non-negotiable product rules

1. BaseUnicorn owns the operating context and cross-provider workflow; providers own their specialised systems and official records.
2. Every workflow must state its input source, authority, required permissions, expected output and verification source.
3. Every external account has an explicit owner, brand binding, permissions and disconnect path.
4. Never promise an API, MCP, webhook or seller data feed that has not been verified for the actual provider/account/programme.
5. A public MCP server for consumer shopping does not imply seller-side brand operations access.
6. A quick-commerce seller portal onboarding flow is not the same as an API integration.
7. Quick-commerce vendor PO/sell-in is not the same as D2C consumer orders or consumer GMV.
8. Accounting-ledger records and operational profitability models are distinct.
9. Product SKU and channel listing are distinct identities.
10. Inventory in different ownership pools is not fungible until a transfer/reservation is confirmed.
11. No unsupported browser scraping, credential harvesting, OTP capture or unapproved portal automation.
12. No LLM-only financial arithmetic, tax interpretation, source-of-truth choice or approval bypass.
13. All external writes are idempotent where possible, authorised, audited and verified by read-back.
14. Every integration has a manual or partner fallback and shows data freshness honestly.
15. A feature is not complete when an agent returns text. It is complete when the business outcome is verified.

# 42. IDE master prompt for v2 product implementation

Paste this after the coding agent has read the current repository docs. It asks for an audit and implementation plan first, not an uncontrolled code rewrite.

```text
You are the staff product engineer and architect for BaseUnicorn.

Read:
- CLAUDE.md
- docs/ARCHITECTURE.md
- docs/BUILD_PLAN.md
- docs/DECISIONS.md
- docs/BASEUNICORN_PRODUCT_AND_INTEGRATION_BLUEPRINT.md (or the repository path where this v2 document is stored)
- packages/core/prisma/schema.prisma
- the actual connector, engine, app and workflow code

Product thesis:
BaseUnicorn is the business control plane and operating base for a consumer brand. It helps a founder build, launch, operate, grow and expand the brand end to end, while specialist providers such as Shopify, Canva, Zoho Books, Tally, marketplaces, quick-commerce platforms, payment gateways and shipping providers continue to perform their specialist jobs.

Critical rules:
1. The founder experience is organised around lifecycle outcomes, not a list of AI agents.
2. BaseUnicorn owns brand memory, canonical cross-provider context, lifecycle, workflows, approvals, source-of-truth policy and business intelligence.
3. Specialist providers remain authoritative for their own records. Do not build a duplicate Shopify, Canva, accounting, marketplace, carrier or seller portal.
4. Reuse the existing Postgres queue, agent engine, approval system, connector contract, Shopify connector and canonical records. Do not create a second framework/runtime/queue.
5. Inspect the actual schema and implementation before suggesting tables or code. The specification is a product target, not proof that every feature is already implemented.
6. Never assume Blinkit, Zepto or Instamart exposes a public seller API/MCP. Implement guided onboarding, commercial tracking and CSV/report import first; add direct/partner integration only after account access and official technical documentation are confirmed.
7. Do not confuse Swiggy consumer-shopping MCP tools with Instamart seller/vendor operating data.
8. Model D2C orders, marketplace orders, quick-commerce platform purchase orders, distributor sales and retail sell-through as distinct commercial events.
9. Keep SKU identity distinct from channel listing identity. Keep sell-in distinct from sell-through and GMV distinct from brand revenue.
10. Provider connections must support multiple accounts and explicit brand bindings. Do not assume one account per provider per brand is always enough.
11. Every shared type uses Zod. Money uses integer minor units and currency. Quantities use decimal-safe values and units. Every business query is scoped by brand/workspace access.
12. Every provider write is gated by deterministic risk policy, approval where required, idempotency and post-action read-back.
13. No unsupported browser scraping, password/OTP capture or unapproved email mailbox access.
14. Label features as Live, Beta, Partner required, Report import, Manual handoff or Coming soon honestly.
15. Follow repository rules: Prisma db push only, non-production database, no secrets committed, tests/evals before marking complete.

First task (do not code yet):
A. Produce a repository gap audit against Sections 26–42.
B. Build a feature matrix with columns: feature, user outcome, existing implementation, missing work, provider dependency, data model impact, risk, priority, acceptance test.
C. Identify duplicate concepts or schema changes that can be avoided.
D. Propose the smallest vertical slice that makes one consumer brand lifecycle workflow genuinely usable end to end.
E. Break the implementation into PR-sized phases with explicit acceptance criteria and test plans.
F. Flag all provider access assumptions that require approval, partner contracts or user-account verification.
Stop after the audit and implementation plan. Wait for approval before changing code.
```

# 43. Official and implementation research references (checked 4 December 2026)

These links are the starting point for implementation and must be rechecked when building each connector. API access can depend on app review, account eligibility, seller agreement, region and product tier.

## Quick commerce

- Blinkit Seller Hub: https://seller.blinkit.com/
- Blinkit onboarding: https://seller.blinkit.com/onboarding
- Blinkit fees/commission overview: https://seller.blinkit.com/fees-commission
- Zepto brand partner portal: https://brands.zepto.co.in/
- Swiggy Instamart partner/seller onboarding: https://www.swiggy.com/instamart-partner
- Swiggy developer portal: https://developers.swiggy.com/
- Swiggy Builders Club developer/MCP programme: https://mcp.swiggy.com/builders/developers/

**Research note:** official pages above confirm seller/brand onboarding destinations. They do not by themselves establish general-purpose seller-side APIs for PO, sell-through, vendor inventory, deductions or settlement. Require the provider/approved partner to confirm the exact integration route for the customer's seller account.

## Marketplaces and network commerce

- Amazon SP-API overview: https://developer-docs.amazon/sp-api/docs/what-is-the-selling-partner-api
- Amazon SP-API roles: https://developer-docs.amazon/sp-api/docs/roles-in-the-selling-partner-api
- Amazon SP-API developer onboarding: https://developer-docs.amazon.com/sp-api/docs/onboarding-overview
- Flipkart seller API: https://seller.flipkart.com/api-docs/index.html
- Flipkart developer intro: https://flipkart.github.io/fk-api-platform-docs/docs/intro
- Flipkart listing management: https://flipkart.github.io/fk-api-platform-docs/docs/listing-management-intro
- ONDC Seller Network Participants: https://www.ondc.org/pages/seller-network-participants.html

## Commerce and operational infrastructure

- Shopify Admin API: https://shopify.dev/docs/api/admin-graphql
- Shopify webhooks: https://shopify.dev/docs/apps/build/webhooks
- Shopify webhook subscriptions: https://shopify.dev/docs/api/admin-graphql/latest/queries/webhookSubscriptions
- Shiprocket API docs: https://apidocs.shiprocket.in/
- Delhivery API docs: https://apidocs.delhivery.in/
- Razorpay API: https://razorpay.com/docs/api/

## Accounting and finance

- Zoho Books OAuth: https://www.zoho.com/books/api/v3/oauth/
- Zoho Books invoices: https://www.zoho.com/books/api/v3/invoices/
- Zoho Books bank transactions: https://www.zoho.com/books/api/v3/bank-transactions/
- TallyPrime XML integration: https://help.tallysolutions.com/xml-integration/
- TallyPrime integration prerequisites: https://help.tallysolutions.com/pre-requisites-for-integrations/

## Creative

- Canva Autofill guide: https://www.canva.dev/docs/apps/rest-apis/autofill-guide/
- Canva Autofill API reference: https://www.canva.dev/docs/apps/rest-apis/reference/autofills/
- Canva Autofill job status: https://www.canva.dev/docs/apps/rest-apis/reference/autofills/get-design-autofill-job/
- Canva plan eligibility help: https://www.canva.com/en_in/help/autofill/

## Marketing and regulatory setup

- Meta Marketing API: https://developers.facebook.com/docs/marketing-api/
- Google Ads API: https://developers.google.com/google-ads/api/docs/get-started/introduction
- FoSCoS portal: https://foscos.fssai.gov.in/
- FSSAI licensing: https://www.fssai.gov.in/business/licensing
- GS1 India barcode registration: https://www.gs1india.org/register-for-barcodes

---

# 44. Final definition of the BaseUnicorn product

A founder should be able to enter BaseUnicorn with only an idea or with an already operating brand. The product should help them structure the business, develop products, maintain brand and product information, source and manufacture, organise compliance, publish across channels, operate orders/inventory/fulfilment, manage customers, coordinate marketing, reconcile financial performance and expand into new channels or markets.

The founder should not have to abandon the tools that already run the business. BaseUnicorn should connect them, understand the relationships between them, guide the work that happens outside software, coordinate AI and human execution, and maintain the business's memory and audit trail.

**The product is not “34 agents for a brand.” The product is “the base on which a consumer brand is built and operated.”**
