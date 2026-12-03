---
name: "growth-plan"
description: "Write the quarterly growth plan: revenue and margin targets, a channel portfolio with budgets and kill criteria, the experiment backlog, and the guardrails."
status: "ready"
reviewed_by: "pending — Varun to confirm thresholds"
packs: [global-packaged-goods]
source: "adapted from coreyhaines31/marketingskills (MIT) — marketing-plan, marketing-loops"
approval: "required for the plan's budgets and targets"
---

# Growth plan

## When to use
- 2 weeks before each quarter; mid-quarter check at week 6
- When cash, margin or channel economics change materially

## Inputs
- Last quarter's KPIs (`kpi-dashboard`), cohorts (`cohort-ltv`), channel P&L (`channel-pnl`)
- Cash runway (`cash-flow-13-week`) and the margin guardrails
- Attribution verdicts per channel (`attribution-sanity-check`)

## Steps
1. Targets: net revenue, delivered orders, new customers, repeat rate, CM2 %. Work backwards: revenue = new customers × first AOV + returning customers × repeat AOV.
2. Diagnose the funnel stage that limits growth (acquisition, conversion, retention, referral, revenue per customer). Put most effort on the weakest stage.
3. Build the channel portfolio. Treat it like investing:

   | Type | Examples | Pays back |
   |---|---|---|
   | Buy-and-hold (compounding) | SEO/AEO pages, community, email list, reviews | Months; keeps paying |
   | Trading (paid) | Meta, Google, marketplace ads | Days; stops when spend stops |
   | Partnerships | Creators, affiliates, retail | Weeks to months |

4. For each channel line: budget, target CAC or ROAS, leading indicator, owner, kill criterion (e.g. "CAC > break-even for 3 weeks → cut 50%").
5. Experiment backlog: 6–10 experiments, each with hypothesis, metric, minimum sample, cost, ICE score (impact × confidence × ease, 1–10 each). Run the top 3–5.
6. Guardrails: CM2 floor, max blended CAC, max discount depth, cash floor.
7. Write it as a 2-page plan: targets, diagnosis, portfolio table, experiments, guardrails, risks.

## Decision rules
- Every budget line has a kill criterion and a leading indicator; "post more and hope" is not a line.
- Paid acquisition budget ≤ what cash runway allows at current CAC payback; payback > 6 months on consumables is a warning.
- At least 20% of effort goes to compounding assets even when paid works.
- Don't open a new channel until the current main channel is profitable at the margin.
- No silver bullets: plans with one bet carrying > 60% of target growth are rewritten.

## Output
- Quarterly growth plan (2 pages) and the budget table, stored in brand-graph

## Approval
Request text: "Approve Q<n> growth plan: target revenue <x>, CM2 <y>%, total spend <z> split <table>. Kill criteria attached. Approve?"
Never self-approve. Wait for the board, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Targets add up from customers × AOV
- [ ] Every line has a kill criterion
- [ ] Spend fits the cash plan
- [ ] Experiments scored and sized

## References
- coreyhaines31/marketingskills `marketing-plan` and `marketing-loops` skills (MIT) — 2026-12

_Used by: growth-lead_
