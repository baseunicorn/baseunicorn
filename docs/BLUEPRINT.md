# BaseUnicorn: product blueprint (v0.1, 2 Dec 2026)

**BaseUnicorn is the open-source operating system a consumer brand runs on. Every department of a brand is an AI agent team, the founder approves and decides, and the rest runs itself. It works for any product, in any country.**

Built on Paperclip (MIT). Hosted plans are for people who want to use it as-is. Varun's job is to create the content and market it.

---

## 1. Verticals (global)

| # | Vertical | Examples | What makes it different |
|---|---|---|---|
| 1 | Food & beverage | snacks, coffee, sauces, drinks | Food-safety licence, shelf life, nutrition panel |
| 2 | Supplements & nutrition | protein, vitamins, gummies | Health-claims rules, dosage warnings, novel ingredients |
| 3 | Beauty & personal care | skincare, hair, fragrance, grooming | Cosmetics licence/notification, ingredient bans, claims |
| 4 | Home care | detergent, cleaners, candles | Chemical safety labels, BIS standards |
| 5 | Fashion & apparel | clothing, innerwear, athleisure | Size/fit, high return rates, seasonal collections |
| 6 | Footwear & accessories | shoes, bags, eyewear, watches | Size returns, materials disclosure |
| 7 | Jewellery | fashion and fine jewellery | Hallmarking, valuation |
| 8 | Baby & kids | baby care, toys, kidswear | Child-safety standards, the strictest claims rules |
| 9 | Pet care | food, treats, grooming, toys | Animal-feed regulations |
| 10 | Home, kitchen & decor | cookware, furniture, bedding | Bulky shipping, damage |
| 11 | Electronics & gadgets | audio, chargers, smart devices | Safety certification (BIS/CE/FCC), warranty |
| 12 | Sports & fitness gear | equipment, bottles, yoga | Seasonal demand |
| 13 | Wellness, herbal & Ayurveda | herbal and OTC wellness | AYUSH/traditional-medicine approvals |
| 14 | Alcohol & regulated goods | spirits, sexual wellness, tobacco alternatives | State or country licences, restricted advertising |
| 15 | Gifting & stationery | hampers, corporate gifts | B2B and festive peaks |

**How this fits the product:** 70% of the work is the same for every vertical (the core). The other 30% lives in **packs**, one per category and country, for example *Supplements × India* or *Cosmetics × US*. Packs are markdown skills and rule files that the community can contribute.

---

## 2. Every touchpoint, by department

Each department becomes one team in BaseUnicorn. ✅ means an open-source tool or MCP server exists that we can wrap. 🔨 means we build it.

### A. Strategy & insights
- Category and demand research, competitor tracking, consumer research, pricing and positioning, business plan and financial model, go/no-go decision. 🔨 skills + web research

### B. Product (NPD/R&D)
- Concept and brief, formulation/spec/BOM, cost-to-MRP, samples and iterations, testing/stability/certificates of analysis, claims substantiation, product lifecycle and new SKUs. 🔨 skills, Supplier Graph

### C. Sourcing & supply chain
- Supplier discovery and vetting, RFQs and quote comparison, contract manufacturers, raw materials, packaging vendors, POs, QC and batch release, demand forecasting and reorder points, inventory, warehousing/3PL, inbound logistics, import/export. ✅ ERPNext (GPL) or InvenTree (MIT) for inventory and purchasing; 🔨 Supplier Graph MCP

### D. Regulatory, legal & IP
- Company setup, product licences, label compliance, claims checks, trademark search and filing, contracts (CM, NDA, distributor, creator), e-signature, privacy policy and T&Cs, EPR/sustainability, recalls and incidents. ✅ Documenso (AGPL) for e-signature; 🔨 compliance rule engine and country × category packs

### E. Brand & creative
- Naming, identity, brand guidelines, packaging and label design, product photography, video and UGC ads, asset library. ✅ Penpot (MPL) for design, ComfyUI (GPL, run as a separate service) for images, Remotion (special licence) for video templates; 🔨 brand-kit generator

### F. Commerce & channels
- D2C store, checkout and payments, marketplaces (Amazon, Flipkart, Walmart, Nykaa…), quick commerce, ONDC, retail/wholesale (B2B portal, distributors, modern trade), international/cross-border, subscriptions, pricing and promotions, catalog/PIM. ✅ Shopify AI Toolkit + MCPs, or Medusa (MIT) / Saleor (BSD) as the open engine; ✅ Razorpay MCP (MIT); 🔨 marketplace, quick-commerce and distributor skills

### G. Growth & marketing
- Paid ads (Meta, Google, marketplace and quick-commerce ads), organic social, creators/influencers/affiliates, SEO/AEO, email, SMS, WhatsApp, CRM/loyalty/referrals, reviews and UGC, PR, community, sampling/events, trade marketing. ✅ Google Ads MCP (Apache-2.0), Meta Ads MCP (MIT community or official), Postiz (AGPL) for social, listmonk (AGPL) or Mautic (GPL) for email, Twenty (AGPL) for CRM/creator CRM, marketingskills (MIT) and agency-agents (MIT) as a skill base; 🔨 creator workflow, India WhatsApp and COD flows

### H. Customer experience
- Support inbox, order-status (WISMO) automation, returns/exchanges, review responses, surveys/NPS. ✅ Chatwoot (MIT core), Formbricks (AGPL core), Anthropic commerce-agent blueprint

### I. Fulfilment & logistics
- Order management, shipping-label generation, failed-delivery (NDR), return-to-origin (RTO) and cash-on-delivery handling, returns logistics. ✅ Shiprocket MCP, aggregator APIs; 🔨 NDR/RTO agent

### J. Finance
- Bookkeeping, invoicing, tax (GST/VAT/US sales tax), e-invoices and e-way bills, payout and COD reconciliation, supplier payables, unit economics and P&L, cash flow, financing, investor updates. ✅ ERPNext + India Compliance (both GPL, run as a separate service); 🔨 reconciliation agent and P&L skills

### K. People & operations
- Hiring freelancers and agencies, SOPs/wiki, tasks and projects, approvals, meetings, vendor management. ✅ Paperclip provides tasks, org chart, approvals and budgets; ✅ Cal.com (MIT) for meetings

### L. Data & analytics
- Dashboards, attribution, cohorts/LTV, forecasting, morning brief. ✅ PostHog (MIT core), Metabase (AGPL); 🔨 brand-graph daily brief

---

## 3. Product journey (what the founder experiences)

1. **Start.** Two ways in: "I have an idea" or "I have a brand" (paste a store or Amazon link, or upload a label photo). Pick a country and a category.
2. **Shape (10 minutes, free).** Get a brand kit: name and trademark check, positioning, label compliance check, cost-to-MRP, manufacturer shortlist, store preview. **This is the moment that earns the signup.**
3. **Hire your company.** One click creates the brand as a Paperclip company: CEO agent, departments A–L as teams, budgets, and the founder as the board.
4. **Make.** RFQs go out, quotes come back, samples are tracked, licences and labels are prepared. The founder approves at each gate.
5. **Launch.** Store, marketplaces, payments, shipping, ads and WhatsApp flows go live. Approval inbox for spend and claims.
6. **Run (daily autopilot).** Morning brief, then agents handle tickets, NDR calls, reconciliations, reorders, creatives and reports. Humans handle relationships, signatures and judgement calls.
7. **Scale.** New SKUs, new channels and new countries come from installing more packs.

---

## 4. Architecture

- **Engine:** Paperclip (MIT), verified 2 Dec 2026:
  - The published npm package ran.
  - A custom brand company package (agentcompanies/v1 markdown) imported and created a company with its agents and a skill.
  - Agents run on Claude Code (claude-local adapter); other adapters exist: Codex, Gemini, Cursor, OpenClaw and others.
- **BaseUnicorn package** (MIT, markdown):
  - 12 teams, about 30 agents, about 100 skills, a country × category pack folder, and a .paperclip.yaml listing required secrets.
- **MCP layer:**
  - Existing servers we connect: Shopify, Razorpay, Google Ads, Meta Ads, Shiprocket, Activepieces.
  - New servers we write: Supplier Graph, Compliance Engine and Brand Graph.
- **Systems of record:** optional, self-hostable, installed per brand through Docker Compose profiles (ERPNext, Twenty, Chatwoot, listmonk, Postiz, PostHog, Penpot, Documenso).
- **Front door:** our own Next.js app (landing page, onboarding, brand kit, simplified approval inbox). It calls the Paperclip API, because Paperclip's own UI is aimed at technical users.

### Licence rules (verified against each repo's LICENSE file)
- **Embed or fork freely:**
  - MIT: Paperclip, Medusa, Cal.com, InvenTree, Razorpay MCP, marketingskills, agency-agents, Claude Agent SDK
  - BSD-3: Saleor
  - Apache-2.0: Google Ads MCP
  - MPL-2.0: Penpot
- **Run only as separate, unmodified services** (or publish any changes): AGPL (Twenty, Postiz, listmonk, Plausible, Documenso, Plane, Lago, Open Food Facts, Metabase), GPL (ERPNext, India Compliance, ComfyUI, Mautic), and split-licence repos (Chatwoot, PostHog, Formbricks, Activepieces, which mix an open core with enterprise directories).
- **Avoid in a hosted product:** Invoice Ninja (Elastic 2.0), Akaunting (BSL), n8n (fair-code), Pipeboard Meta MCP (BSL), Remotion (company licence needed above a size threshold).

---

## 5. Two-day ship plan (v0.1, launchable)

**Day 1 — the engine and the package**
1. Create the repo `baseunicorn` (MIT) and a package skeleton with 12 teams and about 30 agents.
2. Port and adapt the skill base from marketingskills and agency-agents' ecommerce agents.
3. Write 15 hero skills from Varun's ops playbook: RFQ, cost-to-MRP, label check, NDR/RTO, quick-commerce onboarding, reorder planning, P&L.
4. Write one pack: *Food & Supplements × India*. Add a general pack covering labelling, tax and EPR basics.
5. Wire up the MCPs: Shopify, Razorpay, Google Ads, Meta Ads.
6. Test end to end: run `paperclipai company import`, then one real SKU.

**Day 2 — the front door and the launch**
1. Build the Next.js landing page and signup, with the two entry paths, the brand-kit flow (calling Claude, then creating the Paperclip company through its API) and a pricing page.
2. Write a one-command install: Docker Compose with Paperclip and BaseUnicorn.
3. Submit a PR to paperclipai/companies adding "BaseUnicorn — Consumer Brand Company". It's the first commerce company in their catalog, which gives free distribution.
4. Launch content: demo video, README, X/LinkedIn thread, Product Hunt draft.

**Weeks 2–4:** Supplier Graph v1, more packs (Beauty × India; Supplements × US), a systems-of-record bundle, the hosted cloud tier.
