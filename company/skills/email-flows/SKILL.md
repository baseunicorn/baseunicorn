---
name: "email-flows"
description: "Build lifecycle email flows (welcome, abandoned cart, post-purchase, replenishment, win-back) timed to how fast customers use up the product."
status: "ready"
reviewed_by: "pending — Varun to confirm thresholds"
packs: [global-packaged-goods]
source: "adapted from coreyhaines31/marketingskills (MIT) — emails"
approval: "required before publishing or switching on any flow, and before any discount code goes live"
---

# Email flows

## When to use
- Store launch (welcome, cart, post-purchase are day-one flows; nothing else ships first)
- Flow revenue share under 20% of email revenue after 90 days, or repeat rate below plan
- A new SKU with a different consumption cycle (needs its own replenishment timing)

## Inputs
- Order history: days between 1st and 2nd order per SKU (median and 75th percentile) from `brand-graph.get_kpis`
- Pack size and daily dose/usage → days of supply (e.g. 60 capsules at 2/day = 30 days)
- Consent status per contact (only opted-in contacts get marketing flows; follow the active pack's consent rules)
- Margin per SKU (`cost-to-mrp`) to cap any incentive
- Top 20 review phrases (`reviews-and-ugc`) for copy

## Steps
1. Build the five core flows, in this order:

   | Flow | Trigger | Emails | Timing | Job |
   |---|---|---|---|---|
   | Welcome | Opt-in, no order | 3 | 0 h, +2 d, +5 d | Why this product, proof, first-order reason |
   | Abandoned checkout | Checkout started, no order | 3 | +1 h, +24 h, +72 h | Remove the objection, then remind |
   | Post-purchase | First order | 3 | ship day, delivery +3 d, delivery +10 d | How to use, what to expect, review ask |
   | Replenishment | Order of a consumable | 2 | supply days −7, supply days −2 | Reorder before they run out |
   | Win-back | No order for 2× median reorder gap | 3 | day 0, +7 d, +14 d | Ask why, remind, last offer |

2. Compute replenishment timing per SKU from real data once 50+ repeat orders exist; before that use days of supply.
3. Write each email with one job and one call to action. Subject ≤ 45 characters; preview text adds information, never repeats the subject.
4. Pull objections from support tickets and review complaints into the abandoned-checkout copy (delivery time, taste, side effects, returns).
5. Run `compliance-engine.check_claims` on every email body before asking for approval.
6. A/B one variable per flow at a time (subject line first). Call a winner only after 1,000 recipients per arm or 4 weeks.
7. Review flow metrics monthly and log changes with `brand-graph.record_decision`.

## Decision rules
- No discount in email 1 of any flow. Abandoned-checkout incentive only in email 3, capped at 50% of the SKU's contribution margin per order.
- Win-back offer only if the customer bought at full price before; discount-first buyers get a content reminder, not another code.
- Suppress marketing flows for 14 days after a complaint, refund or failed delivery.
- Pause a flow if unsubscribe > 0.8% or spam complaints > 0.1% per send.
- Benchmarks to beat (starting points, tune to your list): welcome open ≥ 45%, abandoned-checkout recovery ≥ 5% of carts, replenishment conversion ≥ 8%.

## Output
- Flow map (table above, filled in per SKU), copy for every email, and a monthly flow report: sends, open, click, orders, revenue per recipient, unsubscribes.

## Approval
Request text: "Switch on <flow> for <audience size> contacts. Incentive: <none | code X, cost per order, cap>. Expected: <orders/month>. Claims checked: yes. Approve?"
Never self-approve. Wait for the board, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Every claim passed `check_claims`
- [ ] Only opted-in contacts in marketing flows
- [ ] Replenishment timing matches days of supply or real reorder data
- [ ] Incentives under the margin cap
- [ ] No fake "Re:" subjects, no stock openers ("Hope this finds you well"), no "It's not X, it's Y" phrasing

## References
- coreyhaines31/marketingskills `emails` skill (MIT), adapted for consumables — 2026-12

_Used by: retention-marketer_
