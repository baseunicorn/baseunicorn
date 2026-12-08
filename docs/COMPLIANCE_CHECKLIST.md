# BaseUnicorn: launch compliance and setup checklist

Status: working list · 8 Dec 2026 · Owner: Varun · Target: everything marked **[launch]** done by Thu 24 Dec
Companion to `docs/LAUNCH_SPRINT.md`. Not legal or tax advice: confirm items marked *CA* with your chartered accountant.

**Critical path:** entity → GSTIN → current account → Razorpay live → Meta business verification. Most later items wait on the entity's documents, so start the entity on Day 1.
**Escape hatch:** the **Free plan** (WhatsApp brief) needs no payment collection. If the entity or Razorpay slips, marketing still starts 28 Dec with Free + "paid plans opening soon". Only billing waits.

---

## 1. Legal entity (decide by Thu 10 Dec) [launch]
- [ ] Decide which entity owns BaseUnicorn, signs contracts, holds the GSTIN and receives payments
  - **Recommended: a new Private Limited company.** Meta and Shopify verification, Razorpay International and investors all expect a registered business. Stripe's India export rules, for example, accept only a sole proprietorship, LLP or company ([Stripe docs](https://docs.stripe.com/india-exports)).
  - LLP: workable and cheaper to run; harder to raise money into later.
  - **Not recommended:** billing BaseUnicorn through M/s Seek Nutrition (a nutrition partnership). It mixes liabilities, and every platform's verification would carry the wrong business name.
- [ ] Incorporation filing (MCA SPICe+), with name approval for "BaseUnicorn …" *(CA: timeline and whether PAN/TAN/GST come bundled)*
- [ ] Founders' agreement / shareholding, if anyone else is involved

## 2. Registered address and GST [launch]
- [ ] Principal place of business proof (the address you're registering): electricity bill, property tax receipt, municipal khata, or rent/lease agreement, **not older than 2 months** ([LegalPechan guide](https://docs.google.com/document/d/1DaZCiph6pikCP5UBOgpnfhokmUvCYdqA/export?format=pdf))
  - Rented or owner's premises: also a **NOC from the owner** ([Cashfree](https://www.cashfree.com/blog/gst-registration-online-process-documents/))
  - Coworking or shared premises are possible, with the documents that type needs ([EZTax](https://eztax.in/gst/gst-registration-2026-documents-timelines-verification))
- [ ] Company documents: PAN of company, certificate of incorporation, PAN + Aadhaar + photos of directors, board resolution for the authorised signatory, bank proof ([ClearTax checklist](https://cleartax.in/s/gst-registration-documents-checklist))
- [ ] GST REG-01 filed with **Aadhaar authentication**. Some applicants are routed by risk checks to **biometric verification at a GST Suvidha Kendra**: book the slot the same day if you get that email ([TaxGuru](https://taxguru.in/?p=941391))
- [ ] GSTIN received; certificate displayed at the premises; GSTIN on every invoice
- [ ] **LUT** filed so services exported to foreign customers can be billed without IGST *(CA)*
- [ ] GST invoice format for subscriptions (INR + foreign currency) wired into billing (LAUNCH_SPRINT S12)
- [ ] Monthly GST returns owner assigned *(CA)*

## 3. Bank and payments [launch]
- [ ] Current account in the entity's name
- [ ] Razorpay account: KYC, business documents, website review, **Subscriptions** enabled
- [ ] Razorpay **international payments** enabled (international cards for global plans); confirm the settlement documents for export receipts (FIRC/eFIRC) *(CA)*
- [ ] Decide later: merchant of record for US/EU (Paddle/Dodo) only if sales-tax work becomes heavy

## 4. Website pages required by Razorpay, Meta and Shopify [launch]
On baseunicorn.com, linked from the footer, with the entity's legal name, address, email and phone matching the documents exactly:
- [ ] Terms of service
- [ ] Privacy policy: what we collect (founder data; brands' store, shipping and payment data), why, retention, deletion, sub-processors (Vercel, Neon, Anthropic, Meta/WhatsApp, Resend, PostHog, Sentry, Cloudflare R2)
- [ ] Refund and cancellation policy (subscriptions)
- [ ] Contact page (registered address)
- [ ] Pricing page in INR (and USD)
- [ ] Data Processing Agreement for brands (we process their customers' data on their behalf)
- [ ] "Delivery" note: digital service, access on payment (some gateways ask for a shipping/delivery policy)

## 5. Meta: WhatsApp founder channel [launch]
- [ ] Meta Business Manager + Facebook page for BaseUnicorn: create now; set the legal name to the entity's **exact** registered name once incorporated
- [ ] A dedicated phone number (new SIM, not registered on the WhatsApp app) for the Cloud API
- [ ] Meta developer app → WhatsApp product → test number → production number
- [ ] Submit the 4 **Utility** templates from LAUNCH_SPRINT §4.2 on 9 Dec
- [ ] **Business verification** as soon as the certificate of incorporation or GST certificate exists. Documents must match Business Manager exactly ([MyOperator](https://support.myoperator.com/portal/en/kb/articles/what-documents-are-required-for-facebook-business-verification-20-9-2025)). Without it the account is capped at **250 business-initiated conversations a day** ([Exotel](https://developer.exotel.com/docs/whatsapp-support/business-verification))
- [ ] Display name "BaseUnicorn" review
- [ ] Meta Ads: request ads-read access for the BaseUnicorn app (needed for W17 on brands' ad accounts); CSV import until approved

## 6. Shopify [launch]
- [ ] Shopify Partner account in the entity's name
- [ ] Per design partner: one **custom-distribution** app (installs on a single merchant, no review) ([Shopify community](https://community.shopify.dev/t/unlisted-shopify-app-review-required-before-installation/33101))
- [ ] Public app set to **unlisted** and submitted for review by 14 Dec. Unlisted public apps still need review ([Shopify community](https://community.shopify.dev/t/unlisted-shopify-app-with-oauth-review-required-before-installation/33131))
- [ ] Protected customer data request (Level 1, plus Level 2 fields only if needed) with reasons; minimal scopes ([Shopify docs](https://shopify.dev/docs/apps/launch/protected-customer-data))
- [ ] Mandatory privacy webhooks (customer data request, customer redact, shop redact) implemented and tested
- [ ] App listing assets: privacy policy URL, support email, screenshots, short demo video

## 7. Data protection (DPDP Act 2023 + Rules 2025)
The Rules were notified 14 Nov 2025 with an 18-month phase-in ([PIB](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251117695301.pdf)). Most core duties of data fiduciaries apply from **May 2027** ([Delhi IT dept annexure](https://it.delhi.gov.in/sites/default/files/IT/generic_multiple_files/annexure-i.pdf)). Building it right now is cheaper than retrofitting.
- [ ] [launch] Clear notice + consent at WhatsApp opt-in (what we'll send, how to stop: "STOP")
- [ ] [launch] We act as **processor** for brands' customer data: DPA (§4), process only for the brand's purposes, no customer PII in model prompts beyond what a workflow needs (CLAUDE.md rule)
- [ ] [launch] Deletion: disconnecting a provider or closing a workspace deletes or anonymises that data within a stated period
- [ ] [launch] Breach response note: who decides, who informs brands, within what time
- [ ] Before May 2027: data-principal requests flow (access/correct/erase), retention schedule, grievance officer contact on site *(lawyer review)*

## 8. Brand and IP
- [ ] [launch] Trademark search, then file **BASEUNICORN** wordmark (IP India), classes **9** (software), **42** (SaaS), **35** (business management services)
- [ ] [launch] Domains held: baseunicorn.com (+ common typos if cheap); Google Workspace email on the domain
- [ ] [launch] Email authentication for Resend: SPF, DKIM, DMARC on baseunicorn.com (so briefs and sign-in emails don't land in spam)
- [ ] Startup India (DPIIT) recognition and Udyam registration: optional, useful later *(CA)*

## 9. Social media accounts (same handle everywhere; check `@baseunicorn` first) [launch]
- [ ] X (Twitter): product account, alongside your personal account
- [ ] LinkedIn company page
- [ ] Instagram
- [ ] YouTube (demo videos, vlog)
- [ ] Product Hunt maker profile (launch later, not on 28 Dec)
- [ ] Reddit account aged before posting (communities remove brand-new accounts)
- [ ] GitHub org `baseunicorn` ✅ (exists): add the social links + website to the org profile
- [ ] WhatsApp Business profile on the Cloud API number (logo, description, website)

## 10. Marketing compliance (from 28 Dec)
- [ ] Every claim has evidence on file: "halves ops time" or "₹X recovered" only with Unbrand/partner data and their permission (ASCI expects claims to be substantiated)
- [ ] Testimonials: real people, real words, written permission
- [ ] No cold WhatsApp messages to founders; WhatsApp only after opt-in. Email lists: unsubscribe link
- [ ] Open-source licence notices in the repo stay current (`THIRD_PARTY_NOTICES.md`)

## 11. Running the company (monthly, after launch)
- [ ] GST returns and TDS *(CA)*
- [ ] Bookkeeping in Zoho Books: dogfood BaseUnicorn's own month-end close (W12) once wave 2 ships
- [ ] ROC annual filings for the company *(CA)*
- [ ] Professional tax registration if you hire employees in Karnataka *(CA)*

---

## Day-by-day for Varun (non-code)
| Date | Do |
|---|---|
| Wed 9 Dec | Decide entity with CA · start incorporation · address documents + NOC · Meta Business Manager + developer app + WhatsApp number · submit 4 templates · Shopify Partner account · reserve social handles |
| Thu 10 | Razorpay application (as far as possible before GSTIN) · website legal pages drafted (Claude can draft; you approve) · trademark search |
| Fri 11 | Google Workspace + email DNS · current account: apply the day the company is incorporated |
| Mon 14 | Shopify public unlisted app submitted · design-partner custom apps created |
| On GSTIN | GST certificate → Meta business verification → Razorpay final activation → LUT |
| Tue 22 | Check every [launch] box; anything still open has a dated owner |
| Mon 28 | Marketing starts (Free plan live regardless of billing status) |
