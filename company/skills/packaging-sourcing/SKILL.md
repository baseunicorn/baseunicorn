---
name: Packaging sourcing
slug: packaging-sourcing
description: Source primary and secondary packaging that fits the product, the budget and the label rules, with lead times that don't block launch.
status: ready
packs:
  - global-packaged-goods
  - in-food-supplements
tools:
  - record_decision
approval: required before placing packaging orders or paying for print plates/tooling
source: original
reviewed_by: pending — Varun to confirm thresholds
---

# Packaging sourcing

## When to use
- After format and pack size are set in spec-and-bom
- A redesign, a supplier failure or a cost-down project

## Inputs
- Product format, fill weight/volume, shelf life and storage needs (moisture, light, oxygen)
- Brand identity and label design brief
- Volumes (first batch + 12-month forecast)

## Steps
1. Choose the pack type with the CM: e.g. HDPE jar with induction seal and silica sachet for powders/capsules; stand-up pouch with zip (barrier laminate) for powders; PET bottle for liquids; airless pump for actives.
2. Check compatibility: the CM's line must fill this pack (neck size, pouch width). Get a fill trial.
3. RFQ 2–3 packaging vendors via supplier-graph.draft_rfq: price at 2 tiers, MOQ (printed pouches often 5,000–10,000; labels 1,000+), print method (digital for small runs, rotogravure for large), lead time, plate/cylinder costs.
4. Request food-contact / migration compliance declarations where relevant.
5. Run a 1.2 m drop test and a 48-hour leak test on filled samples for D2C.
6. Compute EPR implications (epr-packaging-calc) — mono-material packs are cheaper to comply with.

## Decision rules (starting points — tune weekly)
- First batch under 3,000 units → use stock containers + printed labels/sleeves, not custom printed pouches (avoids cylinder costs and big MOQs).
- Lead time longer than CM lead time → order packaging first; packaging is the most common launch delay.
- Packaging cost above 8% of MRP for supplements (12% for beauty) → simplify (drop the mono-carton, smaller cap).
- Never approve print without a signed-off proof (dieline-and-artwork-handoff) and a PASS from label-check.

## Output
Packaging spec sheet, vendor comparison, test results and the recommended order, saved to brand-graph SKU spec.

## Approval
Request text: "Order <qty> <pack> from <vendor> at <₹/unit>, lead time <d> days, plates/tooling <₹>. Approve?"
Never self-approve. Wait for the board's decision, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Fill trial done
- [ ] Drop/leak test passed
- [ ] Label-check PASS on final artwork
- [ ] Nothing irreversible done without approval

## References
- Indian Institute of Packaging — https://www.iip-in.com

_Used by: packaging-manager_
