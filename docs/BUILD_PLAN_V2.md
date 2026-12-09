# BaseUnicorn — Build Plan v2

> **Until 28 Dec 2026 the phase order is replaced by `docs/LAUNCH_SPRINT.md`** (WhatsApp-first launch sprint). This file still holds each workflow's detail and the post-launch phases.

Order of work after v1 Phases 0–5 (merged). The product is the workflow catalogue in `docs/WORKFLOWS.md` (W01…W24); each phase below ships connectors only together with the workflows that need them. Reasons: `docs/STRATEGY_REVIEW.md` §8. Spec sections are read by line range from `docs/spec/INDEX.md`.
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
- [x] `docs/WORKFLOWS.md` (researched catalogue) + `workflow-catalog.ts` (Run Pack v1 definitions, tested)

## V2-0b — Ship v1 publicly · branch `v1/ship`
Do old BUILD_PLAN Phase 7 **without the desktop items** (pending decision D-V2-1).
- [x] Golden evals from ARCHITECTURE §12: `pnpm eval` built (6 evals, real models, results to `packages/engine/evals/results.md`)
- [x] Full `pnpm eval` at 6/6 twice in a row ($0.37 and $0.27 per run, Sonnet + Haiku), history in `packages/engine/evals/results.md`
- [x] Security pass ARCHITECTURE §13 (SSRF guard, per-IP limits on model-backed endpoints; rest verified, see DECISIONS)
- [x] One image runs `web` or `engine`; engine in self-host Compose; Fly config + `docs/DEPLOY.md`
- [x] Web on Vercel at baseunicorn.com, Neon Postgres, engine as a queue drain inside Vercel (no Fly; DECISIONS 2026-12-04/05); schema applied on every production build; live smoke of the demo path passed 2026-12-05
- [x] README rewrite for founders and contributors
- [ ] Tag v1.0.0, release notes, good-first-issues from `docs/launch/GOOD_FIRST_ISSUES.md` (publish on Varun's go)

Acceptance: evals pass at a recorded cost; clean-machine self-host works from README only; production smoke of the demo path.
```
Phase V2-0b from docs/BUILD_PLAN_V2.md on branch v1/ship: do old Phase 7 from docs/BUILD_PLAN.md, skipping every desktop item. Stop and report with eval pass rate, cost and a go/no-go list.
```

## V2-1 — The truth layer · branch `v2/truth`
Spec: §6.2–6.3 `492,558p`, §10.3–10.4 `983,1073p`, §12 `1195,1286p`, §15 `1589,1643p`.
- [x] `CostComponent` model (brandId, skuOrVariant, kind: cogs|packaging|inbound_freight|other, amountMinor, currency, effectiveFrom/To, source, confidence) + onboarding cost step + CSV import
- [x] `BrandDataPolicy` stored on Brand (validated by `core/data-policy.ts`); conflicts create a reconciliation Task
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

## V2-2 — Workflow runner + first value on Shopify alone · branch `v2/runner`
Spec: §36 `3596,3651p`. Workflows: **W01 morning brief, W10 daily true P&L**.
- [ ] `WorkflowRun` model + runner on `core/workflow.ts` and `core/workflow-catalog.ts` (steps reuse Task/Run/Approval; no parallel task table)
- [ ] `OutcomeLedger` (brandId, workflowKey, runId, valueMethod, valueMinor, currency, status: estimated|verified, evidence)
- [ ] Workflows screen: each Run Pack workflow with status (needs connection / manual / on), autonomy level, last runs, outcomes
- [ ] W10 daily P&L snapshot per SKU/channel with provenance; W01 brief v2 built from snapshots, with status chips
- [ ] Dogfood: connect Unbrand's Shopify; start the weekly "founder ops hours" self-report

Acceptance: a workflow missing a capability shows "Needs connection" and runs nothing external; a run survives a worker restart mid-step; W10 matches hand-calculated fixtures; W01 renders only snapshot numbers.
```
Phase V2-2 from docs/BUILD_PLAN_V2.md on branch v2/runner. Build WorkflowRun + OutcomeLedger + the Workflows screen, then W01 and W10 from docs/WORKFLOWS.md using the definitions in core/workflow-catalog.ts. Stop and report.
```

## V2-3 — Shiprocket + the RTO/COD workflows · branch `v2/shipping`
Spec: §8.2 `629,672p`, §14.2 `1434,1476p`. Workflows: **W02 COD risk, W03 NDR recovery, W04 stuck orders, W07 weight disputes, W09 COD remittance**.
- [ ] Shiprocket connector (read first): shipments, AWB, tracking, NDR, invoices/wallet, COD remittance; webhook token check via the inbox; reconciliation polling
- [ ] Canonical shipment states; per-pincode and per-customer RTO history tables
- [ ] W02 deterministic COD risk score (pincode RTO, customer RTO, value, address checks) with thresholds per brand
- [ ] W03 NDR code map → actions; `shiprocket.ndr_action` behind approval + action ledger + read-back
- [ ] W07 declared vs charged weight with tolerance; dispute pack; W09 delivered-COD vs remitted matching
- [ ] Customer messages are drafts with a copy button until V2-4 adds a messaging provider

Acceptance: duplicate/out-of-order scan fixtures safe; every NDR creates exactly one task; W07 and W09 match fixtures to the rupee; no action without approval.
```
Phase V2-3 from docs/BUILD_PLAN_V2.md on branch v2/shipping. Shiprocket connector (packages/connectors/CLAUDE.md checklist) and workflows W02, W03, W04, W07, W09. Stop and report.
```

## V2-4 — Razorpay + messaging · branch `v2/payments`
Spec: §8.5 `747,779p`, §14.3 `1477,1516p`. Workflows: **W08 gateway reconciliation, W05 WISMO + support drafts**; switches W02/W03 messages from copy to send.
- [ ] Razorpay connector, read-only: payments, refunds, settlements; webhook HMAC on raw bytes via the inbox
- [ ] W08 matching (references first, amount/time as support) with confidence and an exception queue; never double-count order + payment
- [ ] Messaging connector for one WhatsApp Business provider chosen in D-V2-6: approved templates, consent and opt-out stored, send only via action ledger
- [ ] W05: lookup → draft → send with approval; proactive delay notice when ETA slips

Acceptance: partial/multiple refund and shortfall fixtures; no message to a customer without consent + approval (until autonomy is raised); every send has a provider receipt.

## V2-5 — Zoho Books + replenishment + month-end · branch `v2/books`
Spec: §8.4 `698,746p`, §14.1 `1388,1433p`, §14.4 `1517,1529p`. Workflows: **W14 replenishment, W12 month-end close**.
- [ ] Zoho Books OAuth (data-centre host, `.in` for India), organisation picker, read sync, mappings (vendors, items, accounts, taxes)
- [ ] W14 deterministic reorder (velocity, lead time, MOQ, open POs, cash) → Zoho PO draft via action ledger + read-back; PDF fallback
- [ ] W12 close pack: sales, refunds, fees, COD, shipping, ad spend, payouts reconciled; draft entries; exception list for the CA; Tally-importable CSV

Acceptance: missing cost or lead time → asks, never guesses; duplicate trigger → one PO; Zoho read-back matches; nothing posted without approval.

## V2-6 — Meta Ads read-only + margin watch · branch `v2/ads`
Spec: §8.7 `821,844p`, §14.6 `1554,1569p`. Workflow: **W17 spend vs margin**.
- [ ] Meta connector, `ads_read` only: campaigns, ad sets, ads, daily insights with attribution window and currency
- [ ] W17: spend on out-of-stock or negative-CM3 SKUs, fatigue signals (frequency, CTR, CPA trend) → proposal + Ads Manager checklist (no writes)

Acceptance: platform-attributed revenue never shown as first-party revenue; proposal cites spend, margin and stock with timestamps.

## V2-7 — One cockpit · branch `v2/cockpit`
Spec: §5 `377,491p`, §32 `3196,3350p`, §33 `3351,3407p`.
- [ ] Today v2: freshness strip, trust score, money leaks found this week, approvals, workflow outcomes
- [ ] Connections control centre with honest labels from `core/integrations.ts`; progressive onboarding for a live brand (connect → costs → policy → turn on workflows)
- [ ] Weekly review (W24) and outcome ledger view: hours saved and ₹ recovered per workflow

Acceptance: Unbrand runs a full week on Run Pack v1; ops hours and ₹ outcomes recorded. **Release gate for Run Pack v1 public launch.**

## V2-8 — Wave 2: channels and the rest of the catalogue · branch `v2/wave2`
Spec: §28–29 `2745,3015p`, §37 `3652,3688p`.
- [ ] Channel accounts and listings; report import centre; Blinkit/Zepto/Instamart and Amazon settlement parsers; **W21 recovery**, W22 stock health
- [ ] W06, W11, W13, W15, W16, W18, W19, W20, W23 in the order Unbrand's ops log ranks them
- [ ] Free tool: quick-commerce margin check (upload a report, no login)

## V2-9 — Build journey and lifecycle · branch `v2/journey`
Spec: §4 `206,376p`, §14.7 `1570,1588p`.
- [ ] Lifecycle stages from `core/lifecycle.ts`; Journey screen; idea-stage onboarding feeding the same brand record
- [ ] Spec versions, claims evidence, PIM completeness, Canva manual handoff, Shopify draft product, launch gate

## V2-10 — Scale and ship · branch `v2/ship`
- [ ] Workflow evals in `pnpm eval`; Playwright smoke of the Run Pack path
- [ ] Postgres row-level security on brand-owned tables (cloud)
- [ ] Billing on `core/plans.ts` + `UsageLedger` (Razorpay Subscriptions, INR + international cards; moved to LAUNCH_SPRINT S12. Stripe dropped while invite-only in India)
- [ ] SLO dashboard from `docs/TECH_STACK.md` §3

## Later (only with a real reason)
Google Ads read-only · Amazon SP-API (apply now) · Flipkart API · Delhivery direct · Canva Autofill · ad write actions · desktop app · multi-brand/agency · retail/distributor · ONDC · export.
