---
name: Checkout and cod rules
slug: checkout-and-cod-rules
description: Configure checkout payment options and COD rules to balance conversion and RTO.
status: draft
packs:
  - global-packaged-goods
tools: []
approval: required before changing checkout
source: original
---

# Checkout and cod rules

## Steps
1. Set COD eligibility by pincode risk and order value.
2. Prepaid incentives within break-even (in-cod-to-prepaid).

## Decision rules
- Changes are A/B tested where possible.

## Output
Checkout rule set.

## Approval
Required: required before changing checkout. Write the request with what, why, cost, expected impact and the alternative, then wait for the board.

## Quality checklist
- [ ] Every external fact has a source and date
- [ ] Numbers add up (show the working)
- [ ] Nothing irreversible done without approval

_Used by: store-manager_
