---
name: "ad-creative-factory"
description: "Produce a weekly batch of 6–12 ad creatives grounded in winning ads, reviews and ad comments, built to each platform's specs, ready for the creative testing loop."
status: "ready"
reviewed_by: "pending — Varun to confirm thresholds"
packs: [global-packaged-goods]
source: "adapted from coreyhaines31/marketingskills (MIT) — ad-creative"
approval: "required before publishing ads"
---

# Ad creative factory

## When to use
- Weekly, 2 days before the `creative-testing-loop` launch day
- When a winning ad fatigues and needs fresh executions of the same angle

## Inputs (grounded, in priority order)
1. Winning ads from the test log: angle, hook, format that beat target CPA
2. Reviews: exact customer words for pain, result and surprise benefits (`reviews-and-ugc` voice sheet)
3. Ad comments: objections ("does it work for X?") become FAQ ads; unprompted praise becomes proof ads
4. Approved claims list; brand guidelines; product photos and UGC library with rights

## Steps
1. Choose the batch mix: 70% new executions of proven angles, 30% new angles.
2. Pick 3 angles. Common consumer-brand angles: problem/solution, ingredient or sourcing proof, comparison (per-unit price, what's not inside), social proof (review screenshot), founder story, objection buster, routine/how-to.
3. Write 5 hooks per angle; keep the best 2–4.
4. Produce across formats: UGC-style video (from `ugc-brief`), product demo video, static (review card, comparison table, benefit list), carousel.
5. Write copy to spec:

   | Platform | Element | Limit |
   |---|---|---|
   | Meta | Primary text | 125 chars visible; front-load the hook |
   | Meta | Headline | ~40 chars |
   | Google RSA | Headline | 30 chars, up to 15 |
   | Google RSA | Description | 90 chars, up to 4 |
   | TikTok | Ad text | ≤ 100 chars |

6. Name every asset: `<date>_<angle>_<hook#>_<format>_<variant>` so results roll up by angle.
7. Run all copy, on-screen text and voiceover through `compliance-engine.check_claims`; fix or drop failures.
8. Hand the batch to `creative-testing-loop` with a hypothesis per ad.

## Decision rules
- Quote customer language verbatim where possible; paraphrase loses what made it work.
- Every static shows the product pack within the first glance.
- AI-generated images/video only for product or scene shots; never AI people presented as real customers, never fake reviews.
- No "before/after" body or skin images unless the pack allows and evidence is on file.
- An angle with 3 losing batches in a row is parked for 60 days.

## Output
- Batch folder of assets with names, copy sheet (platform, primary text, headline, CTA), hypothesis per ad

## Approval
Request text: "Approve batch <week>: <n> ads across <angles>. Claims checked. Test budget per the loop. Approve?"
Never self-approve. Wait for the board, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Inputs grounded in winners, reviews and comments
- [ ] Copy within platform limits
- [ ] Naming convention applied
- [ ] Claims checked

## References
- coreyhaines31/marketingskills `ad-creative` skill (MIT) — 2026-12

_Used by: content-producer_
