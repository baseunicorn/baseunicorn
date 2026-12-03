---
name: Moq negotiation prep
slug: moq-negotiation-prep
description: Prepare the negotiation brief to bring a supplier's MOQ, price or advance down to what a launch budget can carry.
status: ready
packs:
  - global-packaged-goods
tools:
  - record_decision
approval: required before making any offer or commitment
source: original
reviewed_by: pending — Varun to confirm thresholds
---

# Moq negotiation prep

## When to use
- The preferred supplier's MOQ or advance exceeds the first-batch budget
- Reorders where volume has grown 2× since the last price

## Inputs
- quote-comparison table
- First-batch budget and cash runway from finance
- Demand forecast for 6 months (demand-forecast)

## Steps
1. Work out what you can actually commit: units = first-batch budget ÷ landed cost; months of cover = units ÷ forecast monthly sales.
2. Prepare 4 levers, in order of what costs the supplier least: (1) split delivery — commit full MOQ, take it in 2–3 call-offs; (2) shared raw-material lot with your next SKU; (3) higher unit price for a trial batch (often +8–15% for half MOQ); (4) longer commitment (12-month volume letter, non-binding).
3. Prepare the advance ask: 30% advance / 70% on dispatch is common; propose 25/75 or 30% / 70% within 15 days of delivery once you have 2 clean batches.
4. Set walk-away numbers: max price, max MOQ, max advance.
5. Write the talk track and the email.

## Decision rules (starting points — tune weekly)
- Never commit to more than 6 months of forecast cover for a new SKU with shelf life ≤ 24 months.
- A 'trial batch' premium above 20% → compare with the backup supplier before accepting.
- Don't trade formula ownership for a better price.

## Output
A one-page negotiation brief (position, levers, walk-away numbers, draft message) attached to the RFQ in brand-graph.

## Approval
Request text: "Negotiate with <supplier>: ask for <MOQ/price/advance>, walk away above <x>. Approve sending this offer?"
Never self-approve. Wait for the board's decision, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Walk-away numbers set
- [ ] Cash impact shown
- [ ] Shelf life vs cover checked
- [ ] Nothing irreversible done without approval

_Used by: sourcing-manager_
