---
name: Demand forecast
slug: demand-forecast
description: Forecast weekly demand by SKU and channel for inventory and cash planning.
status: draft
packs:
  - global-packaged-goods
tools: []
approval: none
source: original
---

# Demand forecast

## Steps
1. Start with 8–12 weeks of sales; for launches use comparable SKUs or planned marketing.
2. Adjust for promotions, seasonality and new channels.
3. Track forecast error (MAPE) weekly.

## Decision rules
- MAPE > 30% for 3 weeks → revisit method/assumptions.

## Output
Forecast table in brand-graph.

## Approval
None needed to prepare the work.

## Quality checklist
- [ ] Every external fact has a source and date
- [ ] Numbers add up (show the working)
- [ ] Nothing irreversible done without approval

_Used by: inventory-planner_
