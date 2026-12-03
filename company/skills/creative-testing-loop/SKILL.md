---
name: "creative-testing-loop"
description: "Test a fixed batch of new ad creatives every week against the current winners, graduate the ones that beat target CAC, and retire fatigued ads."
status: "ready"
reviewed_by: "pending — Varun to confirm thresholds"
packs: [global-packaged-goods]
source: "adapted from coreyhaines31/marketingskills (MIT) — ab-testing, ad-creative"
approval: "required before launching new ads or raising the test budget"
---

# Creative testing loop

## When to use
- Every week once paid social is live
- When frequency > 3 on prospecting, or CTR on the top ad falls 30% from its first-week level (fatigue)

## Inputs
- Target CAC and break-even CAC per SKU from `contribution-margin-guardrails`
- Last 4 weeks of ad results (spend, CTR, CPC, CVR, CPA, ROAS) via the ad MCP
- New creatives from `ad-creative-factory`, each tagged angle × format × hook

## Steps
1. Write a hypothesis for each new creative: "Because <evidence from reviews/comments/data>, we expect <angle> to beat control on CPA for <audience>."
2. Test in a dedicated testing campaign: 3–6 new ads per week, equal budget each, broad audience, same optimisation event (purchase).
3. Budget per ad: enough for at least 2× target CPA in spend before any judgement (target CPA 600 → 1,200 per ad minimum, in brand currency).
4. Read results at day 7. Judge in this order: purchases/CPA → thumb-stop rate (3-s views ÷ impressions) → CTR. Early metrics only break ties.
5. Graduate winners: CPA ≤ target after ≥ 3 purchases → duplicate into the scaling campaign unchanged (post ID, keeps social proof).
6. Kill losers: spend ≥ 2× target CPA with 0 purchases, or CPA > 1.5× target after ≥ 3 purchases.
7. Log every test in a table (hypothesis, angle, hook, result, decision) so `ad-creative-factory` builds next week on winning angles, not guesses.

## Decision rules
- Change one thing per variant (hook, angle, format or offer). If two change, you learn nothing.
- Under 50 conversions per variant, treat a "win" as directional; confirm by re-running against the next batch.
- Never test offers that breach the margin floor, even "just to see".
- Keep testing spend at 15–25% of total paid social spend.
- Retire a scaled ad when its 7-day CPA exceeds 1.3× its first-14-day CPA.
- Statistical reference: at a 2% CVR, detecting a 20% lift needs ~20,000 visitors per arm; most weekly tests can only find big wins, so test big differences (new angle), not button colours.

## Output
- Weekly test log and a 5-line summary: tested, graduated, killed, best angle, next week's batch brief

## Approval
Request text: "Launch <n> test ads at <amount per ad> (total <x>, within the approved weekly budget). Graduate <ad IDs> to scaling. Approve?"
Never self-approve. Wait for the board, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Each ad has a written hypothesis
- [ ] Judged on purchases/CPA, not CTR alone
- [ ] Creatives passed `compliance-engine.check_claims`
- [ ] Spend within the approved budget

## References
- coreyhaines31/marketingskills `ab-testing` and `ad-creative` skills (MIT) — 2026-12

_Used by: performance-marketer_
