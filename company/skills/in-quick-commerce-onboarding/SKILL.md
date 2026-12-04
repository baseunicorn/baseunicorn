---
name: Quick commerce onboarding (India)
slug: in-quick-commerce-onboarding
description: Get a product listed and selling profitably on Indian quick-commerce apps (Blinkit, Zepto, Swiggy Instamart, BB Now) without burning margin on visibility.
status: ready
packs:
  - in-food-supplements
tools:
  - record_decision
approval: required before signing terms, committing inventory or spending on platform ads
source: original
reviewed_by: pending — Varun to confirm thresholds
---

# Quick commerce onboarding (India)

## When to use
- After D2C/marketplace shows repeat demand (rule of thumb: 300+ orders/month in target cities)
- A distributor or platform category manager reaches out

## Inputs
- Cost-to-MRP with quick-commerce CM2
- Brand assets: catalog images, FSSAI licence, GST, trademark status, barcodes (GS1)
- Target cities and dark-store clusters

## Steps
1. Check fit: impulse or top-up purchase, price point that works at ~MRP, compact and sturdy pack, shelf life ≥ 9 months (platforms reject short-dated inward stock).
2. Choose the route: direct seller onboarding vs via an aggregator/distributor (adds ~5–10% margin but handles POs, inwarding and claims).
3. Prepare the catalog: GS1 barcodes, 6+ images incl. back-of-pack and nutrition, exact net quantity, MRP, shelf life, case size, HSN and GST.
4. Negotiate terms: platform margin (25–35% typical), payment terms, visibility/listing fees, shortage and expiry claims process, return policy for near-expiry.
5. Plan launch: 1–2 cities, 30–60 dark stores, initial PO sizing from demand-forecast, sampling or in-app ads with a hard budget cap.
6. Hand ongoing PO and payout reconciliation to in-quick-commerce-po-recon.

## Decision rules (starting points — tune weekly)
- CM2 after platform margin and ads below 5% → launch only as a capped visibility play or skip.
- Sell-through below 1 unit/store/week after 6 weeks → stop expansion, fix listing/price/visibility.
- Fill-rate on POs below 90% hurts ranking — don't accept POs you can't fill.
- Never accept terms where expiry and damage claims are open-ended; insist on a claims window and evidence.

## Output
Onboarding plan, signed-off term sheet summary, catalog file and launch tracker in brand-graph; weekly sell-through report.

## Approval
Request text: "Sign <platform> terms: margin <x>%, payment <d> days, launch <cities>/<stores> with first PO <units>. Visibility budget cap <₹>. Approve?"
Never self-approve. Wait for the board's decision, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Shelf life meets inward norms
- [ ] GS1 barcodes registered
- [ ] Claims process written into terms
- [ ] Nothing irreversible done without approval

_Used by: marketplace-manager_
