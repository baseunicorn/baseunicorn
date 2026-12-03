---
name: Quote comparison
slug: quote-comparison
description: Normalise manufacturer quotes into one landed-cost comparison so the cheapest-looking quote doesn't win by hiding costs.
status: ready
packs:
  - global-packaged-goods
tools:
  - record_decision
approval: required before selecting a supplier or paying any advance
source: original
reviewed_by: pending — Varun to confirm thresholds
---

# Quote comparison

## When to use
- Quotes arrive from an RFQ (rfq-contract-manufacturer, packaging-sourcing)
- Re-benchmarking a running supplier

## Inputs
- Quotes (PDF, email, WhatsApp) — extract with Haiku into the standard fields
- The RFQ fields so every quote is compared on the same spec and volumes
- Freight estimate to your warehouse

## Steps
1. Extract each quote into: price per unit at each volume tier, what's included (packaging, label, testing, COA, freight, GST), MOQ, lead time (first + repeat), advance %, payment terms, validity date.
2. Normalise to landed cost per unit at YOUR planned volume: add anything excluded (e.g. testing ₹40k per batch ÷ units; packaging if brand-supplied; freight).
3. Add the cost of cash: advance % × order value × (lead time in months) × 1.5%/month.
4. Rank on landed cost, then on risk (advance, track record, licence, lead time).
5. Show the decision table and the recommendation.

## Decision rules (starting points — tune weekly)
- Quotes not on the same spec → send back; never compare a 20 g-protein scoop with a 24 g one.
- A quote more than 25% below the median → ask what's different (actives grade, overage, testing). Cheap usually means spec drift.
- Advance above 50% with no prior orders → negotiate (moq-negotiation-prep) or prefer an alternative within 5% cost.
- Lead time longer than your stock cover at launch + 30 days → risk flag.

## Output
Comparison table (supplier · price at tier · inclusions · normalised landed cost · MOQ · lead time · advance · cost of cash · risk) and a recommendation, saved to brand-graph RFQ quotes.

## Approval
Request text: "Select <supplier> at <landed cost>/unit (vs <next> at <cost>). Advance <x>% = <₹>. Approve selection (no payment yet)?"
Never self-approve. Wait for the board's decision, then `brand-graph.record_decision`.

## Quality checklist
- [ ] All quotes on the same spec and tier
- [ ] Exclusions added back
- [ ] Validity dates noted
- [ ] Nothing irreversible done without approval

_Used by: sourcing-manager_
