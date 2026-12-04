---
name: B2b order desk
slug: b2b-order-desk
description: 'Handle B2B orders: quotes, POs, invoicing, dispatch and follow-up.'
status: draft
packs:
  - global-packaged-goods
tools: []
approval: quotes below floor price need approval
source: original
---

# B2b order desk

## Steps
1. Quote from price list; confirm stock; invoice; dispatch; follow up payment.

## Decision rules
- Credit limits enforced.

## Output
Order log.

## Approval
Required: quotes below floor price need approval. Write the request with what, why, cost, expected impact and the alternative, then wait for the board.

## Quality checklist
- [ ] Every external fact has a source and date
- [ ] Numbers add up (show the working)
- [ ] Nothing irreversible done without approval

_Used by: trade-sales-manager_
