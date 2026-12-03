---
name: "attribution-sanity-check"
description: "Sanity-check what ad platforms claim against real orders, using store data, a post-purchase survey and holdout tests, so budget follows actual sales."
status: "ready"
reviewed_by: "pending — Varun to confirm thresholds"
packs: [global-packaged-goods]
source: "adapted from coreyhaines31/marketingskills (MIT) — attribution, analytics"
approval: "required before running a holdout that pauses spend, or adding a survey to checkout"
---

# Attribution sanity check

## When to use
- Monthly, before the budget review
- When platform-reported purchases sum to more than 120% of store orders, or ROAS and store revenue move in opposite directions

## Inputs
- Store orders with UTM source/medium/campaign, new vs returning flag
- Platform-reported conversions (Meta, Google, marketplaces ads) for the same dates and attribution windows
- Post-purchase survey answers ("How did you first hear about us?")
- Spend by channel

## Steps
1. Check tracking first: pixel + server-side events firing, purchase event deduplicated, UTMs on every paid link, test order recorded once in each platform.
2. Build the reconciliation table for the month:

   | Channel | Spend | Platform purchases | Store orders (UTM last click) | Survey "first heard" share | New customers |
   |---|---|---|---|---|---|

3. Compute the over-claim ratio = Σ platform purchases ÷ store orders. 1.2–1.6 is normal (platforms overlap); above 2.0 means double-counting or view-through inflation.
4. Compute blended (marketing efficiency) numbers: total revenue ÷ total spend; new customers ÷ total spend (blended CAC). These can't be gamed by attribution.
5. Triangulate: if a channel looks weak on last-click but strong on the survey (podcasts, creators, PR), it's probably feeding demand.
6. Every quarter, run one incrementality test on the biggest channel: geo holdout (pause in matched regions for 2–4 weeks) or a platform conversion-lift study. Compare orders in test vs control.
7. Write a 5-line verdict per channel: keep, cut, scale, or test.

## Decision rules
- Budget decisions use blended CAC and incremental results, not platform ROAS alone.
- Survey answers: discount the "Google"/"Instagram" generic answers; they often mean "I searched after seeing something".
- A channel whose spend doubled with no change in blended new customers is not incremental at the margin.
- Don't compare platforms on different attribution windows; state the window every time.
- Brand search and retargeting get the least benefit of the doubt; they mostly harvest existing demand.

## Output
- Monthly reconciliation table, over-claim ratio, blended CAC, verdict per channel; stored with `brand-graph.record_kpis`

## Approval
Request text: "Run geo holdout on <channel>: pause in <regions> for <weeks>; est. revenue at risk <x>. Approve?"
Never self-approve. Wait for the board, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Tracking verified with a test order
- [ ] Same date range and window across sources
- [ ] Blended CAC computed
- [ ] Verdicts based on 2+ sources

## References
- coreyhaines31/marketingskills `attribution` skill (MIT) — 2026-12

_Used by: data-analyst_
