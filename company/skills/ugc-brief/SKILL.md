---
name: "ugc-brief"
description: "Brief creators for user-generated content that sounds like a real customer, uses proven hooks, and stays inside approved claims."
status: "ready"
reviewed_by: "pending — Varun to confirm thresholds"
packs: [global-packaged-goods]
source: "adapted from coreyhaines31/marketingskills (MIT) — influencer-marketing, video, ad-creative"
approval: "required before UGC is used in paid ads"
---

# UGC brief

## When to use
- Every creator deal and every UGC batch for ads (aim for 10–20 new UGC videos a month once paid social scales)

## Inputs
- Winning angles and hooks from the `creative-testing-loop` log
- Voice-of-customer phrases from `reviews-and-ugc`
- Approved claims list from `brand-graph.list_claims`; do/don't list

## Steps
1. One brief per angle. Fill these fields:

   | Field | Example |
   |---|---|
   | Angle | "Finally a protein that doesn't bloat me" |
   | Who's speaking | Real user, 25–35, busy, not a fitness model |
   | Hook options (first 2 s) | 3 options, written out |
   | Story beats | Problem → tried X → found us → what changed → how I use it |
   | Must show | Pack front, scoop/pour, texture, the label claim area clear |
   | Must say | One approved claim, verbatim |
   | Never say | Cure, treat, guaranteed results, before/after weight numbers, anything not on the claims list |
   | Format | 9:16, 20–40 s, natural light, phone camera, captions on |
   | Deliver | Raw footage + 3 hook variants + one edit, by <date> |

2. Ask for 3 hooks per video so the testing loop can test hooks cheaply.
3. Review the draft only for claims, safety and accuracy. Let the creator keep their words and style; polished UGC underperforms.
4. Run the final script/transcript through `compliance-engine.check_claims`.
5. Tag each delivered asset with angle, hook, creator, rights expiry date.

## Decision rules
- Unscripted feel beats perfect delivery. Give beats, not a script, unless claims require exact wording.
- No medical professional claims ("as a nutritionist…") unless the creator holds that qualification and it's verified.
- Results statements must be typical and substantiated; otherwise cut them.
- Asset rights expired → remove from ads within 48 h.

## Output
- Brief (table above) per angle; asset log with rights expiry

## Approval
Request text: "Use UGC assets <IDs> in paid ads until <date>. Rights on file, claims checked. Approve?"
Never self-approve. Wait for the board, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Hooks written out (3 per video)
- [ ] Never-say list included
- [ ] Transcript passed `check_claims`
- [ ] Rights expiry logged

## References
- coreyhaines31/marketingskills `influencer-marketing`, `video`, `ad-creative` skills (MIT) — 2026-12

_Used by: content-producer_
