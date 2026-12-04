---
name: Returns logistics
slug: returns-logistics
description: Run reverse logistics and restock or write off returned goods.
status: draft
packs:
  - global-packaged-goods
tools: []
approval: none
source: original
---

# Returns logistics

## Steps
1. Track reverse pickups; inspect; restock or quarantine.

## Decision rules
- Expired/damaged items written off with record.

## Output
Returns log.

## Approval
None needed to prepare the work.

## Quality checklist
- [ ] Every external fact has a source and date
- [ ] Numbers add up (show the working)
- [ ] Nothing irreversible done without approval

_Used by: logistics-coordinator_
