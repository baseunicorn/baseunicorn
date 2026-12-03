---
name: "creator-outreach"
description: "Draft creator outreach, structure the deal (gift, flat, hybrid or affiliate), and manage deliverables, usage rights and disclosure."
status: "ready"
reviewed_by: "pending — Varun to confirm thresholds"
packs: [global-packaged-goods]
source: "adapted from coreyhaines31/marketingskills (MIT) — influencer-marketing, cold-email"
approval: "required before sending outreach, agreeing any fee, shipping product, or signing a creator agreement"
---

# Creator outreach

## When to use
- Shortlist ready from `creator-discovery`
- Seeding waves (launch, new SKU) and monthly always-on creator program

## Inputs
- Top 10 shortlisted creators with scores
- Budget approved for the month; per-tier rate guide
- Approved claims list and do/don't list for creators

## Steps
1. Choose the deal type:

   | Deal | When | Notes |
   |---|---|---|
   | Gift / seeding | Nano, product people love | No obligation to post; expect 20–40% to post |
   | Flat fee | Micro/mid, clear deliverable | Pay for the post, not the result |
   | Hybrid (lower flat + commission) | Default for micro | Aligns incentives |
   | Affiliate only | Fans already posting | See `affiliate-program` |

2. Write outreach (DM or email, ≤ 90 words): their specific post you liked, why their audience fits, the offer, one question. No templates that read like templates.
3. Follow up once after 5 days. Stop after that.
4. Agree in writing: deliverables (format, count, dates), one round of review for factual/claims accuracy only, disclosure (#ad / paid partnership tag), usage rights (organic repost: free; paid ads/whitelisting: priced separately, 30–90 days), payment terms (50% on agreement, 50% on posting for paid deals).
5. Send the brief (`ugc-brief`) and the claims do/don't list.
6. After posting: log reach, clicks, code uses, orders, cost per order. Rebook creators whose cost per order ≤ target CAC.

## Decision rules
- Indicative fee ranges (USD, adjust to market): nano product–$100; micro $100–1,500; mid $1,500–10,000. Negotiate on engagement, not followers.
- Never pay 100% upfront to a first-time creator.
- Creators cannot make claims beyond the approved list; any edit we request must be about accuracy, not tone.
- Disclosure is mandatory; follow the active pack's advertising/endorsement rules.
- Usage rights for ads are bought only when the post beats the median engagement.

## Output
- Outreach drafts, deal sheet per creator, agreement draft (via `contract-drafter`), post-campaign results table

## Approval
Request text: "Send outreach to <n> creators. Deals: <creator: type, fee, deliverables, rights>. Total <amount> within monthly budget <x>. Approve?"
Never self-approve. Wait for the board, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Every message personalised to a real post
- [ ] Disclosure and claims rules in the agreement
- [ ] Usage rights and dates written
- [ ] Spend within approved budget

## References
- coreyhaines31/marketingskills `influencer-marketing` skill (MIT) — 2026-12

_Used by: social-and-creator-manager_
