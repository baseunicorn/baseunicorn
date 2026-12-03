---
name: "organic-social-calendar"
description: "Plan and produce a 4-week organic social calendar built on content pillars, hooks that stop the scroll, and the brand's own customer language."
status: "ready"
reviewed_by: "pending — Varun to confirm thresholds"
packs: [global-packaged-goods]
source: "adapted from coreyhaines31/marketingskills (MIT) — social"
approval: "required before publishing; batch approval of the week's posts is fine"
---

# Organic social calendar

## When to use
- Monthly planning (4 weeks ahead), with a weekly batch approval
- Launches, sale events and new SKUs (slot them into the calendar, don't replace it)

## Inputs
- Brand guidelines (voice, visual rules) from `brand-guidelines`
- Review and comment language from `reviews-and-ugc`; top questions from support
- Last 30 days of post performance (reach, saves, shares, profile visits, link clicks)
- Promo calendar from `promo-calendar`

## Steps
1. Choose 2 platforms, not 5. For most consumer brands: Instagram (Reels + carousels) and one of TikTok / YouTube Shorts. Add others only when these run on schedule for 8 weeks.
2. Set cadence: Instagram 4 feed posts + daily Stories per week; short video 5 per week.
3. Set content pillars and the mix:

   | Pillar | Share | Examples |
   |---|---|---|
   | Education | 30% | How to use, myths, ingredient explainers (claims-checked) |
   | Proof | 25% | Customer results, reviews, UGC reposts with permission |
   | Behind the scenes | 20% | Sourcing, testing, founder decisions with numbers |
   | Culture / community | 20% | Customer stories, trends done in brand voice |
   | Offer | 5% | Launches and sales from the promo calendar |

4. Write each post: hook (first line or first 2 s), body, CTA. Use hook types that fit the brand: curiosity ("We sent 6 samples back. Here's why."), story, value ("3 signs your protein has fillers"), contrarian.
5. Repurpose: one strong video → Reel, Short, 3 Stories, one carousel of its points.
6. Review weekly: keep formats that beat the 30-day median on saves + shares per reach; drop the bottom 20%.

## Decision rules
- Share and save rate beat likes; judge content by (shares + saves) ÷ reach.
- A post format that underperforms the median 3 times in a row is retired for a month.
- UGC or customer photos only with written permission stored against the post.
- No engagement bait ("Agree?"), no emoji bullets on every line, no "It's not X, it's Y" phrasing, no invented vulnerability.
- Offer posts never above 1 in 10.

## Output
- 4-week calendar (date, platform, pillar, format, hook, caption, asset link, status) and a weekly 5-line performance note

## Approval
Request text: "Approve week <n> posts (<count>), attached. Claims checked; UGC permissions on file. Approve?"
Never self-approve. Wait for the board, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Pillar mix within ±5 points of plan
- [ ] Every claim passed `compliance-engine.check_claims`
- [ ] UGC permissions stored
- [ ] Hooks written for the first line / first 2 seconds

## References
- coreyhaines31/marketingskills `social` skill (MIT) — 2026-12

_Used by: social-and-creator-manager_
