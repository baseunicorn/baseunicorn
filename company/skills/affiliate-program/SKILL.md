---
name: "affiliate-program"
description: "Run a commission-based affiliate program for creators, coaches and content sites, with commissions sized from contribution margin and fraud controls."
status: "ready"
reviewed_by: "pending — Varun to confirm thresholds"
packs: [global-packaged-goods]
source: "adapted from coreyhaines31/marketingskills (MIT) — referrals, influencer-marketing"
approval: "required before launching the program, changing commission rates, or paying out"
---

# Affiliate program

## When to use
- After 3 months of sales data (you need a real CAC and repeat rate to size commission)
- When creators who already post about the brand ask for a code
- Not for customer-to-customer referral; that's `loyalty-and-referral`

## Inputs
- Contribution margin per first order and 6-month customer value (`cohort-ltv`)
- Current blended CAC from paid channels
- Affiliate platform or store app (unique links + codes, cookie window, payouts)

## Steps
1. Size the commission: max commission per first order = target CAC − (other costs of the order you'd not otherwise have). Start at 50–70% of paid CAC so affiliates are cheaper than ads.
2. Choose the structure:

   | Partner type | Structure | Starting point |
   |---|---|---|
   | Nano/micro creators | % of net sales, first order only | 10–20% |
   | Coaches, clinics, gyms | % of net sales, first + repeat for 6 months | 8–12% |
   | Content/deal sites | Flat per new customer | ≤ 50% of target CAC |

3. Set terms: 30-day cookie, commission on net sales after returns and RTO, 30-day hold before payout, monthly payouts above a minimum.
4. Give each partner a unique link and a unique code (codes leak to coupon sites; links don't).
5. Recruit from customers and fans first (`creator-discovery`); onboard with a 1-page brief, approved claims list and assets.
6. Monthly: rank affiliates by net revenue and new-customer share; message the top 10 personally; drop the inactive after 90 days.

## Decision rules
- Pay only on net, delivered, non-returned orders.
- Coupon-site affiliates that mostly capture existing customers (new-customer share < 40%) → cut commission to 3–5% or remove.
- No bidding on the brand name in search ads by affiliates.
- Disclosure required on every affiliate post (#ad / paid partnership per the active pack's advertising rules).
- Total affiliate payouts capped at the monthly budget approved by the board.

## Output
- Program terms page, partner brief, commission table, monthly payout report (partner, orders, net sales, new-customer %, commission)

## Approval
Request text: "Launch affiliate program: <rates>, cookie <days>, monthly cap <amount>. Expected CAC <x> vs paid <y>. Approve?" and monthly "Pay <n> affiliates <total>, report attached. Approve?"
Never self-approve. Wait for the board, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Commission below target CAC
- [ ] Payout on net delivered orders only
- [ ] Disclosure rule in the partner brief
- [ ] Payouts approved before money moves

## References
- coreyhaines31/marketingskills `referrals` and `influencer-marketing` skills (MIT) — 2026-12

_Used by: social-and-creator-manager_
