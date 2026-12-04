# WORKFLOWS.md — what BaseUnicorn runs for a D2C brand

Status: final v1 catalogue · 4 Dec 2026 · Owner: Varun
This is **the product**. Every screen, connector and agent exists to run one of these workflows. Code definitions live in `packages/core/src/workflow-catalog.ts` (validated by `core/workflow.ts`); this file explains why each exists.

## The promise
**Keep Shopify, Zoho, Shiprocket, Razorpay and Meta. BaseUnicorn runs the work between them.** Your tools keep their jobs and their records. Agents do the daily cross-tool chores, you approve anything that spends money or talks to customers, and the dashboard shows what's true, what's leaking and what got done.

## Where we sit (and where we don't)
Shopify's Sidekick now handles in-store work: inventory and product organisation, customer segments, Inbox replies, Flow automations, custom admin apps and proactive suggestions ([Digital Commerce 360](https://www.digitalcommerce360.com/2025/05/08/shopify-sidekick-ai-tool-ecommerce-platform-update/), [Shopify Winter '26](https://www.shopify.com/news/winter-26-edition-renaissance)). **We don't compete inside Shopify.** We own what Sidekick can't see: the courier, the payment gateway, the books, the ad account, the marketplaces and quick commerce, and the money that leaks *between* them. In India that is where most of the loss is.

## Evidence: where Indian D2C brands lose time and money
| Leak | What the data says | Workflow |
|---|---|---|
| COD returns (RTO) | COD orders ended as RTO at 37.51% vs 5.28% for prepaid on ClickPost's FY26 D2C network ([ClickPost](https://www.clickpost.ai/blog/ecommerce-rto-statistics-india)); COD is still ~45% of Indian D2C orders ([base.com](https://base.com/en-IN/blog/d2c-ecommerce-india-statistics-in-2026/)) | W02, W03, W06 |
| Failed delivery handling | NDR re-delivery success of 30% vs 65% is the difference between ~35% and ~17% RTO for COD-heavy brands ([base.com benchmarks](https://www.base.com/en-IN/blog/india-ecommerce-benchmarks-2026-how-brands-reduce-rto-in-india-and-hit-accuracy-sla-targets)) | W03 |
| Repeat returners | Brands that track per-customer RTO find a minority of customers causes most returns ([Shopify Community](https://community.shopify.com/t/how-to-actually-analyse-your-cod-return-data-most-brands-are-looking-at-the-wrong-things/664740)) | W02 |
| "Where is my order?" | ~18% of e-commerce support requests on Gorgias data; others report far higher ([ClickPost](https://www.clickpost.ai/en-us/blog/wismo-statistics)) | W05 |
| Courier weight overcharges | Couriers bill the higher of dead and volumetric weight (L×B×H/5000); tolerance is usually 50–100 g ([Shipway](https://blog.shipway.com/weight-discrepancy-courier-charges-dispute/)) | W07 |
| COD remittance | 7–15 day remittance cycles and short remittances with unexplained deductions ([Shipmozo](https://www.shipmozo.com/blog/top-cod-remittance-problems)) | W09 |
| Gateway payouts | Settled amount differs from order amount because of refunds, fees and adjustments; needs order ↔ gateway ↔ bank matching ([base.com](https://base.com/en-IN/blog/?p=23894)) | W08 |
| Manual work overall | Manual data entry (37%) and figures that don't reconcile (18%) were the top problems operators raised unprompted ([eCommerce Fastlane](https://ecommercefastlane.com/manual-workarounds-draining-ecommerce-teams/)) | All |
| Stockouts | Online out-of-stock rates ~15% vs 8.3% in stores (GMA study via [Motley Fool](https://www.fool.com/investing/2018/07/27/online-retailers-have-an-inventory-problem.aspx)); 62% of consumers say they have switched brands after a stockout ([DOSS study](https://retail-insider.com/?p=199441)) | W14 |
| Ad waste | Vendor estimates put 15–25% of monthly spend on fatigued creative ([Triple Whale](https://www.triplewhale.com/blog/creative-fatigue)); the deeper error is advertising products without product-level margin ([Omniconvert](https://www.omniconvert.com/blog/meta-ads-mistakes/)) | W17 |
| Retention | 55% of Indian D2C brands admit under-investing in retention; repeat rates mostly 10–30% ([Entrepreneur India](https://india.entrepreneur.com/news-and-trends/why-most-indian-d2c-brands-fail-to-cross-inr-100-crore-mark/500862)) | W19 |
| Quick commerce | Brands supplying q-com reconcile hundreds of POs a month against GRNs, damage deductions and different settlement formats per platform ([Terra Insight](https://www.terra-insight.com/insights/quick-commerce-seller-reconciliation-blinkit-zepto-india)) | W21 |

Vendor blog figures are directional, not audited. Workflows report the brand's own numbers, never these benchmarks as fact.

## How to read a workflow
- **Mode:** A = runs on its own and reports; D = drafts, founder approves; T = turns into a task for a person.
- **Needs:** the connectors or imports it requires. Missing ones → the workflow shows "Needs connection" and runs in manual mode where possible.
- **Done when:** the verification. A workflow is not done when an agent writes text.

## Run Pack v1 — the 12 workflows that ship first
| # | Workflow | Trigger | What happens | Mode | Needs | Done when | Value measured as |
|---|---|---|---|---|---|---|---|
| W01 | **Morning brief** | 08:00 daily | Yesterday's orders, CM2, RTO, payouts, stock alerts, ad spend vs margin, pending approvals, 3 actions. Every number has a status chip | A | Shopify (+ any connected) | Brief delivered; numbers match source snapshots | Founder minutes saved (self-reported weekly) |
| W02 | **COD risk check** | New COD order | Deterministic score from pincode RTO history, customer's past RTOs, order value and address quality. Low: ship. Medium: confirmation message. High: hold + offer prepaid | D → A after autonomy | Shopify, Shiprocket history | Order confirmed, converted to prepaid or cancelled, before dispatch | RTO avoided × (forward + reverse freight + COGS lock-up) |
| W03 | **NDR recovery** | Courier NDR event | Classify the reason (deterministic code map), draft the customer contact, request re-attempt or address fix in Shiprocket | D | Shiprocket (+ messaging provider to send) | Delivered or RTO, recorded from courier scans | Re-delivery success rate; RTOs saved × cost |
| W04 | **Stuck order watch** | Hourly | Paid orders not shipped in X h; AWBs not moving for 48 h; lost-in-transit candidates → task or courier escalation draft | T/D | Shopify, Shiprocket | Order moves or claim raised | Orders unstuck; SLA breaches |
| W05 | **WISMO + support drafts** | Ticket/Inbox/WhatsApp message | Look up order + live tracking; draft the reply; proactive delay notice when ETA slips | D → A after autonomy | Shopify, Shiprocket, support inbox | Reply sent or approved | Tickets resolved without founder time |
| W07 | **Courier weight disputes** | Shipping invoice/wallet debit | Compare declared vs charged weight per AWB; beyond tolerance → dispute pack with SKU's packed weight and dimensions | D | Shiprocket | Dispute raised; credit seen in next invoice | ₹ credited back |
| W08 | **Gateway payout reconciliation** | Each Razorpay settlement | Match settlement lines → payments → Shopify orders; flag missing, short or extra; refunds matched | A (exceptions → T) | Razorpay, Shopify | Every line matched or in the exception queue | Unmatched ₹ found and resolved |
| W09 | **COD remittance reconciliation** | Each courier remittance | Delivered COD orders vs remitted amount; flag short or late remittance by AWB | A (exceptions → T) | Shiprocket, Shopify | Every delivered COD order remitted or disputed | ₹ recovered; days of cash stuck |
| W10 | **Daily true P&L** | After each sync | CM1/CM2/CM3 per SKU, per channel, per day with provenance; flags SKUs and campaigns below the margin floor | A | Shopify + costs (+ Shiprocket, Razorpay, Meta) | Snapshot written with formula version | — (foundation) |
| W14 | **Replenishment** | Low days-of-cover event | Deterministic reorder qty (velocity, lead time, MOQ, open POs, cash) → PO draft in Zoho or PDF | D | Shopify, supplier data (+ Zoho) | PO confirmed by supplier | Stockout days avoided × daily CM2 |
| W17 | **Ad spend vs margin watch** | Daily after ads sync | Spend on out-of-stock or negative-CM3 SKUs; fatigue signs (frequency up, CTR down, CPA up) → pause or budget proposal | D | Meta (read), Shopify | Founder decided; change verified in Meta if applied | Spend redirected from negative-margin ads |
| W12 | **Month-end close pack** | 1st of month | Sales, refunds, fees, COD, shipping, ad spend and payouts reconciled; draft entries for Zoho; exception list for the CA | D | Shopify, Razorpay, Shiprocket (+ Zoho) | CA signs off; Zoho read-back matches | Close days; CA hours |

## Wave 2 — after Run Pack v1 is reliable
| # | Workflow | Trigger | What happens | Mode | Needs |
|---|---|---|---|---|---|
| W06 | RTO receipt and restock | RTO delivered to warehouse | QC task → restock in Shopify (approval) → reverse cost booked | T/D | Shiprocket, Shopify |
| W11 | Zoho daily drafts | Daily | Sales summary/invoice drafts; supplier bills from uploaded invoices; never posts without approval | D | Zoho Books |
| W13 | 13-week cash forecast | Weekly | Pending payouts, COD in transit, POs due, ad commitments → runway and cash gaps | A | Razorpay, Shiprocket, Zoho |
| W15 | Ageing and expiry stock | Weekly | Slow movers and near-expiry batches (FEFO) → bundle, discount or channel push proposal within margin floor | D | Shopify, batch data |
| W16 | Supplier follow-up | PO due date − N days | Chase ETA, record confirmations, flag delays to replenishment | D | Email (draft only) |
| W18 | Discount and price guardrail | Discount created / price changed | Blocks or flags anything that takes CM2 below the floor; suggests a safer offer | A/D | Shopify |
| W19 | Retention flows | Delivery, consumption cycle, lapse | Post-purchase, replenishment reminder from the product's usage cycle, win-back; drafts and schedules via the brand's WhatsApp/email provider with consent | D → A | Messaging provider, Shopify |
| W20 | Review and complaint mining | New reviews/tickets | Clusters complaints by SKU/batch → quality or listing tasks | A/T | Reviews, support |
| W21 | Q-com and marketplace recovery | Report upload / settlement | PO → GRN → deductions → settlement; short receipts and wrong deductions → claim pack | D | Report import (Blinkit, Zepto, Instamart, Amazon) |
| W22 | Cross-channel stock health | Hourly | Out of stock on a channel while stock exists elsewhere; listing suppressed → task | T | Shopify + channel data |
| W23 | Compliance calendar | Daily | GST/TDS due dates, licence renewals from the pack → reminders and evidence tasks | A/T | Pack content |
| W24 | Weekly business review | Monday 09:00 | One-page review: what changed, what leaked, what got done, decisions needed | A | All |

## Not ours (Shopify Sidekick, the provider, or a human does it)
Product descriptions and images, theme edits, in-store Flow automations, Shopify-only analytics, ad targeting (Meta/Google automate it), statutory filing (the CA files), and anything needing a portal login or OTP.

## Rules every workflow follows
1. Inputs carry provenance; a stale or conflicting input blocks automatic action, not the proposal.
2. Money, customer messages, price changes, POs and provider writes need approval until the founder raises autonomy for that workflow, and money/legal actions never drop below "notify".
3. Every external write: idempotency key → call → read-back. The outcome ledger records value as `estimated` until the provider confirms it.
4. Each workflow ships with fixtures for its happy path and failure paths, and an eval if an LLM drafts anything.
5. A workflow without its connector runs in manual mode (import, checklist or draft to copy) and says so.

## Measuring the product
For each brand, weekly: **founder hours on ops** (self-reported in the Monday review), **₹ recovered or saved** by workflow (estimated vs verified), **approvals handled**, and **trust score**. Dogfood brand: Unbrand. Target before public launch of Run Pack v1: Varun's weekly ops time down by at least half, with every saving traceable in the outcome ledger.
