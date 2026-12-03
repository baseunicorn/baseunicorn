---
name: Find contract manufacturer
slug: find-contract-manufacturer
description: Build a vetted shortlist of 3–6 contract manufacturers for a product, with licences verified before anyone asks for samples.
status: ready
packs:
  - global-packaged-goods
  - in-food-supplements
tools:
  - record_decision
  - search_suppliers
  - verify_gstin
  - verify_licence
approval: required before contacting manufacturers (outreach is a third-party message)
source: original
reviewed_by: pending — Varun to confirm thresholds
---

# Find contract manufacturer

## When to use
- After the product brief and spec draft are approved
- When an existing CM fails on quality, capacity or price

## Inputs
- Spec/BOM (format, actives, pack size), target volumes and target cost
- supplier-graph.search_suppliers results (verified seed + official registries + discovery links)
- Location preference (freight to your warehouse matters: inbound can be 3–8% of COGS)

## Steps
1. Run `supplier-graph.search_suppliers` with need=cm, the category and location. Start from verified entries; use discovery links for manual search only.
2. For each candidate, verify before contact: licence (`supplier-graph.verify_licence`, e.g. FSSAI 14-digit number on FoSCoS), GSTIN (`verify_gstin`), and that the licence covers the product category and format.
3. Check capability fit: do they already make this format (capsules vs gummies vs powder are different lines)? Ask for 2 reference brands.
4. Score 1–5 on: format fit, licence/quality systems (GMP, ISO 22000/FSSC, third-party audits), MOQ fit, location, responsiveness.
5. Keep 3–6. Hand to rfq-contract-manufacturer.

## Decision rules (starting points — tune weekly)
- No valid licence covering the category → exclude.
- Only makes the format via a sub-contractor → mark 'broker'; acceptable only with the actual plant disclosed and audited.
- MOQ above 2× your first-batch budget → keep only if they offer a trial batch.
- No response in 3 working days to an approved enquiry → drop to backup.

## Output
Shortlist table (name · format fit · licence verified Y/N + link · MOQ · location · score · notes) saved to brand-graph suppliers with status prospect.

## Approval
Request text: "Contact <n> shortlisted manufacturers (<names>) with an enquiry? No commitment is made."
Never self-approve. Wait for the board's decision, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Every licence verified on the official portal
- [ ] No marketplace scraping used
- [ ] Reasons recorded for each exclusion
- [ ] Nothing irreversible done without approval

## References
- FoSCoS — https://foscos.fssai.gov.in
- GST taxpayer search — https://services.gst.gov.in/services/searchtp

_Used by: sourcing-manager_
