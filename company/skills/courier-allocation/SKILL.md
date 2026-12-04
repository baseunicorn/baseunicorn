---
name: Courier allocation
slug: courier-allocation
description: Allocate couriers by lane performance, not just price.
status: draft
packs:
  - global-packaged-goods
tools: []
approval: none
source: original
---

# Courier allocation

## Steps
1. Score couriers by delivery %, RTO %, speed, fake-attempt rate per lane.
2. Update allocation rules weekly.

## Decision rules
- Fake-attempt rate > 5% → shift volume.

## Output
Allocation rules.

## Approval
None needed to prepare the work.

## Quality checklist
- [ ] Every external fact has a source and date
- [ ] Numbers add up (show the working)
- [ ] Nothing irreversible done without approval

_Used by: logistics-coordinator_
