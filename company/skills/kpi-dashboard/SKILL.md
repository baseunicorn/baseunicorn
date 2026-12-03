---
name: "kpi-dashboard"
description: "Maintain one KPI dashboard with a single written definition per metric, refreshed daily and reviewed weekly, so every team argues about decisions, not numbers."
status: "ready"
reviewed_by: "pending — Varun to confirm thresholds"
packs: [global-packaged-goods]
source: "adapted from coreyhaines31/marketingskills (MIT) — analytics"
approval: "none (read-only reporting)"
---

# KPI dashboard

## When to use
- Daily refresh (feeds `morning-brief`), weekly review (feeds `weekly-plan`), monthly close

## Inputs
- Store orders and refunds, payment-gateway settlements, ad spend by platform, shipping status (delivered, RTO, returned), inventory
- `brand-graph.get_kpis` history

## Steps
1. Track for decisions. For every KPI write: the decision it informs, the owner, the formula, the source, and the alert threshold. If no decision uses it, drop it.
2. Core set (keep to ~12):

   | KPI | Formula | Owner |
   |---|---|---|
   | Net revenue | Gross − discounts − refunds − cancellations | finance-lead |
   | Delivered orders | Orders with delivered status | ops-lead |
   | AOV | Net revenue ÷ delivered orders | commerce-lead |
   | Contribution margin (CM2) | Net revenue − COGS − shipping − payment fees − returns cost | finance-lead |
   | Ad spend | All paid media | growth-lead |
   | Blended CAC | Ad spend ÷ new customers | growth-lead |
   | MER | Net revenue ÷ ad spend | growth-lead |
   | Repeat rate (90 d) | Customers with 2+ orders in 90 d ÷ customers | retention-marketer |
   | Return/RTO rate | Returned or RTO orders ÷ shipped | ops-lead |
   | Stock cover | Units on hand ÷ avg daily units sold (28 d) | inventory-planner |
   | Cash on hand | Bank + gateway balances due | finance-lead |
   | Open approvals | Pending board approvals | chief-of-staff |

3. Name events and fields consistently (object_action: `order_delivered`, `checkout_started`); keep a definitions doc.
4. Daily: refresh, compute, flag any KPI past its alert threshold.
5. Weekly: `brand-graph.record_kpis` with the week's values; write 3 lines: what moved, why (evidence), what we'll do.
6. Compute, don't eyeball: percentages from raw counts, same observation windows when comparing (week vs week, not week vs 9 days).

## Decision rules
- One definition per KPI; changing a definition needs a dated note and back-filled history.
- Revenue is reported net of refunds and RTO; never gross alone.
- When a number looks surprising, check the data pipeline before explaining the business.
- Alert defaults: CM2 % drops 5 pts week on week; blended CAC +25%; stock cover < lead time + 14 days; RTO > pack threshold.

## Output
- Dashboard (store, sheet or BI tool), definitions doc, weekly KPI record and 3-line note

## Approval
None. Reporting only. Actions it triggers go through their own skills.

## Quality checklist
- [ ] Every KPI has formula, source, owner, threshold
- [ ] Same windows compared
- [ ] Weekly values recorded in brand-graph
- [ ] Definitions doc current

## References
- coreyhaines31/marketingskills `analytics` skill (MIT) — 2026-12

_Used by: data-analyst_
