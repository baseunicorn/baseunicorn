---
name: "product-listing"
description: "Write product pages that convert and stay compliant: clear value proposition, proof, objection handling and every mandatory declaration."
status: "ready"
reviewed_by: "pending — Varun to confirm thresholds"
packs: [global-packaged-goods]
source: "adapted from coreyhaines31/marketingskills (MIT) — copywriting, cro"
approval: "required before publishing or changing a live product page"
---

# Product listing

## When to use
- New SKU, new channel listing, or a page converting below the store median
- After a claim is added or withdrawn in the claims ledger

## Inputs
- Product facts (spec, dose per serving, pack size, origin) from `brand-graph.list_skus`
- Approved claims; label check result (`label-check`)
- Voice-of-customer phrases and top objections (reviews, support, ad comments)
- Images per `product-photo-brief`

## Steps
1. Above the fold (mobile): product name with type and size, one-line value proposition in customer words, price and per-unit price, rating with count, primary CTA, 1st image = pack front.
2. Benefits block: 3–5 benefits, each with the fact behind it ("24 g protein per scoop", not "high protein" alone).
3. Proof: review highlights, certifications (only those held, with certificate on file), test reports.
4. Objection handling: answer the top 5 objections in FAQ form (taste, side effects, how long until results, returns, delivery time).
5. How to use: dose, timing, what to expect when.
6. Mandatory declarations from the active pack: ingredients, allergens, net quantity, MRP/price display, manufacturer/importer details, best-before, customer-care contact. Pull from the approved label, not memory.
7. Run full page text through `compliance-engine.check_claims`.
8. Review conversion monthly: sessions → add-to-cart → checkout → purchase; fix the step with the biggest drop first.

## Decision rules
- Value proposition clarity beats design changes; fix the headline before the layout.
- Every benefit has a number or a source.
- Page text must match the label; if they differ, the label wins and the page is corrected.
- Marketplace listings follow the marketplace's style rules (no promotional words in titles where banned).
- Page add-to-cart rate < 50% of store median for 30 days → rewrite above the fold and re-test.

## Output
- Page copy doc (sections above), image order, FAQ, declarations table with source (label version)

## Approval
Request text: "Publish listing for <SKU> on <channel>. Claims checked; declarations match label v<n>. Approve?"
Never self-approve. Wait for the board, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Mandatory declarations match the approved label
- [ ] Claims checked
- [ ] Per-unit price shown
- [ ] Top 5 objections answered

## References
- coreyhaines31/marketingskills `copywriting` and `cro` skills (MIT) — 2026-12

_Used by: store-manager_
