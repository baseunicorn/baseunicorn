---
name: "loyalty-and-referral"
description: "Design customer referral and loyalty programs whose rewards cost less than the margin they bring back, and prevent subscription churn."
status: "ready"
reviewed_by: "pending — Varun to confirm thresholds"
packs: [global-packaged-goods]
source: "adapted from coreyhaines31/marketingskills (MIT) — referrals, churn-prevention"
approval: "required before launching or changing rewards, points value or subscription save offers"
---

# Loyalty and referral

## When to use
- Repeat rate is known (3+ months of data) and NPS ≥ 30; referral programs don't fix a product people don't recommend
- Subscription churn above 10% a month

## Inputs
- Cohort repeat rate and 6-month value (`cohort-ltv`), contribution margin per order
- NPS and "how did you hear about us" answers (`nps-and-surveys`)
- Subscription cancel reasons

## Steps
1. Referral first, points later. Referral is cheaper and measurable; points programs only pay when customers buy 4+ times a year.
2. Referral design:
   - Trigger moments: after delivery + first result, after a 5-star review, after NPS 9–10.
   - Two-sided reward: friend gets a first-order benefit, referrer gets credit after the friend's order is delivered.
   - Size: total reward ≤ 50% of paid CAC. Example: CAC 800 → friend 200 off, referrer 200 credit.
   - Share via WhatsApp/SMS link and a personal code.
3. Loyalty (only if 4+ orders/year is common): earn on net spend, tiers at clear thresholds, rewards as product or early access before discounts. Points value 3–5% of spend.
4. Subscription churn:
   - Cancel flow: 1-question exit survey → offer matched to the reason (too much product → skip/pause; price → swap to value pack; didn't work → usage guide + support call).
   - Failed payments: retry on day 1, 3, 5, 7 with a reminder each time and a one-click update link.
5. Measure monthly: share of new customers from referral, referral reward cost per new customer, repeat rate of referred vs paid customers, subscription save rate.

## Decision rules
- Reward only after the referred order is delivered and past the return window.
- Block self-referrals (same address, phone or payment method).
- If referred customers repeat ≥ paid customers, raise the referral budget before raising paid spend.
- Save offers: max one per customer per 6 months; never a bigger discount than new customers get.
- Kill a points program whose redemption cost exceeds 5% of revenue without a repeat-rate lift.

## Output
- Program spec (triggers, rewards, rules, fraud checks), monthly report, cancel-flow script

## Approval
Request text: "Launch referral: friend <x>, referrer <y>, cost per new customer <z> vs CAC <c>. Approve?"
Never self-approve. Wait for the board, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Reward cost < 50% of CAC
- [ ] Self-referral checks in place
- [ ] Payout after delivery + return window
- [ ] Save offers capped

## References
- coreyhaines31/marketingskills `referrals` and `churn-prevention` skills (MIT) — 2026-12

_Used by: retention-marketer_
