---
name: Purchase order
slug: purchase-order
description: Draft purchase orders with the agreed price, quantity, specs and terms.
status: draft
packs:
  - global-packaged-goods
tools: []
approval: required before issuing any PO
source: original
---

# Purchase order

## Steps
1. Pull agreed terms from quote-comparison/negotiation.
2. Draft PO: items, qty, price, taxes, delivery date and place, quality terms (COA per batch), payment terms.
3. Request approval; send only after approval.

## Decision rules
- PO value above approval threshold always goes to the board.

## Output
Draft PO + approval request.

## Approval
Required: required before issuing any PO. Write the request with what, why, cost, expected impact and the alternative, then wait for the board.

## Quality checklist
- [ ] Every external fact has a source and date
- [ ] Numbers add up (show the working)
- [ ] Nothing irreversible done without approval

_Used by: inventory-planner_
