---
name: RFQ to contract manufacturers
slug: rfq-contract-manufacturer
description: Send a structured request for quotation to a shortlist of contract manufacturers (CMs) and collect comparable quotes for a new product or reorder.
status: ready
packs:
  - global-packaged-goods
tools: []
approval: required before any RFQ email/WhatsApp is sent
source: original
reviewed_by: pending — Varun to confirm thresholds
---

# RFQ to contract manufacturers

## When to use
- After `product-brief` and `spec-and-bom` are approved, and `find-contract-manufacturer` has produced a shortlist of 3–6 CMs
- For reorders when price, MOQ or lead time needs re-benchmarking (every 6 months, or after a raw-material price move of more than 10%)

## Inputs
- Approved spec/BOM: format, dosage or size, actives and percentages, excipients, flavour, pack size, target cost per unit
- Volumes: launch MOQ you can afford, plus 3-month and 12-month forecasts
- Shortlist from `supplier-graph` with licence status (for example the FSSAI licence number for food and supplements, the manufacturing licence number for cosmetics)

## Steps
1. Build one RFQ document per product from the template below. Keep it identical for every CM so quotes compare like for like.
2. Ask every CM for the same fields: price per unit at 3 volume tiers, MOQ, lead time (first batch and repeat), payment terms (advance %), who supplies packaging, testing included (in-house or third-party COA), stability data, formula ownership and tech-transfer terms, licence numbers and certifications.
3. Draft the message for each CM with `draft_rfq`, by email and in a short WhatsApp version. Then call `send_supplier_message` once per CM: each send is its own founder approval, so the founder can drop one CM without blocking the rest. **Nothing is sent before the founder approves.**
4. Log each RFQ in the brand graph `rfqs/<id>` with its status. Follow up after 3 working days, then again after 7.
5. When quotes arrive, extract them into the standard table (use Haiku for extraction) and hand over to `quote-comparison`.

## RFQ template (fields)
Product name and format · spec/BOM attached · pack size · label/packaging supplied by brand or CM · volumes (tier 1/2/3) · target landed cost · required certifications · testing and COA expectations · sample timeline · delivery location · payment terms requested · NDA required (yes/no) · contact.

## Decision rules
- No valid licence or registration visible: exclude, or mark "verify before sample".
- An MOQ more than 2× your launch budget allows: ask for a trial-batch price before excluding.
- More than 50% advance with no track record: flag as a risk in `quote-comparison`.
- The CM insists on owning the formula: flag it. Prefer brand-owned formulas or a clear tech-transfer fee.

## Output
`rfqs/<id>` records, the sent messages (after approval), and a quote table ready for `quote-comparison`.

## Approval
"Send RFQ for <product> to <n> manufacturers (<names>)? No money is committed by this step."

## Varun to add (playbook)
- Typical MOQs, advance percentages and lead times you have actually seen, by format
- Red flags you learned the hard way
- Which questions save the most back-and-forth
