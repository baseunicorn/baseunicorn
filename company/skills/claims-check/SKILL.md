---
name: Claims check
slug: claims-check
description: Screen marketing and label claims against the pack and claims ledger before they go live.
status: draft
packs:
  - global-packaged-goods
tools: []
approval: required before publishing claims
source: original
---

# Claims check

## Steps
1. Run compliance-engine.check_claims.
2. For each claim: allowed category? evidence in ledger? wording fine?
3. Suggest compliant rewrites.

## Decision rules
- Disease/cure/treat language → remove.
- No evidence → don't publish.

## Output
Claims table with verdicts.

## Approval
Required: required before publishing claims. Write the request with what, why, cost, expected impact and the alternative, then wait for the board.

## Quality checklist
- [ ] Every external fact has a source and date
- [ ] Numbers add up (show the working)
- [ ] Nothing irreversible done without approval

_Used by: compliance-officer_
