---
name: "whatsapp-flows"
description: "Build WhatsApp utility and marketing flows through a Business Solution Provider (BSP), with opt-in, template approval, per-message cost control and quality-rating protection."
status: "ready"
reviewed_by: "pending — Varun to confirm thresholds"
packs: [global-packaged-goods]
source: "adapted from coreyhaines31/marketingskills (MIT) — sms"
approval: "required before switching on any flow or sending any marketing broadcast"
---

# WhatsApp flows

## When to use
- Markets where customers prefer WhatsApp to email (common in India, Brazil, Indonesia, much of the Middle East and Africa)
- Order updates and COD confirmation (utility), replenishment reminders and win-back (marketing)
- Not for US marketing: Meta has restricted marketing-template delivery to US numbers; use email/SMS there (check current status)

## Inputs
- BSP account (official WhatsApp Business Platform) with a verified business and display name
- Opt-in records per phone number with date and source
- Order and shipping events; days-of-supply per SKU (from `email-flows`)

## Steps
1. Know the rules before building:
   - Free-form replies only within 24 h of the customer's last message; outside it, only Meta-approved templates.
   - Template categories: utility (order updates), marketing (anything promotional, including cart reminders), authentication (OTP).
   - Marketing templates are charged per message; check current rates by country on Meta's pricing page before budgeting.
   - Blocks and reports lower the quality rating and can cut daily messaging limits.
2. Collect opt-in explicitly (checkbox at checkout or a click-to-WhatsApp entry), stating that they'll get order updates and offers.
3. Build flows:

   | Flow | Category | Trigger | Content |
   |---|---|---|---|
   | Order confirmed | Utility | Order placed | Order summary, delivery estimate |
   | COD confirmation | Utility | COD order | Confirm / cancel buttons (see `in-cod-to-prepaid` for India) |
   | Shipped / out for delivery | Utility | Courier events | Tracking link |
   | How to use | Utility | Delivered | Dose/usage, one tip |
   | Replenishment | Marketing | Supply days − 5 | Reorder button |
   | Win-back | Marketing | 2× reorder gap | One reminder, one offer max |

4. Write templates: ≤ 2 short paragraphs, brand name first, one button, opt-out line on marketing templates. Submit for approval via the BSP.
5. Monitor weekly: delivery rate, read rate, click rate, orders, cost per order, block rate, quality rating.

## Decision rules
- Marketing messages only to numbers with a recorded opt-in; honour "STOP" immediately.
- Max 4 marketing messages per customer per month.
- Quality rating drops to medium → pause marketing broadcasts and review the last 3 sends.
- Marketing flow cost per order > 30% of the email flow's equivalent with no extra orders → shift volume to email.
- Follow the active pack's consent and privacy rules for phone data.

## Output
- Template set with approval status, flow map, weekly report (sends, cost, orders, block rate, quality rating)

## Approval
Request text: "Switch on <flow>/send broadcast to <n> opted-in numbers. Est. cost <x> at current per-message rate. Approve?"
Never self-approve. Wait for the board, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Opt-in recorded for every marketing recipient
- [ ] Templates approved and categorised correctly
- [ ] Cost estimated from current Meta rates
- [ ] Quality rating checked weekly

## References
- Meta, WhatsApp Business Platform pricing — https://developers.facebook.com/docs/whatsapp/pricing (as of 2026-12)
- coreyhaines31/marketingskills `sms` skill (MIT) — 2026-12

_Used by: retention-marketer_
