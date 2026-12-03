---
name: Channel margmodel
slug: channel-margin-model
description: Model contribution margin per channel for every SKU so channel decisions follow the money.
status: draft
packs:
  - global-packaged-goods
tools: []
approval: none
source: original
---

# Channel margmodel

## Steps
1. Pull current fee cards and shipping rates; compute per-channel CM1/CM2 per SKU.
2. Highlight SKUs that lose money on a channel.
3. Recommend channel-SKU mix changes.

## Decision rules
- Recheck when any fee card changes.

## Output
Channel × SKU margin matrix in brand-graph.

## Approval
None needed to prepare the work.

## Quality checklist
- [ ] Every external fact has a source and date
- [ ] Numbers add up (show the working)
- [ ] Nothing irreversible done without approval

_Used by: pricing-analyst_
