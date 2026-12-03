---
name: "consumer-research"
description: "Find out what target customers actually want, in their own words, before committing to a spec, claims or price — by mining existing signal, then interviewing and surveying."
status: "ready"
reviewed_by: "pending — Varun to confirm thresholds"
packs: [global-packaged-goods]
source: "adapted from coreyhaines31/marketingskills (MIT) — customer-research"
approval: "required before running paid surveys, paying incentives, or contacting customers"
---

# Consumer research

## When to use
- Brand kit and product brief stage (before spec and claims are fixed)
- Before a new SKU, a repositioning or a price change
- When ads, reviews or returns show a theme nobody can explain

## Inputs
- Category scan and competitor teardown
- Our reviews, support tickets and returns reasons (if live)
- Budget for incentives

## Steps
1. Mine existing signal first (free, fast):
   - Our and competitors' reviews (1–3 star for pains, 5 star for desired outcomes), Reddit/Quora threads, YouTube comments, marketplace Q&A.
   - Extract per source: job to be done, pain, desired outcome, objection, exact phrases, alternatives used.
2. Score themes: high confidence = 3+ independent sources, unprompted; medium = 2 sources or prompted; low = 1 source.
3. Interviews (8–12, from the target profile):
   - 20 minutes, casual; don't say "research"; ask about the last time they bought in the category.
   - Ask about past behaviour, not hypotheticals ("What did you buy last? Why that one? What did you try before?").
   - Ladder with "why" up to 5 times to reach the real motive.
   - Try to prove the hypothesis wrong, not right.
4. Survey (100+ responses) to size what interviews found: 8–10 questions, one per screen, at most 2 open-ended.
5. If the product is live, run the product-market-fit question: "How would you feel if you could no longer use <product>?" — 40%+ "very disappointed" is a strong signal.
6. Synthesise: top 5 jobs/pains ranked by frequency × intensity, deal-breakers, price expectations, 20 verbatim phrases, implications for spec, claims, price and channel.

## Decision rules
- Rewrite leading questions ("Wouldn't you love…?") before fielding.
- Stop interviewing when 3 in a row add nothing new.
- Incentive guide: interview 300–500 in local currency equivalent of ~$5–10, survey small or entry into a draw; follow the pack for rules on prize draws.
- Low-confidence themes never drive spec or claims decisions alone.
- Store consent for any quote reused in marketing.

## Output
- Research synthesis (themes table with confidence, verbatim phrases, implications) saved to brand-graph and linked from the product brief

## Approval
Request text: "Run <n> interviews + survey of <n>; incentives total <x>; recruiting via <channel>. Approve?"
Never self-approve. Wait for the board, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Existing signal mined before primary research
- [ ] Questions about past behaviour, not hypotheticals
- [ ] Themes scored for confidence
- [ ] Verbatims stored with consent

## References
- coreyhaines31/marketingskills `customer-research` skill (MIT) — 2026-12

_Used by: market-researcher_
