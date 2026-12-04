---
name: Payables
slug: payables
description: Manage supplier payables and payment runs.
status: draft
packs:
  - global-packaged-goods
tools: []
approval: every payment needs approval
source: original
---

# Payables

## Steps
1. Match invoice to PO and GRN; schedule by terms.

## Decision rules
- Three-way match required.

## Output
Payment run proposal.

## Approval
Required: every payment needs approval. Write the request with what, why, cost, expected impact and the alternative, then wait for the board.

## Quality checklist
- [ ] Every external fact has a source and date
- [ ] Numbers add up (show the working)
- [ ] Nothing irreversible done without approval

_Used by: accountant_
