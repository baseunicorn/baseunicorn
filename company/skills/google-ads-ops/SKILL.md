---
name: "google-ads-ops"
description: "Run Google Search, Shopping and Performance Max through MCP: protect the brand name, keep the product feed clean, prune search terms weekly, and hold ROAS above break-even."
status: "ready"
reviewed_by: "pending — Varun to confirm thresholds"
packs: [global-packaged-goods]
source: "adapted from coreyhaines31/marketingskills (MIT) — ads"
approval: "required before launching campaigns, raising daily budget above the approved cap, or changing bid strategy targets"
---

# Google ads ops

## When to use
- Store live with Merchant Center feed approved and conversion tracking verified
- Weekly search-term review; monthly feed and structure review

## Inputs
- Break-even ROAS per SKU (= 1 ÷ contribution margin % before ads)
- Approved monthly budget and daily cap
- Merchant Center product feed; Search Console queries

## Steps
1. Structure:

   | Campaign | Purpose | Notes |
   |---|---|---|
   | Brand search | Capture searches for our name | Low CPC; protects against competitors bidding on us |
   | Non-brand search | Category and problem queries | Exact/phrase match on proven terms; tight negatives |
   | Shopping / PMax | Product feed-led sales | Feed quality drives results; separate brand from non-brand in reporting |

2. Feed hygiene: title = brand + product type + key attribute + size (e.g. "<Brand> Whey Protein Isolate Chocolate 1 kg"); GTIN where available; correct price and availability; high-quality images on white; fix disapprovals within 24 h.
3. Weekly search-term review: add negatives for irrelevant terms (free, recipe, jobs, wholesale unless we sell it, competitor names unless intended); promote converting terms to exact match.
4. Bidding: start with Maximise conversions until 30 conversions/30 days, then Target ROAS set at break-even × 1.2.
5. Report PMax brand vs non-brand separately; PMax often credits itself for brand searches.
6. Monthly: reconcile Google-reported conversions with store orders (`attribution-sanity-check`).

## Decision rules
- Non-brand campaign ROAS < break-even for 14 days → cut budget 30% and tighten match types.
- Brand campaign stays on unless brand CPC > 3× the 90-day average (then check who's bidding and why).
- Never exceed the approved daily cap.
- Don't change tROAS by more than 15% at a time; wait 7 days between changes.
- Health and medical keyword categories follow Google's healthcare and medicines policy and the pack.

## Output
- Weekly change log (negatives added, terms promoted, budget moves), monthly report via `brand-graph.record_kpis`

## Approval
Request text: "Google: <launch | raise daily cap x→y | set tROAS z>. 30-day ROAS <a> vs break-even <b>. Approve?"
Never self-approve. Wait for the board, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Feed disapprovals at zero
- [ ] Search-term review done this week
- [ ] Brand and non-brand reported separately
- [ ] Spend within cap

## References
- Google Ads Help, Healthcare and medicines policy — https://support.google.com/adspolicy/answer/176031 (as of 2026-12)
- coreyhaines31/marketingskills `ads` skill (MIT) — 2026-12

_Used by: performance-marketer_
