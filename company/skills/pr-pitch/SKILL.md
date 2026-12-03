---
name: "pr-pitch"
description: "Pitch stories to journalists, newsletters and podcasts using the brand's real numbers, and respond fast to press requests and trending stories."
status: "ready"
reviewed_by: "pending — Varun to confirm thresholds"
packs: [global-packaged-goods]
source: "adapted from coreyhaines31/marketingskills (MIT) — public-relations"
approval: "required before any pitch, press release or quote is sent to a third party"
---

# PR pitch

## When to use
- Launch, funding, a milestone with a number (10,000 customers, a retail listing), or original data worth sharing
- A trending story in the category where the founder has a useful, specific view (react within 24 h)
- Weekly: answer journalist request services (Qwoted, Featured, Help a B2B Writer, local equivalents)

## Inputs
- 3 proof numbers the brand can stand behind (orders, repeat rate, sourcing facts), each with a source in `brand-graph`
- Founder story in 5 lines; founder photo; product photos
- Media list: 20–40 named journalists and newsletters who covered the category in the last 6 months, with the link to their piece

## Steps
1. Pick the mode:

   | Mode | What it is | Time to coverage |
   |---|---|---|
   | Reactive | Our view on today's news | Hours to days |
   | Proactive | Original story or data to a list | 2–8 weeks |
   | Inbound | Answer journalist requests | Days to weeks |
   | Owned | Press page and media kit | One-time setup |

2. Find the story. The product is the evidence, not the story. Angles that work for consumer brands: a trend with our data behind it, a founder decision that cost money (why we spent 3× on testing), a category myth with numbers, a local-to-global story.
3. Write the pitch: subject ≤ 60 characters with the news; body ≤ 120 words; first line references the journalist's recent piece; one data point; one offer (data, founder interview, samples). No attachments on first contact.
4. Build the press page: 100-word boilerplate, founder bio, 5 hi-res images, 3 numbers with dates, press contact.
5. Send in batches of 10 personalised pitches; one follow-up after 4 working days; then stop.
6. Track in a sheet: outlet, journalist, date sent, reply, coverage link, referral sessions, branded-search lift the week after.

## Decision rules
- Reactive pitch only if the founder can add a fact or a view nobody else in the story has; otherwise skip.
- No embargoes or exclusives without approval.
- Health or efficacy statements in quotes must be in the claims ledger; journalists will print what you say.
- A B+ reactive pitch in the first 2 hours beats a polished one on day 3.
- Stop pitching a journalist after 2 unanswered pitches in 90 days.
- PR measures: placements/month, referring domain authority, branded-search lift, AI-answer citations. Don't judge PR on direct orders.

## Output
- Pitch drafts (one per journalist), media list, press page copy, monthly coverage log

## Approval
Request text: "Send <n> pitches on '<angle>' to <list>. Numbers used: <list with sources>. Quote from founder: '<text>'. Approve?"
Never self-approve. Wait for the board, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Every number has a source and date
- [ ] Each pitch names the journalist's recent piece
- [ ] Claims checked with `compliance-engine.check_claims`
- [ ] Nothing sent without approval

## References
- coreyhaines31/marketingskills `public-relations` skill (MIT) — 2026-12

_Used by: seo-pr-manager_
