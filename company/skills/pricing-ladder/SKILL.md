---
name: "pricing-ladder"
description: "Design the price ladder across pack sizes, bundles and subscriptions so each step raises AOV without killing conversion or breaching the margin floor."
status: "ready"
reviewed_by: "pending — Varun to confirm thresholds"
packs: [global-packaged-goods]
source: "adapted from coreyhaines31/marketingskills (MIT) — pricing, offers"
approval: "required before any price, MRP, bundle or subscription discount changes"
---

# Pricing ladder

## When to use
- Before launch (after `cost-to-mrp`), and when adding a pack size, bundle or subscription
- Quarterly review, or when AOV is below free-shipping threshold for more than 50% of orders

## Inputs
- Landed cost and contribution margin per SKU per channel (`cost-to-mrp`, `channel-margin-model`)
- Competitor price per unit (per gram, per serving, per wash) from `competitor-teardown`, dated
- Shipping cost curve (cost per order by weight) and the free-shipping threshold
- Customer research: what they compare against, and what they say "expensive" means

## Steps
1. Anchor on value, not cost. Price sits between the next-best alternative (floor for differentiation) and perceived value (ceiling). Cost is a floor, never the basis.
2. Build 3 rungs (good / better / best):

   | Rung | Typical form | Job | Rule |
   |---|---|---|---|
   | Entry | Single unit or trial pack | Lower the first-purchase risk | Margin may be thin, never negative after shipping |
   | Core | 1-month or standard pack | Most orders land here | Full target margin |
   | Value | 2–3 pack, bundle or subscription | Raise AOV and lock in repeat | Price per unit 10–20% below core |

3. Set the free-shipping threshold 10–20% above the core rung's price so one add-on clears it.
4. Subscription: 10–15% below one-time price, skip/pause in one click, never cheaper per unit than the value rung's best case.
5. Check every rung against the margin floor per channel (marketplace fees and quick-commerce margins differ; see `channel-margin-model`).
6. Run a Van Westendorp survey (4 questions: too cheap, a bargain, getting expensive, too expensive) with 100+ target customers before launch if the price point is new to the category.
7. Present the ladder with per-unit prices and contribution margin per rung per channel.

## Decision rules
- Contribution margin after shipping and payment fees ≥ the guardrail in `contribution-margin-guardrails` on core and value rungs.
- Per-unit price must fall as pack size rises, or customers notice and lose trust.
- Avoid the cheap-entry trap: raising a price later is much harder than starting higher. If unsure, launch at the higher candidate and test down.
- Discount-acquired customers repeat less; prefer a bundle or gift over a % discount.
- No fake reference prices or permanent "sale" strike-throughs; follow the pack's pricing-display rules (MRP, unit price).

## Output
- Ladder table: rung, contents, price, per-unit price, CM per channel, role; and a one-paragraph rationale

## Approval
Request text: "Set prices: <rung → price>. CM per channel <table>. Free-shipping threshold <x>. Approve?"
Never self-approve. Wait for the board, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Per-unit price falls with size
- [ ] Every rung above the margin floor on every channel it sells on
- [ ] Competitor prices dated
- [ ] Pack price-display rules checked

## References
- coreyhaines31/marketingskills `pricing` and `offers` skills (MIT) — 2026-12

_Used by: pricing-analyst_
