---
name: Claims ledger
slug: claims-ledger
description: Keep a ledger of every factual claim the brand makes or relies on, with its source and date.
status: draft
packs:
  - global-packaged-goods
tools: []
approval: none
source: original
---

# Claims ledger

## Steps
1. For each claim (market fact, product claim, testimonial): add_claim with value, source URL and as_of.
2. Link product claims to the COA/test report.
3. Monthly: flag claims older than 12 months for refresh.

## Decision rules
- No source → the claim can't be used in marketing.
- Product claims need a test report, not a supplier's word.

## Output
brand-graph claims ledger.

## Approval
None needed to prepare the work.

## Quality checklist
- [ ] Every external fact has a source and date
- [ ] Numbers add up (show the working)
- [ ] Nothing irreversible done without approval

_Used by: market-researcher_
