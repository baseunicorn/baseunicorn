---
name: Quick commerce po recon (India)
slug: in-quick-commerce-po-recon
description: Reconcile quick-commerce POs, GRNs, invoices and payouts to recover short payments.
status: draft
packs:
  - in-food-supplements
  - global-packaged-goods
tools: []
approval: required before raising disputes with financial impact
source: original
---

# Quick commerce po recon (India)

## Steps
1. Match PO → shipped → GRN → invoice → payout line by line.
2. Flag shortages, rejections, expiry claims and deductions.
3. Raise disputes with evidence within the platform window.

## Decision rules
- Disputes raised within the window or the money is lost.

## Output
Recon sheet + dispute list.

## Approval
Required: required before raising disputes with financial impact. Write the request with what, why, cost, expected impact and the alternative, then wait for the board.

## Quality checklist
- [ ] Every external fact has a source and date
- [ ] Numbers add up (show the working)
- [ ] Nothing irreversible done without approval

_Used by: marketplace-manager_
