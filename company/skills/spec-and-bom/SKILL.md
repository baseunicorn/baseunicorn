---
name: Spec and bom
slug: spec-and-bom
description: Draft the product specification and bill of materials for a SKU.
status: draft
packs:
  - global-packaged-goods
tools: []
approval: required before sending to manufacturers
source: original
---

# Spec and bom

## Steps
1. Specify format, dose/size, actives with amounts and tolerances, excipients, flavour, physical specs.
2. BOM: every component with spec, quantity per unit and target cost.
3. Check ingredient limits against the pack (ingredient-research).

## Decision rules
- Every active has a source grade and a test method.
- Overage policy agreed with the formulator.

## Output
Spec and BOM via brand-graph upsert_sku.

## Approval
Required: required before sending to manufacturers. Write the request with what, why, cost, expected impact and the alternative, then wait for the board.

## Quality checklist
- [ ] Every external fact has a source and date
- [ ] Numbers add up (show the working)
- [ ] Nothing irreversible done without approval

_Used by: formulation-scientist_
