# Good first issues for launch day (task 18)

Draft issues to open on `<ORG>/baseunicorn` once the repo is under the org. Each gets the label `good first issue` plus the area label shown.
Create them with the GitHub CLI after the transfer (Claude Code can do this on request).

| # | Title | Labels | Scope |
|---|---|---|---|
| 1 | Pack stub: `us-food-supplements` (FDA DSHEA labelling) | pack | `PACK.md` + ≥10 rules citing 21 CFR 101.36 and FTC guidance, each with `source:` + `as_of:` |
| 2 | Pack stub: `uk-cosmetics` (UK Cosmetics Regulation, OPSS) | pack | Same shape as `in-food-supplements`. Unverified rules are fine if marked `status: unverified` |
| 3 | Pack stub: `ae-food-supplements` (UAE, MoIAT / Dubai Municipality) | pack | Registration, Arabic labelling, claims |
| 4 | Pack stub: `in-cosmetics` (CDSCO, Cosmetics Rules 2020, Legal Metrology) | pack | Reuse the India Legal Metrology rules by reference |
| 5 | Pack stub: `in-pet-food` (BIS / FSSAI scope check, labelling) | pack | Start with a scope note: which regulator applies, with citations |
| 6 | Pack stub: `id-food-supplements` (Indonesia BPOM) | pack | Registration + halal labelling rules |
| 7 | Sharpen draft skill: `returns-and-exchanges` | skill | Add real thresholds (return window, restocking %, fraud rules) and a checklist. Flip `status` to ready once reviewed |
| 8 | Sharpen draft skill: `review-replies` | skill | Reply rules by star rating, escalation triggers, 3 worked examples |
| 9 | Sharpen draft skill: `promo-calendar` | skill | Country-neutral calendar logic + margin guardrail per promo; India dates belong in the pack |
| 10 | Sharpen draft skill: `email-flows` | skill | Welcome / abandoned cart / post-purchase flow specs with timings and benchmark rates. Sending must stop for approval |
| 11 | Add 5 verified suppliers to the seed CSV | supplier-graph | Each row needs a checkable licence number and a public source. No personal phone numbers or emails |
| 12 | `compliance-engine`: test for an `unverified` rule never returning BLOCKED | mcp, tests | Add a vitest case in `packages/mcp/test/compliance.test.ts` |
| 13 | `supplier-graph`: tests for `verify_gstin` with valid and invalid check digits | mcp, tests | Use documented sample GSTINs, not real businesses |
| 14 | Record the README demo GIF | docs | Idea → brand kit → hire → first approval, under 20 s, saved to `docs/assets/demo.gif` |
| 15 | Translate the brand-kit compliance disclaimer into Hindi | web, i18n | One string, reviewed by a native speaker |

Ground rules to paste into every pack and skill issue:
> Every rule needs a `source:` URL to the primary text and an `as_of:` date, or `status: unverified`. Anything that spends money, messages third parties, publishes, signs, files or changes prices must stop for a board approval. See CONTRIBUTING.md.
