---
name: Cod to prepaid (India)
slug: in-cod-to-prepaid
description: Shift Indian D2C orders from cash-on-delivery to prepaid with nudges that cost less than the RTO they prevent.
status: ready
packs:
  - in-food-supplements
tools:
  - record_decision
approval: required to change checkout payment options, incentives or COD fees
source: original
reviewed_by: pending — Varun to confirm thresholds
---

# Cod to prepaid (India)

## When to use
- COD share above 40% or RTO above 15%
- Weekly review alongside in-ndr-rto-recovery

## Inputs
- Orders by payment mode, pincode, campaign and RTO outcome (last 60 days)
- RTO cost per order (forward + reverse freight + handling + damaged stock)
- Checkout app capabilities (partial COD, prepaid discount, COD fee, OTP)

## Steps
1. Measure: COD share, RTO% COD vs prepaid, RTO cost per COD order. Typical Indian data shows COD RTO many times prepaid RTO.
2. Compute break-even incentive: max prepaid discount = P(RTO|COD) × RTO cost − P(RTO|prepaid) × RTO cost. E.g. 25% × ₹300 − 4% × ₹300 ≈ ₹63 per order.
3. Test nudges in order of cost: (1) prepaid-first checkout layout + UPI intent; (2) 'prepaid ships first'; (3) small prepaid discount within break-even; (4) COD fee ₹29–49; (5) partial COD (₹99 upfront) on risky pincodes; (6) COD → prepaid conversion message after order via WhatsApp with a link.
4. Run each as an A/B for 2 weeks or 1,000 orders, whichever is first; measure net delivered revenue, not conversion alone.
5. Roll out winners; keep COD for low-risk pincodes and repeat customers with delivered history.

## Decision rules (starting points — tune weekly)
- Prepaid incentive must stay below break-even per order.
- Conversion drop is acceptable if delivered orders × CM rise — judge on delivered CM.
- Repeat customers with 2+ delivered COD orders keep COD.
- Pincodes with RTO > 30% → partial COD or prepaid only (also in in-ndr-rto-recovery).

## Output
A weekly COD→prepaid report (COD share, RTO by mode, tests running, ₹ saved) and approval requests for rule changes.

## Approval
Request text: "Change checkout: <rule> (e.g. ₹39 COD fee, 5% prepaid discount). Break-even <₹>/order; expected RTO −<x> pts. Approve?"
Never self-approve. Wait for the board's decision, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Break-even computed from your own RTO cost
- [ ] Judged on delivered CM
- [ ] Repeat-customer exception applied
- [ ] Nothing irreversible done without approval

## References
- ClickPost ecommerce RTO statistics (2026) — industry benchmark, verify against your own data

_Used by: retention-marketer_
