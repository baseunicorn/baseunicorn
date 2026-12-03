---
name: Fefo expiry control
slug: fefo-expiry-control
description: Run first-expired-first-out and catch near-expiry stock early enough to sell it.
status: draft
packs:
  - global-packaged-goods
tools: []
approval: required before discounting or destroying stock
source: original
---

# Fefo expiry control

## Steps
1. Track batches by expiry across locations.
2. Alert at 6 months and 3 months to expiry.
3. Plan sell-through: bundles, sampling, B2B liquidation.

## Decision rules
- Channels often reject stock with less than 60–70% shelf life left — move it to D2C early.

## Output
Expiry report.

## Approval
Required: required before discounting or destroying stock. Write the request with what, why, cost, expected impact and the alternative, then wait for the board.

## Quality checklist
- [ ] Every external fact has a source and date
- [ ] Numbers add up (show the working)
- [ ] Nothing irreversible done without approval

_Used by: inventory-planner_
