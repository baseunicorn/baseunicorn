# BaseUnicorn — Build Plan v2

Order of work after v1 Phases 0–5 (merged). Reasons for this order: `docs/STRATEGY_REVIEW.md`. Spec sections are read by line range from `docs/spec/INDEX.md`.
**One phase per Claude Code session.** Start each with the kickoff prompt, then the phase prompt. Stop at the phase's acceptance check and report.

## Kickoff prompt (start of every session)
```
Read IDEA.md, CLAUDE.md, and the current phase in docs/BUILD_PLAN_V2.md only. Run `tail -40 docs/DECISIONS.md`.
Read spec sections only by line range from docs/spec/INDEX.md, and ARCHITECTURE.md sections only when the phase names them.
Restate the phase goal and acceptance check in 3 lines, list the files you expect to touch, then wait for "go".
```

## Report format (end of every phase, keep it under 40 lines)
Files changed · schema changes · provider scopes used · checks run (typecheck/lint/test/build/content:check) with results · real-provider checks done · known limits · rollback (which branch/commit to revert) · open questions for Varun.

---

## V2-0 — Foundation docs and contracts · branch `v2/foundation` ✅ (this PR)
- [x] `IDEA.md`, slim `CLAUDE.md`, nested `CLAUDE.md` per package, `.claude/settings.json` read-deny list
- [x] `docs/spec/SPEC_v2.md` + `INDEX.md`; `STRATEGY_REVIEW.md`, `TECH_STACK.md`, this plan
- [x] Superseded docs moved to `docs/archive/`
- [x] Core contracts with tests: `provenance.ts`, `data-policy.ts`, `channels.ts`, `integrations.ts`, `lifecycle.ts`, `workflow.ts`

## V2-0b — Ship v1 publicly · branch `v1/ship`
Do old BUILD_PLAN Phase 7 **without the desktop items** (pending decision D-V2-1).
- [ ] Golden evals from ARCHITECTURE §12 (`pnpm eval`)
- [ ] Security pass ARCHITECTURE §13
- [ ] Engine worker deployed (Railway/Fly) on Neon; web on Vercel at baseunicorn.com
- [ ] README rewrite for founders and contributors; tag v1.0.0; good-first-issues

Acceptance: evals pass at a recorded cost; clean-machine self-host works from README only; production smoke of the demo path.
```
Phase V2-0b from docs/BUILD_PLAN_V2.md on branch v1/ship: do old Phase 7 from docs/BUILD_PLAN.md, skipping every desktop item. Stop and report with eval pass rate, cost and a go/no-go list.
```

## V2-1 — The truth layer · branch `v2/truth`
Spec: §6.2–6.3 `492,558p`, §10.3–10.4 `983,1073p`, §12 `1195,1286p`, §15 `1589,1643p`.
- [ ] `CostComponent` model (brandId, skuOrVariant, kind: cogs|packaging|inbound_freight|other, amountMinor, currency, effectiveFrom/To, source, confidence) + onboarding cost step + CSV import
- [ ] `BrandDataPolicy` stored on Brand (validated by `core/data-policy.ts`); conflicts create a reconciliation Task
- [ ] Ops metrics return `{ value, status, inputs[], formulaVersion, asOf }` using `core/provenance.ts`; UI shows the status chip and "why"
- [ ] Trust score per brand (share of key metrics verified + fresh); autonomy above `ask` only when trust ≥ threshold
- [ ] `Integration`: add `externalAccountId`, `displayName`, `region`, `capabilities`, `errorCode`; unique `[brandId, key, externalAccountId]`
- [ ] `WebhookReceipt` inbox (verify → persist + enqueue in one transaction → ack); Shopify webhooks moved onto it
- [ ] `ConnectorActionExecution` ledger with `actionIdempotencyKey`, payload hash, `unknown_outcome` → reconcile before retry; existing Shopify actions go through it with read-back
- [ ] Brand-level "pause all external writes" switch, enforced in the engine
- [ ] `UsageLedger` rows for every sync and model call (cost per brand)
- [ ] Sentry in web and engine
- [ ] Real Shopify dev store: OAuth, full + incremental sync, compare 30-day totals with Shopify Admin, write the comparison to `docs/verification/shopify.md`

Acceptance: duplicate and out-of-order webhook fixtures are safe; a timed-out write is reconciled, not retried blind; a metric with a missing cost shows `estimated` with the reason; trust score test passes; health report ready < 10 min after connect on the demo store; real-store comparison documented.
```
Phase V2-1 from docs/BUILD_PLAN_V2.md on branch v2/truth. Build the truth layer listed there, extending existing models and the connector contract (no second framework). Use core/provenance.ts and core/data-policy.ts. Write the webhook, idempotency and provenance tests first. Stop after the acceptance check and report.
```

## V2-2 — Channels and report import · branch `v2/channels`
Spec: §28 `2745,2802p`, §29 `2803,3015p`, §34 `3408,3503p`, §37 `3652,3688p`, §38 `3689,3738p`.
- [ ] `ChannelAccount` (channelType, commercialModel from `core/channels.ts`, vendor/seller code, terms) + `ChannelCommercialTerm` (effective-dated)
- [ ] `ChannelListing` (SKU ↔ platform item ID, never assume SKU = listing)
- [ ] `ChannelReportImport` + Import Centre UI (upload → detect → map columns → validate rows → preview totals → commit; saved templates; file hash; parser version)
- [ ] Q-com models: `ChannelPurchaseOrder`, `GoodsReceipt`, `ChannelInventorySnapshot`, `ChannelSellThroughReport`, `ChannelDeduction`, `ChannelSettlement` (lines as needed)
- [ ] Parsers with fixtures (Varun supplies anonymised exports): Blinkit first, then Zepto, Instamart; Amazon settlement report
- [ ] Q-com P&L: sell-in, accepted GRN, deductions, net receivable, CM — sell-through shown as a separate series
- [ ] Q-com onboarding tracker (§29.3 steps 1–7, states §29.7); "Start platform onboarding", never "Connect"
- [ ] Free tool `/tools/quick-commerce-margin-check` (no login, upload → margin report, shareable result)
- [ ] Connections page reads `core/integrations.ts` registry for honest labels

Acceptance: importing the same report twice changes nothing; a changed column layout is caught with a clear message; q-com P&L reconciles to the fixture's statement totals; no screen labels a report-import channel "Connected".
```
Phase V2-2 from docs/BUILD_PLAN_V2.md on branch v2/channels. Build channel accounts, listings, the report import centre and the q-com data model and P&L, using core/channels.ts and core/integrations.ts. Parsers are tested against fixtures in packages/core/test/fixtures/reports/. Stop and report.
```

## V2-3 — Workflow A: replenishment + outcome ledger · branch `v2/replenish`
Spec: §14.1 `1388,1433p`, §36 `3596,3651p`.
- [ ] `WorkflowRun` model + runner using `core/workflow.ts` (steps reuse Task/Run; no parallel task table)
- [ ] Deterministic stock cover across pools (own warehouse, q-com held, in transit); MOQ rounding; open-PO check; cash need
- [ ] Proposal + approval card (exact payload, assumptions, "do nothing" option); approval invalidated if payload hash changes
- [ ] PO as draft + PDF/CSV export (manual handoff label); verified when supplier confirmation is recorded
- [ ] `OutcomeLedger` rows with `valueMethod`, `valueMinor`, `status: estimated|verified`

Acceptance: tests for low stock, stock in transit, expired quote, missing cost (no recommendation, asks for input), duplicate trigger (one PO), approval payload mutation (re-approval).
```
Phase V2-3 from docs/BUILD_PLAN_V2.md on branch v2/replenish. Build WorkflowRun on core/workflow.ts and Workflow A end to end on the demo brand, including q-com held stock from V2-2. The LLM may explain the proposal; quantities come from deterministic code only. Stop and report.
```

## V2-4 — Razorpay + settlement reconciliation · branch `v2/payments`
Spec: §8.5 `747,779p`, §14.3 `1477,1516p`.
- [ ] Razorpay connector, read-only: payments, refunds, settlements; webhook HMAC on raw bytes via the inbox
- [ ] Deterministic matching (references first; amount/time only as support) with confidence; exceptions queue
- [ ] Never double-count Shopify order + gateway payment; authorised ≠ captured

Acceptance: fixtures for partial/multiple refunds, settlement shortfall, unmatched capture; match rate and unresolved value shown.
```
Phase V2-4 from docs/BUILD_PLAN_V2.md on branch v2/payments. Read-only Razorpay connector and Workflow C reconciliation. Stop and report.
```

## V2-5 — Shiprocket + order → delivery, NDR/RTO · branch `v2/shipping`
Spec: §8.2 `629,672p`, §14.2 `1434,1476p`.
- [ ] Shiprocket connector: auth, shipments/AWB/tracking, webhook token check via inbox, reconciliation polling
- [ ] Canonical shipment state map; NDR → one task per shipment event; RTO by courier/pincode/payment mode
- [ ] Customer message drafts only; sending requires consent + approval + a messaging connector (manual copy otherwise)
- [ ] Shipment create action behind approval and the action ledger (one active route per order)

Acceptance: duplicate/out-of-order tracking fixtures safe; shipment create idempotent; NDR queue correct on fixtures.
```
Phase V2-5 from docs/BUILD_PLAN_V2.md on branch v2/shipping. Shiprocket connector and Workflow B. Stop and report.
```

## V2-6 — Lifecycle-first UX · branch `v2/journey`
Spec: §4 `206,376p`, §32 `3196,3350p`, §33 `3351,3407p`.
- [ ] Stages from `core/lifecycle.ts` (content-defined); `BrandStage`, `Milestone` with evidence; progress computed, never typed
- [ ] Per-SKU stage where product development differs
- [ ] Navigation per §32.1, collapsed by stage; Today v2 per §32.2 with freshness strip and trust score
- [ ] Progressive onboarding for idea and live brands (§33); Connections control centre (§5.7, §38.2)

Acceptance: idea brand starts at Validate; live brand starts at Operate; a stage can be reopened; progress test from milestones.

## V2-7 — Zoho Books read-only + month-end close · branch `v2/accounting`
Spec: §8.4 `698,746p`, §14.4 `1517,1529p`, §31.4.
- [ ] OAuth with data-centre host (`.in`), organisation picker, mappings, read-only sync; Tally-importable CSV export
- [ ] Close checklist and accountant review pack; operating P&L shown separately from the ledger

## V2-8 — Launch journey · branch `v2/launch`
Spec: §4.4–4.6, §14.7 `1570,1588p`, §27.7.
- [ ] Spec versions, BOM, claims evidence (reuse Sku, Claim, LabelCheck, Asset); PIM completeness by channel
- [ ] Canva manual handoff (brief + upload back); Shopify draft product from approved data; launch gate

## V2-9 — Scale and ship v2 · branch `v2/ship`
- [ ] Workflow evals (§17.4 list) in `pnpm eval`; Playwright smoke of the demo path
- [ ] Postgres row-level security on brand-owned tables in cloud mode
- [ ] Billing: Stripe (global) + Razorpay subscriptions on `core/plans.ts` entitlements and `UsageLedger`
- [ ] SLO dashboard from `docs/TECH_STACK.md` §3 signals

## Later (only with a paying-customer reason)
Meta/Google Ads read-only · Amazon SP-API (apply now) · Flipkart API · Delhivery direct · Canva Autofill · desktop app · multi-brand bindings and agency views · retail/distributor · ONDC partner · export.
