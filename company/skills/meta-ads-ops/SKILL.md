---
name: "meta-ads-ops"
description: "Run Meta (Facebook/Instagram) ads through MCP with a simple account structure, broad targeting, creative-led testing, and hard budget and margin guardrails."
status: "ready"
reviewed_by: "pending — Varun to confirm thresholds"
packs: [global-packaged-goods]
source: "adapted from coreyhaines31/marketingskills (MIT) — ads, ad-creative"
approval: "required before launching campaigns, raising daily budget above the approved cap, or changing the optimisation event"
---

# Meta ads ops

## When to use
- Daily check (10 min), weekly optimisation, monthly review
- Launch of paid social once pixel + server-side Conversions API are verified (`attribution-sanity-check`)

## Inputs
- Break-even CPA and target CPA per SKU (`contribution-margin-guardrails`)
- Approved monthly budget and daily cap
- Creatives from `ad-creative-factory`; test log from `creative-testing-loop`

## Steps
1. Structure (keep it small; the algorithm needs data per ad set):

   | Campaign | Share of spend | Setup |
   |---|---|---|
   | Testing | 15–25% | New creatives, equal budgets, broad audience |
   | Scaling (prospecting) | 55–70% | Proven creatives, broad or Advantage+ shopping, purchase optimisation |
   | Retargeting / retention | 10–20% | Site visitors 30 d, cart abandoners 7 d, past buyers for replenishment |

2. Targeting: broad by default. Meta's delivery leans on creative signals, so audience knowledge goes into the creative (who it speaks to), not narrow interest stacks.
3. Daily: pacing vs budget, spend by campaign, CPA and ROAS on 7-day click/1-day view vs break-even, any disapproved ads.
4. Weekly: graduate winners from testing, cut losers, check frequency (prospecting > 3 → refresh creative), check new vs returning customer split.
5. Scale: raise budgets on campaigns beating target CPA by ≤ 20% per day; or duplicate winners into a new ad set.
6. Monthly: compare Meta-reported purchases with store orders by UTM and new-customer counts (`attribution-sanity-check`).

## Decision rules
- 7-day CPA > break-even CPA for 3 consecutive days → cut that campaign's budget 30%; 7 days → pause and review.
- Never exceed the approved daily cap; any increase above it needs approval.
- Don't edit a scaling ad set more than once in 72 h (resets learning).
- Optimise for purchase, not add-to-cart, once the account has ≥ 50 purchases/week; below that, consider add-to-cart temporarily with a dated note.
- Exclude purchasers from prospecting for 30 days on consumables unless testing upsell.
- Every ad has passed `check_claims`; health/weight/medical categories follow Meta's ad policies and the pack.

## Output
- Daily 5-line pulse (spend, purchases, CPA, ROAS, alerts), weekly change log, monthly review in `brand-graph.record_kpis`

## Approval
Request text: "Meta: <launch campaign | raise daily cap from x to y>. 7-day CPA <a> vs target <b>. Expected extra orders <n>. Approve?"
Never self-approve. Wait for the board, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Spend within approved cap
- [ ] CPA judged against break-even per SKU
- [ ] Changes logged with reason
- [ ] Platform numbers reconciled with store monthly

## References
- Meta Business Help Center, Advertising Standards — https://transparency.meta.com/policies/ad-standards/ (as of 2026-12)
- coreyhaines31/marketingskills `ads` skill (MIT) — 2026-12

_Used by: performance-marketer_
