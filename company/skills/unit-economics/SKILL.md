---
name: Unit economics
slug: unit-economics
description: Compute true per-order and per-customer economics from real data every week, so growth spend is decided on contribution margin and payback, not revenue.
status: ready
packs:
  - global-packaged-goods
tools:
  - record_decision
  - record_kpis
approval: none to compute; required before changing budgets or prices based on it
source: original
reviewed_by: pending — Varun to confirm thresholds
---

# Unit economics

## When to use
- Every Monday for the previous week
- Before any budget increase above the approval threshold
- When a channel's CM2 drops more than 3 points week on week

## Inputs
- Orders and refunds (Shopify MCP), payouts and fees (Razorpay MCP, marketplace settlement reports)
- Ad spend by campaign (Meta Ads, Google Ads MCP)
- Shipping invoices and RTO/NDR outcomes (aggregator)
- Landed cost per SKU from brand-graph (cost-to-mrp)
- Cohort repeat data from cohort-ltv

## Steps
1. Build the order waterfall: gross sales → discounts → returns/RTO → net sales → COGS (landed) → shipping & packaging → payment fees → CM1 → marketing → CM2 → fixed costs → EBITDA.
2. Compute per order: AOV, CM1/order, CM2/order. Compute per new customer: blended CAC = new-customer ad spend ÷ new customers.
3. Payback: months until cumulative CM1 per customer ≥ CAC, using cohort repeat curves.
4. Split by channel and by payment mode (COD vs prepaid) — COD orders carry RTO cost and usually lower CM.
5. Flag the three biggest leaks in ₹ terms (e.g. RTO ₹1.2L, discounting ₹80k, a loss-making campaign ₹45k).

## Decision rules (starting points — tune weekly)
- CM2 < 0 on a channel for 2 consecutive weeks → recommend pausing scale spend there.
- First-order CM1 must cover at least 60% of CAC, otherwise growth depends entirely on repeat — check cohort-ltv before scaling.
- Payback > 6 months on D2C with < ₹50 lakh in the bank → cap acquisition spend at current level.
- RTO cost > 4% of net sales → hand off to in-ndr-rto-recovery and in-cod-to-prepaid.

## Output
A one-page weekly unit-economics note (waterfall, per-channel CM, CAC, payback, top 3 leaks with ₹ impact) posted to the task and stored via brand-graph `record_kpis`.

## Approval
Request text: "Based on last week's unit economics, change <budget/price/rule> from <a> to <b>. Expected impact: <₹/week>. Approve?"
Never self-approve. Wait for the board's decision, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Ties to payouts within 1%
- [ ] COD/RTO costs included
- [ ] Every number has its data source and date range
- [ ] Nothing irreversible done without approval

_Used by: finance-lead_
