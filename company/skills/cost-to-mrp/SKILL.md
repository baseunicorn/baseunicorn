---
name: Cost to mrp
slug: cost-to-mrp
description: Build the landed-cost and MRP model for a SKU and show contribution margin per channel before anyone commits to a price, a CM or a pack size.
status: ready
packs:
  - global-packaged-goods
tools:
  - cost_to_mrp
  - record_decision
  - upsert_sku
approval: required before an MRP is printed on artwork or published on any channel
source: original
reviewed_by: pending — Varun to confirm thresholds
---

# Cost to mrp

## When to use
- A new SKU after spec-and-bom is drafted, and again when real quotes arrive
- Any input moves more than 5%: raw material, packaging, freight, channel fee card, tax rate
- Before a pack-size or price change

## Inputs
- Quotes from quote-comparison (product cost per unit at the chosen volume tier) and packaging-sourcing
- Tax rate for the HSN code (confirm with the accountant; India MRP is tax-inclusive)
- Channel fee cards: payment gateway, marketplace referral + closing + fulfilment, quick-commerce margin, retail and distributor margins
- Shipping rate card and the expected units per order
- brand-graph: target CM2 per channel and the approval threshold

## Steps
1. Build landed cost per unit: product + primary pack + secondary pack + label + inbound freight (3–5% of goods) + testing amortised over the batch (e.g. ₹40,000 of tests ÷ 3,000 units = ₹13/unit) + shrinkage allowance (1–2%).
2. Work back from a target: MRP candidates at 4×, 5× and 6× landed cost for supplements and beauty, 2.5–3.5× for food and home care, 1.8–2.2× for electronics.
3. For each MRP candidate, call `cost_to_mrp` (deterministic; never do this arithmetic yourself) and read per channel: selling price after the usual discount → net of tax → minus channel fees → minus fulfilment (shipping ÷ units per order, plus RTO provision on COD) → minus landed cost = CM1; minus marketing = CM2.
4. Price-ladder check: compare price per serving / per 100 g against the 3 nearest competitors from competitor-teardown. Note where you sit (value, mid, premium).
5. Pick the MRP with CM2 ≥ 15% on the lead channel and ≥ 5% on every channel you plan to open in the first 90 days. Prefer psychological endings (₹499, ₹999, $24.99).
6. Write the model to brand-graph (`upsert_sku` with mrp and unit_cost) and attach the table to the task.

## Decision rules (starting points — tune weekly)
- Landed cost above 25% of MRP for supplements/beauty, or above 40% for food → the MRP or the spec is wrong. Go back to product-lead before pricing.
- D2C CM2 below 10% at a 25% ad-to-revenue ratio → do not launch D2C-first; launch marketplace-first or redesign the pack (bigger pack, bundle).
- Quick-commerce CM2 below 5% → list only as a visibility play with a cap on units, or skip.
- Never price within 3% of a round number above it (₹1,019 instead of ₹999 loses more conversion than it earns).
- Pack-size rule: AOV must cover shipping at least 6× on D2C (₹70 shipping → AOV ≥ ₹420).

## Output
A table per MRP candidate (channel · selling price · net revenue · fees · fulfilment · landed · CM1 · marketing · CM2 · verdict), the recommended MRP with a one-paragraph rationale, and the assumptions list. Saved to brand-graph and the task.

## Approval
Request text: "Set MRP for <SKU> at <price>. Landed cost <x> (<y>% of MRP). CM2: D2C <a>%, <marketplace> <b>%, <q-com> <c>%. Approve before artwork goes to print?"
Never self-approve. Wait for the board's decision, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Every cost line is a quote or a labelled assumption
- [ ] Tax treatment is right for the country (inclusive in India/UK/EU, exclusive in US/CA)
- [ ] CM2 shown for every planned channel
- [ ] Nothing irreversible done without approval

## References
- Your channel fee cards (Amazon Seller Central fee schedule, Flipkart rate card, quick-commerce term sheets) — attach the version and date you used

_Used by: pricing-analyst_
