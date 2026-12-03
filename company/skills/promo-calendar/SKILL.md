---
name: "promo-calendar"
description: "Plan promotions around the year's sale events and launches with a margin floor on every offer, real (not fake) urgency, and stock ready before the date."
status: "ready"
reviewed_by: "pending — Varun to confirm thresholds"
packs: [global-packaged-goods]
source: "adapted from coreyhaines31/marketingskills (MIT) — offers, launch"
approval: "required before any promotion, discount code or sale price goes live"
---

# Promo calendar

## When to use
- Quarterly planning (12 weeks ahead), monthly review
- A marketplace or quick-commerce platform invites us into a sale event

## Inputs
- Market sale calendar for each selling country (national holidays, festive season, platform sale days); the active pack lists local events
- Contribution margin per SKU per channel; stock cover and inbound POs (`reorder-planning`)
- Last year's / last event's results if any

## Steps
1. List events for the quarter and pick a maximum of one major promotion per month plus one launch. Skip the rest.
2. Design each offer with the value equation: raise the dream outcome and proof, cut time and effort, before cutting price. Order of preference:
   1. Gift with purchase or bundle (protects price perception)
   2. Free shipping threshold drop
   3. Tiered offer (spend X, get Y)
   4. Straight % discount (last resort)
3. Compute CM2 per order at the offer price per channel; it must stay at or above the promo margin floor.
4. Stock: units needed = baseline daily units × event days × expected uplift (start with 2–3× for a major event) + 14 days of post-event baseline. Raise POs in time for the supplier lead time.
5. Build the run sheet: dates/times, codes, landing page, emails/WhatsApp (`email-flows`, `whatsapp-flows`), ads, creator posts, ops readiness (packing capacity, courier pickups).
6. After the event: report incremental orders vs baseline, CM2, new vs returning, post-event dip, and stock left.

## Decision rules
- Promo CM2 floor default: 50% of normal CM2 per order, never below zero after shipping, payment fees and expected returns.
- Urgency must be real: true end dates, true limited stock. No fake countdown timers or invented scarcity.
- Reference/"was" prices must be prices actually charged; follow the pack's price-display rules.
- No more than 25% of a quarter's days on promotion, or customers learn to wait.
- Marketplace sale invites: accept only if the platform-funded portion + our share keeps CM2 above the floor.

## Output
- Quarter calendar (event, dates, offer, SKUs, CM2 at offer, stock plan, owner), run sheet per event, post-event report

## Approval
Request text: "Run <offer> on <channels> from <date> to <date>. CM2 at offer <x> vs floor <y>. Stock <units> covers <days>. Approve?"
Never self-approve. Wait for the board, then `brand-graph.record_decision`.

## Quality checklist
- [ ] CM2 at offer above the floor, per channel
- [ ] Stock and POs timed to lead time
- [ ] No fake urgency or reference prices
- [ ] Post-event report filed

## References
- coreyhaines31/marketingskills `offers` and `launch` skills (MIT) — 2026-12

_Used by: store-manager_
