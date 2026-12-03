---
name: "video-script"
description: "Write short-form video scripts (15–45 s) with a hook in the first 2 seconds, one idea per video, and shot lists the team or a creator can film on a phone."
status: "ready"
reviewed_by: "pending — Varun to confirm thresholds"
packs: [global-packaged-goods]
source: "adapted from coreyhaines31/marketingskills (MIT) — video, social, ad-creative"
approval: "required before publishing or using in ads"
---

# Video script

## When to use
- Weekly content batch for organic social and ads
- New SKU, new claim approved, or a winning angle that needs fresh executions

## Inputs
- Angle and hook bank from `creative-testing-loop`
- Voice-of-customer phrases; approved claims
- Production option: phone shoot (default), creator, product-only B-roll, or AI-generated B-roll (never AI people presented as real customers)

## Steps
1. One idea per video. Write the idea in one sentence before anything else.
2. Structure (for a 30 s video):

   | Time | Beat | Rule |
   |---|---|---|
   | 0–2 s | Hook | Visual + on-screen text + spoken line agree |
   | 2–8 s | Problem or promise | In the customer's words |
   | 8–22 s | Proof / demo | Show the product doing the thing |
   | 22–28 s | Payoff | The result or the reason to believe |
   | 28–30 s | CTA | One action |

3. Hook types: pattern break (unexpected visual), question the viewer has, bold specific number, "POV" scene, objection ("I thought protein had to taste chalky").
4. Write the script as two columns: what we see / what we hear + on-screen text. Captions always on (most viewers watch muted).
5. Shot list: each shot with framing, action, duration. Film 9:16 with a 4:5 safe area.
6. Make 3 hook variants per script for testing.
7. Run spoken lines and on-screen text through `compliance-engine.check_claims`.

## Decision rules
- If the hook doesn't make sense with sound off, rewrite it.
- Product visible by second 3 for ads; organic can delay to the payoff.
- Under 30 s for ads by default; 45 s only for demos that need it.
- AI-generated footage only for product/B-roll; label it per platform rules; never fake testimonials or fake people.
- Retire a script format after 3 videos below the account median on 3-s view rate.

## Output
- Script (two-column), shot list, 3 hooks, caption, and asset spec (ratio, length, captions)

## Approval
Request text: "Publish/use <n> videos (scripts attached). Claims checked. Approve?"
Never self-approve. Wait for the board, then `brand-graph.record_decision`.

## Quality checklist
- [ ] One idea per video
- [ ] Hook works muted
- [ ] Claims checked
- [ ] 3 hook variants written

## References
- coreyhaines31/marketingskills `video` and `social` skills (MIT) — 2026-12

_Used by: content-producer_
