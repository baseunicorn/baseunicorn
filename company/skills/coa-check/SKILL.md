---
name: Coa check
slug: coa-check
description: Check every certificate of analysis (COA) against the approved spec before a batch is released, and catch the failures that make labels lie.
status: ready
packs:
  - global-packaged-goods
  - in-food-supplements
tools:
  - record_decision
approval: batch release always needs human sign-off (batch-release)
source: original
reviewed_by: pending — Varun to confirm thresholds
---

# Coa check

## When to use
- Every incoming batch of finished goods, before it is sold
- Every incoming lot of active raw material for brand-owned formulas
- When a third-party (NABL/ISO 17025) test result arrives

## Inputs
- The COA (PDF/photo) — extract fields with Haiku into a table
- The approved spec from brand-graph (actives with targets and tolerances, micro limits, heavy metals, moisture, pH, physical description)
- Label claims from the claims ledger

## Steps
1. Confirm the COA is for this batch: batch number, product name, manufacturing and expiry dates match the batch record and the carton.
2. Confirm the lab: in-house or third-party; accreditation and scope (an NABL/ISO 17025 lab accredited for that test method). In-house-only COAs get a 'verify' flag on the first 3 batches.
3. Line up each parameter against spec: result, unit, method, limit. Mark pass/fail/missing.
4. Check actives against label claims: assay ≥ 100% of label claim at release is a common target for supplements so the product still meets the claim at end of shelf life (confirm your overage policy with the formulator).
5. Check microbiology (TPC, yeast & mould, E. coli, Salmonella, S. aureus as applicable) and heavy metals (Pb, As, Cd, Hg) against the pack's limits.
6. Write the verdict and hand to batch-release.

## Decision rules (starting points — tune weekly)
- Any active below label claim → FAIL. Do not release; request retest at a third-party lab.
- Micro or heavy metals over limit → FAIL and quarantine. Start recall-playbook if any units have shipped.
- Missing parameter that the spec requires → HOLD until provided.
- Results identical to the decimal across 3+ consecutive batches → suspicious; request a third-party test.
- COA older than the batch or dated before manufacture → reject the document.

## Output
A COA check table (parameter · spec · result · status · method · lab), verdict PASS / HOLD / FAIL, stored with the batch in brand-graph and linked from the claims ledger.

## Approval
Request text: "COA for batch <n> of <SKU>: <PASS/HOLD/FAIL>. <k> parameters checked, <issues>. Approve release / request retest?"
Never self-approve. Wait for the board's decision, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Batch numbers match
- [ ] Lab accreditation and scope recorded
- [ ] Every label claim has a matching assay result
- [ ] Nothing irreversible done without approval

## References
- FSSAI notified/NABL-accredited labs — https://nabl-india.org (directory)
- Pack limits in company/packs/<pack>/rules

_Used by: qa-specialist_
