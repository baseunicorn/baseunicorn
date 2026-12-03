---
name: "nps-and-surveys"
description: "Run NPS, a post-purchase attribution question and short product surveys, then route each insight to the team that can act on it."
status: "ready"
reviewed_by: "pending — Varun to confirm thresholds"
packs: [global-packaged-goods]
source: "adapted from coreyhaines31/marketingskills (MIT) — customer-research, attribution"
approval: "required before adding surveys to checkout or offering survey incentives"
---

# NPS and surveys

## When to use
- From launch: post-purchase "how did you hear about us" on the thank-you page
- NPS at delivery + days to first result; quarterly product survey to repeat customers

## Inputs
- Order and delivery events; days to result per SKU
- Survey tool or store app; routing destinations (support queue, product-lead, growth-lead)

## Steps
1. Post-purchase attribution question (thank-you page, 1 question): "How did you first hear about us?" with 8–10 options + "Other (type)". Randomise option order. Feeds `attribution-sanity-check`.
2. NPS: "How likely are you to recommend <brand> to a friend? (0–10)" then "What's the main reason for your score?" Send at delivery + days to result.
3. Quarterly product survey (repeat customers, ≤ 8 questions): what they use it for, what they'd change, what they'd buy next, price perception.
4. Route within 24 h:

   | Signal | Route to | Action |
   |---|---|---|
   | Score 0–6 | support-agent | Personal reply within 24 h, fix if possible |
   | Score 9–10 | retention-marketer | Review ask, referral invite |
   | Product theme (taste, format, size) | product-lead | Into NPD backlog with count |
   | Adverse effect mentioned | cx-lead + regulatory-lead | Same-day escalation |

5. Monthly: NPS = % promoters − % detractors (report with n); top 5 reason themes with counts; attribution split.

## Decision rules
- Report NPS only with n ≥ 100 in the period; below that show the raw counts.
- Never ask for a review only from promoters in a way that hides negatives on public platforms (`reviews-and-ugc` rules apply).
- Max one survey per customer per 30 days.
- A theme becomes a product decision only with 3+ independent mentions (or survey share ≥ 15%).
- Incentives can't depend on the answer.

## Output
- Survey set, routing rules, monthly NPS and themes report recorded with `brand-graph.record_kpis`

## Approval
Request text: "Add <survey> to <touchpoint>; incentive <none | x>. Approve?"
Never self-approve. Wait for the board, then `brand-graph.record_decision`.

## Quality checklist
- [ ] NPS reported with n
- [ ] Detractors contacted within 24 h
- [ ] Adverse effects escalated same day
- [ ] Survey frequency cap respected

## References
- coreyhaines31/marketingskills `customer-research` and `attribution` skills (MIT) — 2026-12

_Used by: cx-lead_
