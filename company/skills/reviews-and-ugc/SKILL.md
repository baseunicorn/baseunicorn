---
name: "reviews-and-ugc"
description: "Collect reviews and customer photos/videos after delivery, mine them for customer language, and reuse them in marketing with permission."
status: "ready"
reviewed_by: "pending — Varun to confirm thresholds"
packs: [global-packaged-goods]
source: "adapted from coreyhaines31/marketingskills (MIT) — customer-research, copywriting"
approval: "required before review incentives go live and before UGC is used in paid ads"
---

# Reviews and UGC

## When to use
- From the first delivered order; review count is a launch KPI (target 50+ on the hero SKU in 60 days)
- Monthly mining run to feed ads, product pages and FAQ

## Inputs
- Delivered orders with delivery date (not ship date)
- Review platform or marketplace review tools
- Days until the customer sees a result (e.g. supplements: 14–30 days; skincare: 28 days; food: first use)

## Steps
1. Time the ask to the first result, not the ship date: post-purchase email/WhatsApp at delivery + (days to result). Second ask 7 days later. Stop after 2.
2. Make it 1 tap to rate, then ask for text and a photo. Offer a photo incentive only if approved (e.g. small credit on next order), same for positive and negative reviews.
3. Route ratings ≤ 3 to support within 24 h before anything else (`review-replies`).
4. Monthly mining: export reviews, tag each by theme (result, taste/texture, packaging, delivery, price, side effect). Count frequency × intensity.
5. Build the voice-of-customer sheet: the 20 phrases customers use most, verbatim, with counts. Feed `ad-creative-factory`, `product-listing`, `email-flows`.
6. UGC: when a review has a photo/video worth using, ask for written permission (scope: organic, paid, duration). Store it with the asset.
7. Escalate any review mentioning illness, allergy or injury to `cx-lead` and `regulatory-lead` the same day.

## Decision rules
- Never gate (asking only happy customers) and never edit or hide genuine negative reviews; it breaks platform rules and consumer law in most markets.
- Incentives must not depend on the rating.
- No fake or employee reviews, ever.
- Theme confidence: high = 3+ independent mentions unprompted; low = 1 mention. Only high-confidence themes go into ads.
- UGC with a health outcome ("lost 5 kg") can't be used in ads unless the claim is substantiated in the claims ledger.

## Output
- Review request flow, monthly voice-of-customer sheet, UGC library with permissions

## Approval
Request text: "Launch review flow with <incentive or none>. Use UGC <asset IDs> in paid ads, permissions on file, claims checked. Approve?"
Never self-approve. Wait for the board, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Ask timed to result, not ship date
- [ ] Incentive independent of rating
- [ ] Permission stored for every reused asset
- [ ] Adverse-event reviews escalated same day

## References
- coreyhaines31/marketingskills `customer-research` skill (MIT) — 2026-12

_Used by: retention-marketer_
