# BaseUnicorn: Launch Sprint (WhatsApp-first), 9–27 Dec 2026

Status: **active plan** · written 8 Dec 2026 · Owner: Varun
Replaces the phase order in `docs/BUILD_PLAN_V2.md` until launch. BUILD_PLAN_V2 still holds the detail for each workflow and the post-launch phases. Compliance tasks are in `docs/COMPLIANCE_CHECKLIST.md`.

**How to use it:** `CLAUDE.md` → "Start of every session" step 3 points here until launch. Paste one session prompt (§9) per Claude Code session.

---

## 0. The goal in one line
By **Mon 28 Dec** a D2C founder can connect Shopify, Shiprocket and Razorpay in about 10 minutes, then run the business from **WhatsApp**: a morning brief, alerts when money leaks, one-tap approvals, and answers to "how did we do yesterday?". The web dashboard (mobile-friendly, no app store) is there to dig deeper.

**Instinct, not instant.** BaseUnicorn notices what changed, decides what matters, and acts once the founder says yes. The founder shouldn't have to go looking.

## 1. Why it has felt slow (and what changes)
| Cause | Evidence in the repo | Change |
|---|---|---|
| Effort went to the website, not the product | 7 of the 12 PRs merged since 5 Dec were site look, motion and scroll (#43, #46, #48, #50, #51, #53, #55) | **Design freeze until 5 Jan.** Only launch copy and pricing-page changes |
| A serial plan that is heavy on foundations | BUILD_PLAN_V2 has 10 phases, and the truth layer (11 items) must finish before any new workflow. After a week, Shopify is still the only connector | Keep only the truth-layer pieces that the launch workflows need (S1). Trust score, RLS, full multi-account and the lifecycle journey move to after launch |
| The interface you want is in the backlog | `13-whatsapp-founder-channel.md` is marked "Backlog, not built" | WhatsApp becomes the launch interface (S2, S4) |
| Calendar-time blockers haven't started | Shopify app review, Meta business verification, Razorpay activation, entity/GST | Start them on **Day 1** (§8). These, not the code, decide 28 Dec |
| One session at a time, every session reading lots of docs | Each phase is one session and waits on review | **Two parallel lanes** (A: data + workflows, B: channel + connectors) on separate packages. Workflow scaffold (`pnpm new:workflow`) so each workflow is fill-in-the-blanks |

## 2. How the automation works (the harness)
A consumer brand runs on about 40 recurring processes. Each one is built as **one workflow card** that runs the same 7-step line:

```
TRIGGER → GATHER → COMPUTE → DECIDE → ACT → VERIFY → TELL
(event,   (connectors, (deterministic (rules; LLM   (draft /     (read-back,  (WhatsApp /
 cron)     snapshots)   code: money,   only for      approval /   provider     dashboard;
                        counts)        words and     auto per     receipt)     outcome ledger
                                       fuzzy calls)  autonomy)                 ₹ value)
```

Analogy: a restaurant kitchen line. Connectors are the suppliers dropping off ingredients. COMPUTE is the prep station with fixed recipes. DECIDE is the head chef, who only improvises the plating (the words), never the weights. ACT is the pass where the founder (the owner at the counter) okays anything that costs money. VERIFY is checking the plate actually reached the table.

**Rules the line never breaks** (already law in `IDEA.md` and `CLAUDE.md`): code does money; LLMs never execute provider writes; external writes go idempotency key → call → read-back; approvals are enforced by tool risk; every number carries a status (verified / estimated / missing / stale / conflict).

**Autonomy per workflow:** `ask` (founder approves on WhatsApp) → `notify` (do it, then tell) → `auto` (do it quietly, show it in the weekly review). Everything external starts at `ask`. Money and legal never go below `notify`.

### Every workflow card has these fields (the scaffold generates them)
`key` · `trigger` · `needs` (connectors) · `gather` (queries) · `compute` (pure functions + fixtures) · `decide` (rule table; model tier if any) · `act` (tool + risk) · `verify` · `tell` (WhatsApp template + dashboard card) · `value` (how ₹ is computed, estimated vs verified) · `limits` (max messages per day, quiet hours).

## 3. The process map: what gets automated, in waves
| Function | Launch (28 Dec) | Wave 2 (Jan) | Later |
|---|---|---|---|
| **Daily control** | W01 morning brief (WhatsApp), W10 daily true P&L, W24 weekly review, WhatsApp Q&A | Cash forecast (W13) | Board/investor pack |
| **Orders & delivery** | W04 stuck orders, W02 COD risk, W03 NDR recovery (founder-side) | W05 WISMO replies to customers, W06 RTO restock | Courier allocation |
| **Money** | W08 Razorpay settlement recon, W09 COD remittance recon, W07 weight disputes | W12 month-end close + Zoho read, W11 Zoho drafts | Tally bridge, marketplace TCS/TDS |
| **Stock** | W14 low stock → reorder proposal (PDF PO) | W15 ageing/expiry, W16 supplier follow-up, W22 cross-channel stock | Q-com PO/GRN (W21) |
| **Marketing** | W17 ad spend vs margin (Meta read, or ad-spend CSV until Meta access is approved) | W18 discount guardrail, W19 retention flows (customer WhatsApp) | Creative factory, creator manager |
| **Customers** | — | W20 review/complaint mining | CX agent |
| **Compliance** | — | W23 compliance calendar | Label/claims checks (exists in kit) |

Launch = **12 workflows + the WhatsApp channel + 3 connectors (Shopify ✅, Shiprocket, Razorpay) + Meta read if access lands.**
**Out until after launch:** desktop app, Zoho, Amazon/Flipkart/q-com, customer-facing WhatsApp, lifecycle journey, trust score UI, Postgres RLS, site redesigns.

## 4. WhatsApp: the founder channel (supersedes doc 13's "backlog")
### 4.1 Shape
- **One BaseUnicorn WhatsApp number** for all founders, using the Meta WhatsApp Cloud API directly (no BSP). It is *not* one number per brand. That means no per-brand Meta verification and nothing for the founder to set up.
- Code: `packages/connectors/whatsapp` (send template, send text, interactive buttons, webhook signature check, delivery statuses) + `core/notify.ts` gets a `whatsapp` transport + a `FounderChannel` model (workspaceId, memberId, phoneE164, optedInAt, verifiedAt, quietHours, language, muted).
- **Opt-in without OTP templates:** onboarding shows a `wa.me/<our number>?text=START-<code>` link. The founder taps it and sends; the webhook binds that phone to the member. This proves phone ownership, records consent and opens the 24-hour service window.
- **Channel-agnostic:** messages are built as `FounderMessage` objects. WhatsApp is transport #1, email (Resend) is the fallback, and Slack/email for US founders comes later. Global expansion doesn't need a rewrite.

### 4.2 Message types (templates to submit on Day 1, category **Utility**)
| Template | When | Body (example) | Buttons |
|---|---|---|---|
| `bu_brief_daily` | 08:00 brand time | "Cold Brew Co · Mon 28 Dec. Orders 142 (+12%) · CM2 ₹38.4k (verified) · RTO 9.1% · 2 SKUs < 7 days stock · 3 approvals waiting." | Open today · Approvals |
| `bu_alert` | Derived event (rto spike, payout mismatch, low cover, roas drop, stuck orders) | "₹12,840 short in Razorpay settlement 26 Dec: 3 payments unmatched." | See details · Mute 24h |
| `bu_approval` | Any `ask` action | "Hold 4 high-risk COD orders (₹6,210) and send prepaid offer? Reason: pincode RTO 41%." | Approve · Reject · Open |
| `bu_weekly` | Mon 09:00 | Week in 5 lines + ₹ recovered/saved this week | Open review |

Inbound (free text inside the 24-hour window): "sales yesterday", "stock of cold brew 250ml", "how much cash is stuck in COD", "approve 2", "pause all". Flow: **Haiku classifies** into a fixed intent list → **deterministic query tools** answer from snapshots with status chips → **Sonnet only** for open questions that need several tools → otherwise reply "Open in dashboard" with a deep link.

### 4.3 Safety
- Allowlist: only opted-in members of the workspace. Approvals are bound to the approver's phone and to a signed, single-use, expiring token.
- Above a money threshold (default ₹25,000 per action, set per brand) the button opens the web app to confirm. WhatsApp alone isn't enough.
- "PAUSE" from any owner trips the brand's global write switch (S1).
- Max 6 proactive messages a day per founder (brief + 4 alerts + weekly), quiet hours 22:00–07:30. Alerts above the cap roll into the next brief.
- Every inbound and outbound message is logged against the decision log. No customer PII in the message body beyond order numbers and amounts.

### 4.4 Cost per founder (data-backed)
- Meta charges per delivered message. In India utility templates are about ₹0.145, marketing about ₹1.09 ([AiSensy rate update](https://m.aisensy.com/blog/whatsapp-api-new-pricing/)).
- From 1 Oct 2026, service messages are free up to 1,000 per number per month, then charged per message, and utility templates sent inside the 24-hour window are billable ([AiSensy](https://m.aisensy.com/blog/whatsapp-api-new-pricing/), [Wati](https://support.wati.io/articles/introducing-message-based-pricing-0MqqSan4Cx)).
- Estimate: 30 briefs + ~40 alerts/approvals + ~100 Q&A replies a month is about 170 × ₹0.145 ≈ **₹25 per founder per month**. All our templates are Utility; never send Marketing-category messages to founders.
- **Limit to plan for:** an unverified business can start only **250 business-initiated conversations per 24h** ([Exotel](https://developer.exotel.com/docs/whatsapp-support/business-verification)). Enough for launch and design partners. Past ~200 active founders we need Meta business verification, which needs the company documents (see compliance doc).

## 5. Stack: decided; launch adds only these
The stack in `docs/TECH_STACK.md` stays: Next.js 15 + Tailwind on Vercel · one Postgres (Neon, ap-south-1) · Prisma `db push` only · Zod · own engine with the Postgres `Job` queue · Sonnet (smart) / Haiku (fast), IDs from env · Resend · PostHog · R2 · Vitest. It is already good enough for launch. **Do not add services.**

| Need | Choice | Why |
|---|---|---|
| WhatsApp | Meta Cloud API, direct `fetch` client in `packages/connectors/whatsapp` | No BSP markup or vendor lock-in; webhook goes through our existing inbox |
| Mobile | Responsive web + **PWA manifest** (installable icon, no store) | "No app at early stage"; one codebase |
| Billing | **Razorpay Subscriptions** (INR + international cards) | Stripe is invite-only for Indian businesses ([Stripe](https://support.stripe.com/questions/stripe-accounts-are-invite-only-in-india)), so the "Stripe global" line in BUILD_PLAN_V2 changes. Razorpay International is reported at about 3% + GST ([StartupTalky](https://startuptalky.com/lemonsqueezy-alternative-for-indian-saas-accepting-global-payments/)). A merchant of record (Paddle about 5% + $0.50, [Sprintzeal](https://www.sprintzeal.com/blog/stripe-alternatives-indian-saas-global-payments)) only when US/EU sales tax work justifies it |
| PDF (PO, dispute pack) | Existing HTML → print route; add a library only if needed (DECISIONS row first) | Keep dependencies flat |
| Errors | Sentry (already planned in V2-1) | Production visibility for launch |
| Engine hosting | Keep Vercel `/api/engine/run` + cron tick for launch; add the Fly worker when queue lag p95 > 60 s (TECH_STACK §3) | Free and already working |

### Runtime token budget (keeps margins healthy)
1. **Templates first:** the brief, alerts and approvals are deterministic text from snapshots. Only the brief's "do this today" line uses the smart tier, in one call with a cached system prompt.
2. **Haiku** for intent classification, NDR reason fallback and extraction from uploads. **Sonnet** only for multi-tool questions and dispute or PO drafts.
3. Per-brand daily model budget (exists) + `UsageLedger` on every call. Target: **AI + WhatsApp cost ≤ 15% of plan price** for the median brand (TECH_STACK trigger). On Starter (₹999) that is ≤ ₹150 a month.

### Build token budget (how Claude Code sessions stay cheap)
- Each session reads only `IDEA.md`, `CLAUDE.md`, its block in §9 and `tail -40 DECISIONS.md`. Workflow details come from the matching row in `WORKFLOWS.md` and the catalog entry only.
- `pnpm new:workflow <key>` (built in S3) scaffolds the card, the fixture folder, the test file, the WhatsApp template mapping and the dashboard card. After that, each workflow is about filling in compute + rules + fixtures.
- Fixtures before code. Narrowest test while iterating, full suite once per step. Report ≤ 40 lines.
- Lanes A and B run in parallel only when they touch different packages (connectors/channel vs core/engine workflows). Merge A first if both touch `schema.prisma`.

## 6. Pricing (data-backed, India launch)
### What comparable single-function tools cost
| Tool (function) | Price signal | Source |
|---|---|---|
| Triple Whale (analytics/attribution) | Free plan; paid from about $219/mo at the lowest GMV band, rising with revenue | [eCommerce Fastlane](https://ecommercefastlane.com/triple-whale-review/) |
| BiteSpeed (WhatsApp marketing) | India quotes about $160–315/mo before usage | [Spur comparison](https://www.spurnow.com/es/compare/bitespeed-alternative) |
| Saras Pulse (D2C analytics) | Growth $300/mo | [G2](https://www.g2.com/products/saras-pulse/reviews) |
| TrueProfit (profit tracking) | From $35/mo | [ThoughtMetric](https://thoughtmetric.io/blog/triple-whale-alternatives) |
| Shopify India (the store itself) | Basic ₹1,994/mo, Shopify ₹7,447/mo | [ecommerce-platforms](https://ecommerce-platforms.com/articles/shopify-pricing-in-india) |

### Value signal
- COD orders ended as RTO 37.51% of the time vs 5.28% for prepaid on ClickPost's FY26 network, and COD is about 45% of Indian D2C orders (both cited in WORKFLOWS.md).
- Illustration, with freight per RTO as an **assumption** to replace with Unbrand's real number: 1,000 orders/month → about 450 COD → about 169 RTOs. At ₹120 forward + reverse freight each, that is about ₹20k a month lost before COGS lock-up. Cutting RTO by a fifth saves about ₹4k a month, which already pays for Growth.

### Recommendation (change `plans.ts` + pricing page in S12)
| Plan | India | Global (show "India first; US waitlist") | What's in it |
|---|---|---|---|
| **Free** *(new)* | ₹0 | $0 | Shopify only · daily WhatsApp brief · true P&L with costs · no actions. Our acquisition hook; costs us about ₹25/mo in WhatsApp + one model call a day |
| Starter | ₹999 | $19 | Shopify + 2 connectors · all launch alerts · approvals on WhatsApp · 1 seat |
| Growth | ₹4,999 | $79 → **$149 when the US pack ships** | All workflows · unlimited connectors · 3 seats · weekly review · ₹ outcome ledger |
| Scale | ₹14,999 | $249 → revisit | 5 brands · 10 seats · priority setup |

- Keep the INR prices for launch. ₹999 is below Shopify Basic, which keeps it an easy yes, and Growth costs less than any single tool above while covering several.
- US Growth at $79 looks underpriced next to $160–$550/mo tools. Raise it when US workflows exist, since the launch pack is India-specific (COD/RTO/Shiprocket).
- **Founding offer:** the first 100 paying brands lock their price for 12 months. That gives an honest reason to buy now, with no fake scarcity.
- **Validate:** ask each of the 10 design partners "at what monthly price would this be too expensive / a bargain?" after week 1. Revisit pricing at 30 paying brands.

## 7. Calendar (sessions; Lane A = data + workflows, Lane B = channel + connectors)
| Date | Lane A | Lane B | Varun (non-code) |
|---|---|---|---|
| **Wed 9 Dec** | **S1** Truth-min | **S2** WhatsApp connector + opt-in | Meta app + number + templates submitted; Shopify app-review prep; Razorpay activation; production env live |
| Thu 10 | **S3** Runner + scaffold + W10 + W01 | S2 cont. | Recruit design partners (target 10) |
| Fri 11 | S3 cont. | **S4** WhatsApp approvals + Q&A | Entity/GST docs (compliance doc) |
| Sat 12–Sun 13 | **S5** Shiprocket connector | — | Social handles, content plan, record build vlog |
| Mon 14 | **S6** W04, W09, W07 | **S8** Razorpay read + W08 | Submit Shopify public app (unlisted) for review |
| Tue 15 | **S7** W02 COD risk, W03 NDR | S8 cont. | Collect Unbrand freight/RTO numbers + cost sheet |
| Wed 16 | **S9** W14, W24, alert routing | **S10** Onboarding + mobile dashboard + PWA | — |
| Thu 17 | S9 cont. | S10 cont. | First 3 design partners connected (custom apps) |
| Fri 18 | **S11** Dogfood fixes (Unbrand live) | **S13** Meta read or ad-spend CSV + W17 | Use it daily from WhatsApp; log every annoyance |
| Sat 19–Sun 20 | Unbrand runs on it | — | Write the launch posts from real Unbrand numbers |
| Mon 21 | **S12** Billing + pricing page | S13 cont. | — |
| Tue 22 | **S14** Evals + security + Playwright smoke | — | 5–10 partners live |
| Wed 23 | Release candidate; production smoke | — | Testimonials/quotes (real, with permission) |
| Thu 24 | Tag v1.1.0 "Run Pack on WhatsApp" | — | — |
| Fri 25–Sun 27 | Buffer only (no new features) | — | Record demo videos, schedule posts |
| **Mon 28 Dec** | — | — | **Marketing starts** |

**Release gate (24 Dec):** Unbrand + at least 3 partner brands have received 5 correct morning briefs in a row on WhatsApp. At least one approval each went through WhatsApp end to end with read-back. W08/W09 match fixtures to the rupee. Evals pass.

## 8. Calendar-time blockers (start on Day 1, in parallel with code)
| Blocker | Why it matters | Plan |
|---|---|---|
| **Shopify app distribution** | An unlisted public app still needs Shopify's review ([Shopify community](https://community.shopify.dev/t/unlisted-shopify-app-with-oauth-review-required-before-installation/33131)). Custom distribution installs on only one merchant (or one Plus org) per app ([Shopify community](https://community.shopify.dev/t/unlisted-shopify-app-review-required-before-installation/33101)). Protected customer data (Level 1/2) needs review for public apps ([Shopify docs](https://shopify.dev/docs/apps/launch/protected-customer-data)) | Design partners: **one custom-distribution app per brand** (no review). Submit the public unlisted app on 14 Dec with privacy policy, GDPR webhooks and minimal scopes. Public signups use it once approved; until then "Request access" adds the brand to the custom-app queue |
| **Meta (WhatsApp + Ads)** | Templates need approval. Higher WhatsApp limits and the display name need business verification with legal documents ([MyOperator](https://support.myoperator.com/portal/en/kb/articles/what-documents-are-required-for-facebook-business-verification-20-9-2025)). Reading other brands' ad accounts will likely need app review | Submit the 4 templates on 9 Dec. Start business verification as soon as the entity/GST document exists. W17 uses an ad-spend CSV import until ads access is granted |
| **Razorpay** | KYC + website policy pages + business documents | Apply 9 Dec; pages are in the compliance doc |
| **Shiprocket / Razorpay API keys** | Brand-side keys (API user / key-secret) | Onboarding asks for them with a 2-step guide per provider |

## 9. Session prompts (paste one per Claude Code session)

**Kickoff (start of every session)**
```
Read IDEA.md, CLAUDE.md, the session block named below in docs/LAUNCH_SPRINT.md, and run `tail -40 docs/DECISIONS.md`. Read WORKFLOWS.md rows and workflow-catalog.ts entries only for the workflows this session builds. Restate the goal and acceptance check in 3 lines, list files you expect to touch, then wait for "go". Rules: design freeze on public pages; no new services; db push only; Sonnet/Haiku as decided.
```

**S1 · Truth-min** · branch `launch/truth-min`
- [ ] Ops metrics return `{ value, status, inputs[], formulaVersion, asOf }` via `core/provenance.ts`; status chip in Today
- [ ] `WebhookReceipt` inbox (verify → persist + enqueue in one transaction → ack); Shopify webhooks moved onto it
- [ ] `ConnectorActionExecution` ledger (idempotency key, payload hash, `unknown_outcome` → reconcile before retry); Shopify actions go through it with read-back
- [ ] Brand-level "pause all external writes" switch enforced in the engine
- [ ] `UsageLedger` rows for every model call and sync; Sentry in web + engine
- Deferred to after launch (note in DECISIONS): trust score, Integration multi-account fields beyond `externalAccountId`, RLS.
- Acceptance: duplicate/out-of-order webhook fixtures safe; a timed-out write is reconciled, not retried blind; paused brand → no external write.

**S2 · WhatsApp channel** · branch `launch/whatsapp`
- [x] `packages/connectors/whatsapp`: Cloud API client (templates, text, interactive buttons), `X-Hub-Signature-256` check, delivery/read statuses, verify-token GET handshake; fixtures from Meta's sample payloads
- [x] `FounderChannel` model + `wa.me` START-code opt-in; `notify.ts` whatsapp transport with email fallback; `FounderMessage` type (channel-agnostic)
- [x] Template registry in code (names, params, category=utility) matching §4.2; send only through the action ledger with the provider message id as receipt (behind `SendLedger` until S1 lands)
- [x] Quiet hours, the 6/day cap, mute 24h
- Acceptance: opt-in fixture binds a phone; unsigned webhook rejected; send to a non-opted-in number impossible; cap and quiet hours tested.

**S3 · Runner + scaffold + W10 + W01** · branch `launch/runner`
- [ ] `WorkflowRun` + `OutcomeLedger` on `core/workflow.ts` (steps reuse Task/Run/Approval)
- [ ] `pnpm new:workflow <key>` scaffold (card, fixtures dir, test, template mapping, dashboard card)
- [ ] W10 daily P&L snapshot per SKU/channel with provenance; W01 brief = deterministic template from snapshots + one smart-tier "today" line → WhatsApp + dashboard
- [ ] Workflows screen: status (needs connection / manual / on), autonomy, last runs, ₹ outcomes
- Acceptance: W10 matches hand-calculated fixtures; W01 contains only snapshot numbers (eval: no number absent from the snapshot); a run survives a worker restart.

**S4 · WhatsApp approvals + Q&A** · branch `launch/wa-actions`
- [ ] `bu_approval` with Approve/Reject buttons → signed single-use token bound to the phone → `Approval` decided → run resumes; above-threshold → web confirm link
- [ ] Inbound intents (Haiku classifier, fixed list: sales, orders, stock, cash/payouts, rto, approvals, pause, help) → deterministic query tools → templated answers with status chips; Sonnet fallback with tool access for open questions; "open in dashboard" deep links
- [ ] "PAUSE" → write switch; decision log rows for every inbound action
- Acceptance: replayed button token rejected; other member's phone cannot approve; Q&A eval: 20 fixture questions answered with numbers matching snapshots, 0 invented numbers.

**S5 · Shiprocket connector** · branch `launch/shiprocket`
- [ ] Read: shipments, AWB, tracking, NDR, wallet/invoices (weights), COD remittance; webhook via inbox; polling reconciliation
- [ ] Canonical shipment states; per-pincode and per-customer RTO history tables
- Acceptance: idempotent sync; duplicate/out-of-order scans safe; fixtures for each endpoint.

**S6 · W04 stuck orders, W09 COD remittance, W07 weight disputes** · branch `launch/ship-money`
- Acceptance: W09 and W07 match fixtures to the rupee; every stuck order creates exactly one task; WhatsApp alert summaries respect the cap.

**S7 · W02 COD risk, W03 NDR** · branch `launch/rto`
- [ ] W02 deterministic score (pincode RTO, customer RTO, value, address checks), thresholds per brand; high risk → `bu_approval` to tag/hold in Shopify (ledger + read-back)
- [ ] W03 NDR code map → founder digest with one-tap "request re-attempt" (`shiprocket.ndr_action`, approval + ledger + read-back). Customer messages = copy-ready drafts (customer WhatsApp is wave 2)
- Acceptance: each NDR makes exactly one task; no action without approval; score fixtures.

**S8 · Razorpay read + W08** · branch `launch/razorpay`
- [ ] Payments, refunds, settlements; webhook HMAC on raw bytes via inbox
- [ ] W08 matching (references first, amount/time as support), confidence, exception queue; alert on unmatched ₹
- Acceptance: partial/multiple refunds and shortfall fixtures; never double-counts order + payment.

**S9 · W14 low stock, W24 weekly review, alert routing** · branch `launch/stock-review`
- [ ] W14 deterministic reorder qty (velocity, lead time, MOQ, open POs) → PO draft as PDF/print page + approval; asks when lead time/MOQ missing, never guesses
- [ ] W24 Monday review (WhatsApp + page): changes, leaks, done, decisions, ₹ outcomes
- [ ] Routing table: which events go to WhatsApp vs dashboard only; roll-up into the next brief when over the cap

**S10 · Onboarding + mobile dashboard** · branch `launch/onboarding`
- [ ] Flow: sign up → connect Shopify → costs (CSV or default COGS %) → WhatsApp opt-in → **first brief within 10 minutes** → connect Shiprocket/Razorpay (2-step guides)
- [ ] Mobile-first Today, Approvals, Money, Orders, Stock; PWA manifest + icons; deep links from WhatsApp land on the right card
- Acceptance: Playwright on a 390px viewport completes onboarding with demo data; first brief timer < 10 min on the demo store.

**S11 · Dogfood fixes** · branch `launch/dogfood` · fix list from Unbrand's first live days; compare 30-day totals with Shopify Admin → `docs/verification/shopify.md`.

**S12 · Billing + pricing** · branch `launch/billing`
- [ ] Razorpay Subscriptions on `core/plans.ts` (Free/Starter/Growth/Scale), international cards enabled; founding-price flag; usage caps from `UsageLedger`
- [ ] Pricing page per §6 (copy only; layout frozen)

**S13 · Ads** · branch `launch/ads` · Meta `ads_read` connector if access is granted, else an ad-spend CSV import; W17 spend on out-of-stock / negative-CM3 SKUs → proposal (no writes).

**S14 · Hardening** · branch `launch/ship` · Brief + Q&A evals in `pnpm eval`; security pass (phone allowlist, signatures, token replay, brandId scoping); Playwright smoke of the launch path; production smoke; release notes.

## 10. Decisions made in this plan (copy into DECISIONS.md)
1. WhatsApp founder channel is in the launch scope, on **one central BaseUnicorn number** (supersedes doc 13's per-workspace number and its "backlog" status).
2. Desktop app deferred (confirms the STRATEGY_REVIEW recommendation).
3. Public-site design freeze until 5 Jan.
4. Billing on Razorpay (INR + international cards); Stripe dropped while invite-only in India.
5. Launch scope = the 12 workflows in §3; Zoho, marketplaces, q-com and customer messaging → wave 2.
6. New Free plan = Shopify-only WhatsApp brief + true P&L.
7. Shopify: one custom-distribution app per design partner until the public unlisted app is approved.

## 11. Open decisions for Varun (answer by Thu 10 Dec)
1. Legal entity that owns BaseUnicorn and its GSTIN (see compliance doc). This blocks Razorpay, Meta verification and invoices.
2. The money threshold for WhatsApp-only approvals (proposed ₹25,000 per action).
3. The 10 design-partner brands (Shopify + Shiprocket + Razorpay, India).
4. Morning brief time default (proposed 08:00) and language (English first; Hinglish later?).
