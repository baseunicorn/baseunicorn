---
name: Epr packaging calc
slug: epr-packaging-calc
description: Calculate EPR obligations for packaging placed on the market and plan compliance.
status: draft
packs:
  - global-packaged-goods
tools: []
approval: required before buying EPR certificates or filing
source: original
---

# Epr packaging calc

## Steps
1. Inventory packaging by material and category (rigid, flexible, multilayer) per SKU × units sold.
2. Compute obligation per pack rules (IN-EPR-001 for India).
3. Plan registration and certificate purchase; add filing dates to compliance-calendar.

## Decision rules
- Unverified pack rules are confirmed with a consultant before filing.

## Output
EPR worksheet + calendar entries.

## Approval
Required: required before buying EPR certificates or filing. Write the request with what, why, cost, expected impact and the alternative, then wait for the board.

## Quality checklist
- [ ] Every external fact has a source and date
- [ ] Numbers add up (show the working)
- [ ] Nothing irreversible done without approval

_Used by: packaging-manager_
