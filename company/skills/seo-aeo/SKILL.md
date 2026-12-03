---
name: "seo-aeo"
description: "Earn search and AI-answer visibility for the brand with pages that answer real buyer questions, then track whether search engines and AI assistants cite you."
status: "ready"
reviewed_by: "pending — Varun to confirm thresholds"
packs: [global-packaged-goods]
source: "adapted from coreyhaines31/marketingskills (MIT) — ai-seo, seo-audit"
approval: "required before publishing pages that carry product or health claims"
---

# SEO and AEO (answer-engine optimisation)

## When to use
- Monthly: track the prompt portfolio and fix gaps
- Before launch: product pages, FAQ and "how to choose" guide must be live
- When an AI assistant states something wrong about the brand (price, ingredients, safety)

## Inputs
- 20–30 buyer questions, in customers' own words, from `consumer-research`, reviews and support tickets
- Competitor list from `competitor-teardown`
- Approved claims from `brand-graph.list_claims`
- Search Console and Bing Webmaster Tools access (ChatGPT and Copilot search draw on a Bing-based index; Google AI Overviews and Gemini on Google's)

## Steps
1. Build the prompt portfolio: 20 questions across four types — category ("best protein powder for women"), problem ("why am I bloated after whey"), comparison ("X vs Y"), brand ("is <brand> safe"). Store them with the date.
2. Audit monthly: run every question in Google (AI Overview), ChatGPT, Perplexity and Gemini. Record: are we cited (Y/N), who is cited, what the answer says about us.
3. For each question we lose, create or fix one page:
   - Put a 40–60 word direct answer in the first paragraph, then the detail.
   - Use a table for comparisons (price per serving, key ingredient dose, certifications).
   - Add FAQ blocks with the question as written by customers.
   - State facts with numbers and dates; link the source.
4. Technical basics: allow search and AI crawlers in robots.txt, Product + FAQ + Organization schema, server-rendered text (not text inside images), page speed under 2.5 s LCP on mobile.
5. Earn third-party mentions: AI answers lean on consensus. Feed `pr-pitch`, `community-playbook` and marketplace reviews with the same 3 positioning facts.
6. When an answer is wrong: find the source page it cites, ask for a correction there, and publish the correct fact on our site with a date.
7. Log the citation rate (questions where we're cited ÷ total) in `brand-graph.record_kpis`.

## Decision rules
- One page per buyer question; don't publish thin variants for keyword volume (scaled-content spam risk).
- Write for people first. No hidden "AI-only" content.
- Health, nutrition or efficacy statements must already be in the claims ledger with evidence; if not, cut them.
- Citation rate below 10% after 3 months → shift effort from new pages to third-party mentions.
- Do not chase a question where the leading answer is a regulator or medical body; link to it instead.

## Output
- Prompt portfolio table (question, engine, cited Y/N, who's cited, action) refreshed monthly
- Page briefs for gaps, each with target question, answer paragraph, table and sources

## Approval
Request text: "Publish <n> pages answering <questions>. Claims used: <claim IDs>, all in ledger. Approve?"
Never self-approve. Wait for the board, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Every fact links a source with a date
- [ ] Every claim is in the claims ledger and passed `compliance-engine.check_claims`
- [ ] Direct answer sits in the first paragraph
- [ ] Portfolio re-run and dated this month

## References
- Google Search Central, "AI features and your website" — https://developers.google.com/search/docs/appearance/ai-features (as of 2026-12)
- coreyhaines31/marketingskills `ai-seo` skill (MIT) — 2026-12

_Used by: seo-pr-manager_
