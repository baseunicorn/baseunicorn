---
name: Shipping setup
slug: shipping-setup
description: Set up shipping aggregator, rate cards, packaging and pickup.
status: draft
packs:
  - global-packaged-goods
tools: []
approval: contract changes need approval
source: original
---

# Shipping setup

## Steps
1. Integrate aggregator; set weight slabs; test labels.

## Decision rules
- Volumetric weight checked for every pack.

## Output
Shipping config.

## Approval
Required: contract changes need approval. Write the request with what, why, cost, expected impact and the alternative, then wait for the board.

## Quality checklist
- [ ] Every external fact has a source and date
- [ ] Numbers add up (show the working)
- [ ] Nothing irreversible done without approval

_Used by: ops-lead_
