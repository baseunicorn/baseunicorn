# BaseUnicorn — Product Requirements Document (v0.1)

> **Superseded in part (3 Dec 2026).** `docs/ARCHITECTURE.md` is the source of truth. Where this PRD disagrees with it, ARCHITECTURE wins. In particular: the agent runtime (we now run our own engine, §6), the architecture and deployment (§4, §10), the background-job design (Postgres queue, not BullMQ/Redis), the v0.1 scope and journey (§8, §9 here → ARCHITECTURE §1.3, §5, §7), and plans/pricing entitlements (→ ARCHITECTURE §1.4). Personas, problem, goals and pack/compliance principles still stand.

Owner: Varun · Status: approved for build · Date: 2 Dec 2026 · Target: v0.1 public launch in 2 days

## 1. One-liner
**BaseUnicorn is the open-source operating system a consumer brand runs on. Every department of the brand is an AI agent team, the founder approves and decides, and the rest runs itself. It works for any product, in any country.**

Tagline: *You be the mogul. We'll run the rest.*

## 2. Problem
- Building a consumer brand means coordinating roughly 12 functions and about 40 vendors and tools: manufacturers, labs, packaging, regulators, store, marketplaces, ads, creators, logistics and finance.
- Founders either pay agencies and SaaS for each piece or do it all badly themselves.
- India D2C funding fell to $824M in 2024 and $898M in 2025, down from $1.6B in 2022 (Tracxn). Brands now have to run lean.
- 60–65% of brands stall at ₹1–50 Cr. Over 70% depend on Meta, 62% report creative fatigue and 55% under-invest in retention.
- Existing tools each cover one layer (Shiprocket, GoKwik, EasyEcom, Shopify apps). No open system covers idea → product → compliance → channels → growth → ops.
- AI agents can now do most of the digital work. Shopify, Razorpay, Google Ads and Meta all expose MCP servers or APIs. What's missing is the **operator judgement and the structure** that tie it together.

## 3. Users
| Persona | Description | Job to be done |
|---|---|---|
| P1 Aspiring founder (primary for signups) | Creator, side-hustler or professional with a product idea | "Turn my idea into a real, compliant product and a live store without hiring 10 people." |
| P2 Early brand (primary for paid) | ₹0–5 Cr brand with 1–5 people | "Run ops, marketing and finance without drowning. Stop leaking money on RTO, ads and stockouts." |
| P3 Agency / operator | Runs several brands for clients | "One system to run many brands with an audit trail." |
| P4 Contributor | Operator or developer who wants to add packs and skills | "Share my playbook and get credit." |

## 4. Goals and success metrics
- **North star:** brands actively running on BaseUnicorn (weekly active brand companies).
- v0.1 launch (first 30 days):
  - 10,000 signups (email-verified, brand kit generated)
  - 2,000 GitHub stars
  - 300 weekly active brand companies
  - 50 paid
  - First external pack or skill PR merged
- Proof: one real product taken from idea to live store on BaseUnicorn, publicly documented.
- Non-goals for v0.1: hosted multi-tenant cloud at scale, a native mobile app, our own payments and logistics.

## 5. Product principles
1. **Founder decides, agents do.** Anything irreversible needs approval.
2. **Every touchpoint has an owner.** Each task belongs to either an agent or a tracked partner. Nothing falls through.
3. **Core + packs.** About 70% of the work is universal. Country × category specifics live in packs.
4. **Open by default.** Package, skills and MCP servers are MIT. The playbook is CC BY-SA.
5. **Cited, not confident.** Compliance outputs show their sources and dates.
6. **Own engine.** Agents run on our own loop (ARCHITECTURE §6) with a decided model stack (Sonnet for reasoning, Haiku for bulk).

## 6. Scope: verticals
Fifteen verticals are supported through the core, with packs added over time:

| Vertical | Packs |
|---|---|
| Food & beverage | v0.1 pack: India |
| Supplements & nutrition | v0.1 pack: India |
| Beauty & personal care | next: India, US |
| Home care | |
| Fashion & apparel | |
| Footwear & accessories | |
| Jewellery | |
| Baby & kids | |
| Pet care | |
| Home & kitchen | |
| Electronics & gadgets | |
| Sports & fitness | |
| Wellness, herbal & Ayurveda | |
| Alcohol & regulated goods | |
| Gifting & stationery | |

Any vertical without a pack still gets the core plus the general packaged-goods rules, flagged "pack coming soon".

## 7. Scope: departments and touchpoints
Each department is a team of agents. The full inventory of agents and skills is in `COMPANY_PACKAGE_SPEC.md`.

| # | Team | Touchpoints |
|---|---|---|
| A | Strategy & Insights | Category research, competitors, consumer research, pricing, positioning, business plan, go/no-go |
| B | Product (NPD) | Brief, formulation/spec/BOM, cost-to-MRP, samples, testing/COA/stability, claims substantiation, lifecycle |
| C | Sourcing & Supply | Supplier discovery and vetting, RFQs, CMs, raw materials, packaging, POs, QC/batch release, forecasting, inventory, 3PL, inbound, import/export |
| D | Regulatory & Legal | Entity, licences, label compliance, claims, trademark, contracts, e-sign, policies, EPR, recalls |
| E | Brand & Creative | Naming, identity, guidelines, packaging design, photo/video, UGC ads, asset library |
| F | Commerce & Channels | D2C store, checkout/payments, marketplaces, quick commerce, ONDC, retail/wholesale/distributors, cross-border, subscriptions, pricing/promos, catalog |
| G | Growth & Marketing | Paid ads, organic social, creators/affiliates, SEO/AEO, email/SMS/WhatsApp, CRM/loyalty/referral, reviews/UGC, PR, community, sampling, trade marketing |
| H | Customer Experience | Support inbox, WISMO, returns/exchanges, review replies, surveys/NPS |
| I | Fulfilment & Logistics | OMS, shipping labels, NDR/RTO/COD, returns logistics |
| J | Finance | Bookkeeping, invoicing, GST/VAT/sales tax, e-invoices, reconciliation, payables, unit economics/P&L, cash flow, financing, investor updates |
| K | People & Ops | Freelancers/agencies, SOPs, projects, approvals, meetings, vendor management |
| L | Data & Analytics | Dashboards, attribution, cohorts/LTV, forecasting, morning brief |

## 8. User journey (v0.1 in bold)
1. **Start.** Landing page, then choose a path: "I have an idea" or "I have a brand". Pick country and category.
2. **Shape (free, about 10 min): Brand Kit.**
   - 3 name options, each with a trademark knockout link and domain availability
   - Positioning and target customer
   - Product spec draft and cost-to-MRP model
   - Label compliance checklist from the matching pack
   - Supplier shortlist: CMs, labs, packaging
   - Channel plan
   - 30-day launch plan
   - Delivered as a shareable page plus PDF/Markdown. Signup is required to save it.
3. **Hire your company.** One click creates the brand's agent team from the content package with the brand data pre-filled. The founder approves.
4. Make. RFQs, quote comparison, sample tracking, licence and label packs, with approval gates.
5. Launch. Shopify store, payments, shipping and ads wired up. Approval inbox.
6. Run. Morning brief, then autopilot routines: tickets, NDR, reconciliation, reorders, creatives, reports.
7. Scale. New SKUs, channels and countries through packs.

The "I have a brand" path:
- Paste a Shopify/Amazon URL or upload a label photo.
- BaseUnicorn extracts the product data and runs an audit: label compliance, pricing/margin, listing quality, RTO risk, growth gaps.
- The founder then hires the company in the same way.

## 9. Functional requirements (v0.1)
| ID | Requirement | Priority |
|---|---|---|
| F1 | Content package `company/` loads cleanly with 12 teams, ~30 agents, ≥60 skills | P0 |
| F2 | 15 hero ops skills written from Varun's playbook (list in COMPANY_PACKAGE_SPEC) | P0 |
| F3 | Packs: `global-packaged-goods`, `in-food-supplements` with cited rules | P0 |
| F4 | MCP wiring documented and configured: Shopify, Razorpay, Google Ads, Meta Ads | P0 |
| F5 | `compliance-engine` MCP v0: `check_label(pack, label_json)` → findings with citations | P0 |
| F6 | `supplier-graph` MCP v0: `search_suppliers`, `verify_gstin`, `draft_rfq` over seed CSV + web search | P1 |
| F7 | `brand-graph` MCP v0: read/write brand profile, SKUs, suppliers, decisions (SQLite/Postgres) | P1 |
| F8 | Web: landing, two-door onboarding, brand-kit generation, signup, save kit, pricing page | P0 |
| F9 | Web: "Hire your company" → creates the brand's agents from content (superseded: ARCHITECTURE §6, Phase 2/5) | P1 |
| F10 | `deploy/docker-compose.yml` runs Postgres + web (+ engine) with one command | P0 |
| F11 | README with 60-second quickstart and demo GIF | P0 |
| F13 | Approval rules written into the relevant agents and skills | P0 |

## 10. Non-functional requirements
- Brand kit generates in under 90 seconds and costs under ₹15 in model spend (Haiku for extraction, Sonnet for reasoning).
- Every compliance finding carries a citation, an as-of date and a disclaimer.
- Privacy: brand data stays in the user's instance. The hosted tier keeps each tenant's data separate.
- Every run, tool call and approval is stored by the engine (audit trail).

## 11. Pricing (hosted, use as-is)
| Plan | India | Global | Includes |
|---|---|---|---|
| Open source | Free | Free | Self-host everything |
| Starter | ₹999/mo | $19/mo | Hosted, 1 brand, brand kit unlimited, Build + Launch teams, AI credit cap |
| Growth | ₹4,999/mo | $79/mo | All 12 teams, integrations, autopilot routines |
| Scale | ₹14,999/mo + usage | $249/mo + usage | Multi-brand, priority partner network, approval workflows |

v0.1 ships the pricing page and a waitlist checkout only. Billing comes in week 2.

## 12. Risks and mitigations
| Risk | Mitigation |
|---|---|
| Looks like "thin AI scaffold" | Hero skills from real ops, plus a public real-product run with numbers |
| Wrong compliance advice | Citations, as-of dates, unverified flags, human approval, disclaimer |
| Dependency on a third-party agent runtime | Removed: own engine (ARCHITECTURE §6); content stays portable markdown |
| Scope explosion | Strict v0.1 list (section 9). Everything else goes to the backlog |
| Trademark clash on name | IP India search before launch. Backups: Brandmonster, Brandkoala |

## 13. Roadmap after v0.1
- **Weeks 2–4:** hosted cloud and billing, supplier self-onboarding, packs (in-beauty, us-supplements, us-beauty), systems-of-record bundle (ERPNext + India Compliance, Twenty, Chatwoot, listmonk, Postiz, PostHog), quick-commerce ops skills.
- **Months 2–3:** verified partner network, more countries (UK/EU, GCC), community pack registry.
