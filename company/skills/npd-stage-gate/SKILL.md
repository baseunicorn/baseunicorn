---
name: Npd stage gate
slug: npd-stage-gate
description: Run new products through stage gates (brief → samples → tests → label & licence → pilot → launch) with clear pass criteria.
status: draft
packs:
  - global-packaged-goods
tools: []
approval: every gate is a board approval
source: original
---

# Npd stage gate

## Steps
1. Gate 1 brief approved; Gate 2 sample chosen (sample-evaluation); Gate 3 tests passed (coa-check, stability); Gate 4 label PASS + licences in place; Gate 5 pilot batch released (batch-release); Gate 6 launch.
2. At each gate: checklist, evidence, open risks, cost to next gate.
3. Track dates; flag slips > 7 days.

## Decision rules
- Never skip a gate to hit a date.
- A failed gate returns to the previous one with a specific fix.

## Output
Gate tracker in brand-graph.

## Approval
Required: every gate is a board approval. Write the request with what, why, cost, expected impact and the alternative, then wait for the board.

## Quality checklist
- [ ] Every external fact has a source and date
- [ ] Numbers add up (show the working)
- [ ] Nothing irreversible done without approval

_Used by: product-lead_
