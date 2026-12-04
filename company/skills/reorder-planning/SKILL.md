---
name: Reorder planning
slug: reorder-planning
description: Set reorder points and order quantities for every SKU so you never stock out and never sit on expiring stock.
status: ready
packs:
  - global-packaged-goods
tools:
  - record_decision
approval: required before issuing a purchase order
source: original
reviewed_by: pending — Varun to confirm thresholds
---

# Reorder planning

## When to use
- Daily check of stock cover; weekly review of reorder points
- Lead time or demand changes by more than 15%
- Before festive/sale peaks (6–8 weeks ahead)

## Inputs
- Stock on hand and in transit by location (OMS, 3PL, marketplace FBA, quick-commerce warehouses)
- Daily sales by SKU (last 8 weeks) and demand-forecast
- Supplier lead time (order → goods received) and its variability
- Shelf life and minimum remaining shelf life accepted by channels

## Steps
1. Average daily demand D = forecast for the next lead-time window ÷ days.
2. Safety stock = Z × σ(daily demand) × √(lead time days). Use Z = 1.65 (95% service) for hero SKUs, 1.28 (90%) for the tail.
3. Reorder point = D × lead time + safety stock.
4. Order quantity = max(MOQ, D × (review period + lead time) + safety stock − stock on hand − on order), rounded to case packs.
5. Cap by shelf life: never hold more than (shelf life − channel minimum remaining life − 30 days) of demand.
6. When stock ≤ reorder point, draft the PO (purchase-order) and request approval.

## Decision rules (starting points — tune weekly)
- Stock cover < lead time + 7 days on a hero SKU → urgent approval request.
- Quick-commerce and marketplaces often reject inward stock with less than 60–70% shelf life remaining — check each channel's rule and plan FEFO (fefo-expiry-control).
- Cover > 120 days on a SKU with ≤ 18 months shelf life → stop reorders, push sell-through.
- Do not reorder on a SKU with an open quality issue (coa-check HOLD/FAIL).

## Output
Reorder table per SKU (on hand · on order · daily demand · lead time · safety stock · reorder point · suggested qty · cover days) and draft POs, saved to brand-graph.

## Approval
Request text: "Reorder <qty> of <SKU> from <supplier> for <₹>. Cover falls to <d> days on <date> without it. Approve PO?"
Never self-approve. Wait for the board's decision, then `brand-graph.record_decision`.

## Quality checklist
- [ ] All stock locations counted
- [ ] Shelf-life cap applied
- [ ] MOQ and case pack respected
- [ ] Nothing irreversible done without approval

_Used by: inventory-planner, supply-lead_
