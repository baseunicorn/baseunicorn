---
name: Batch release
slug: batch-release
description: Decide whether a finished batch can be sold, based on COA, retained samples and packaging checks.
status: draft
packs:
  - global-packaged-goods
tools: []
approval: release always needs human sign-off
source: original
---

# Batch release

## Steps
1. Confirm coa-check PASS, packaging/label match the approved artwork, batch and dates printed correctly.
2. Check quantities vs PO; record retained samples.
3. Request release approval.

## Decision rules
- Any HOLD/FAIL → quarantine; no exceptions for launch dates.

## Output
Release record in brand-graph.

## Approval
Required: release always needs human sign-off. Write the request with what, why, cost, expected impact and the alternative, then wait for the board.

## Quality checklist
- [ ] Every external fact has a source and date
- [ ] Numbers add up (show the working)
- [ ] Nothing irreversible done without approval

_Used by: qa-specialist_
