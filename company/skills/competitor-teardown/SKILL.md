---
name: "competitor-teardown"
description: "Tear down 3–5 competitors' product, price, claims, channels, ads and reviews to find where the brand can win, keeping every fact dated and sourced."
status: "ready"
reviewed_by: "pending — Varun to confirm thresholds"
packs: [global-packaged-goods]
source: "adapted from coreyhaines31/marketingskills (MIT) — competitors, competitor-profiling"
approval: "none (research only); comparison pages that name competitors need approval before publishing"
---

# Competitor teardown

## When to use
- Brand kit and product brief stage
- Quarterly refresh; immediately when a competitor changes price, launches a SKU or enters a channel we sell on

## Inputs
- Category scan (`category-scan`) with the top 10 brands
- Public sources only: brand sites, marketplace listings, ad libraries (Meta Ad Library, Google Ads Transparency Center), review pages, social profiles

## Steps
1. Pick 3–5: the category leader, the fastest grower, the closest price peer, and one challenger with an unusual angle.
2. For each, fill a dated profile:

   | Field | Source |
   |---|---|
   | Hero SKUs, pack sizes, price, price per unit | Site + top marketplace, same day |
   | Key claims and certifications on pack | Product images |
   | Channels (D2C, marketplaces, quick commerce, retail) | Store locators, listings |
   | Active ads: count, angles, formats, oldest running ad | Ad libraries |
   | Review score, count, top 5 praise and top 5 complaint themes | 50 most recent reviews |
   | Offer mechanics (bundles, subscriptions, free shipping threshold) | Checkout up to payment |

3. Mine reviews of competitors for unmet needs: complaints that repeat 3+ times are our opportunities.
4. Long-running ads (live 60+ days) are probably profitable; note their angle and hook.
5. Write the "where we win" section: 3 specific gaps (price per unit, a missing format, an unaddressed complaint, an ignored channel).
6. Save to `brand-graph` and add competitor claims we'll compare against to the claims ledger with source and date.

## Decision rules
- "Not observed" ≠ "doesn't have". Write "not listed on site as of <date>".
- Date every price and feature; re-verify before any comparison is published.
- Separate fact (what their page says) from interpretation (what it means). Don't guess motives.
- Never order a competitor product using a false identity, and never scrape against a site's terms; use public pages and marketplace browsing.
- Comparison claims about a named competitor need evidence on file and legal review via `claims-check`.

## Output
- One profile per competitor + a comparison table + "where we win" (3 bullets) + "watch list" (signals to re-check)

## Approval
None for research. For a published comparison: "Publish '<us> vs <them>' page. Facts dated <date>, sources attached, claims checked. Approve?" Then `brand-graph.record_decision`.

## Quality checklist
- [ ] Every fact has a source link and date
- [ ] Reviews sampled from the most recent 50
- [ ] Fact and interpretation kept apart
- [ ] 3 concrete gaps named

## References
- Meta Ad Library — https://www.facebook.com/ads/library (as of 2026-12)
- Google Ads Transparency Center — https://adstransparency.google.com (as of 2026-12)
- coreyhaines31/marketingskills `competitors` skill (MIT) — 2026-12

_Used by: market-researcher_
