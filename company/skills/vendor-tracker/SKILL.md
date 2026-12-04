---
name: Vendor tracker
slug: vendor-tracker
description: Track every partner and vendor — owner, status, contract, next action — so no touchpoint falls through.
status: draft
packs:
  - global-packaged-goods
tools: []
approval: none
source: original
---

# Vendor tracker

## Steps
1. Keep one row per vendor: category, contact, owner agent, contract dates, payment terms, SLA, last contact, next action.
2. Daily: flag vendors with overdue next actions or contracts expiring in 30 days.
3. Weekly: score active vendors (supplier-scorecard for suppliers).

## Decision rules
- Every vendor has exactly one owner agent.
- No next action for 14 days → owner must update or close.

## Output
Vendor table in brand-graph; overdue list in the morning brief.

## Approval
None needed to prepare the work.

## Quality checklist
- [ ] Every external fact has a source and date
- [ ] Numbers add up (show the working)
- [ ] Nothing irreversible done without approval

_Used by: chief-of-staff_
