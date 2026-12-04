---
name: Payout reconciliation
slug: payout-reconciliation
description: Reconcile payment-gateway and marketplace payouts against orders.
status: draft
packs:
  - global-packaged-goods
tools: []
approval: disputes with money impact need approval
source: original
---

# Payout reconciliation

## Steps
1. Match orders → settlements → bank; flag fee anomalies and missing payouts.

## Decision rules
- Mismatch > 1% → investigate.

## Output
Recon report.

## Approval
Required: disputes with money impact need approval. Write the request with what, why, cost, expected impact and the alternative, then wait for the board.

## Quality checklist
- [ ] Every external fact has a source and date
- [ ] Numbers add up (show the working)
- [ ] Nothing irreversible done without approval

_Used by: accountant_
