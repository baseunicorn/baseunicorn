---
name: NDR → RTO recovery (India)
slug: in-ndr-rto-recovery
description: Work the daily failed-delivery (NDR) queue for Indian shipments to stop orders returning to origin (RTO), and tighten COD rules from the results.
status: ready
packs:
  - in-food-supplements
  - global-packaged-goods
tools: []
approval: required to change COD rules or offer refunds/discounts above threshold
source: original
reviewed_by: pending — Varun to confirm thresholds
---

# NDR → RTO recovery (India)

## Why this matters
In India, cash-on-delivery orders come back far more often than prepaid ones. ClickPost FY26 data puts COD RTO at 37.51% against 5.28% for prepaid. RTO probability climbs with each failed attempt: about 20% after one NDR, about 45% after two, and about 88.5% after three or more. **The first NDR is the moment to act.** (Source: clickpost.ai ecommerce RTO statistics, 2026.) Each RTO costs roughly ₹285–490 in forward and reverse freight and handling (industry estimates; refine with your own data).

## When to use
- Every morning, and again at 3 pm, on the NDR queue from the shipping aggregator (Shiprocket MCP or another aggregator API)
- Weekly, to review RTO by pincode, courier, payment mode and campaign

## Steps
1. Pull open NDRs: order, reason code, attempt count, pincode, courier, COD amount.
2. Classify each reason with Haiku: customer unavailable, address issue, refused, COD amount not ready, courier fake attempt, or other.
3. Act within 4 hours of the NDR:
   - **Address issue or unavailable:** send a WhatsApp utility template asking the customer to confirm the address and a preferred slot, then push the re-attempt with the corrected address through the aggregator API.
   - **COD not ready:** send a prepaid link with a small incentive. The incentive must be within the approved limit.
   - **Refused:** ask the reason in one tap. If it's a product concern, route to CX. If the order was impulsive, cancel the reattempt to save reverse freight, unless policy says otherwise.
   - **Suspected fake attempt** (customer says nobody came): raise an escalation with the courier and log it against the courier score.
4. After 2 failed attempts with no response, escalate to a call through a human or IVR partner.
5. Update the brand graph: NDR outcome, saved or lost, and its cost.

## Decision rules (starting points; tune weekly)
- Pincode RTO rate over 30% in the last 60 days: show COD only with a partial prepaid amount (for example ₹99), or prepaid only. Changing checkout COD rules needs approval.
- Repeat refuser (the same phone with at least 2 RTOs): prepaid only.
- Courier fake-attempt rate over 5% on a lane: shift allocation (`courier-allocation`).

## Output
A daily NDR log, saved count and ₹ saved, a weekly RTO report by pincode, courier, campaign and payment mode, and recommended COD rule changes sent as an approval request.

## Approval
"Change COD rules: <rule>. Expected RTO impact −<x>pp, conversion impact −<y>%. Approve?"
