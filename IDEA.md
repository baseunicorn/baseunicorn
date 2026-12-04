# IDEA.md — what BaseUnicorn is, and why

> Read this first, every session. It is short on purpose and changes rarely. Details live in the docs it points to.

## North star
**Be the best operating system a consumer brand runs on.** "Best" does not mean widest. It means the one place a founder trusts to say what is true about the business, what to do next, and whether it worked.

**The promise: keep Shopify, Zoho, Shiprocket, Razorpay and Meta. BaseUnicorn runs the work between them.** No migration, no new storefront, no new ledger. Agents do the daily cross-tool chores; the founder approves what matters; the dashboard shows what's true.

North-star metrics, per brand per week: **founder hours spent on ops** (down), **₹ recovered or saved** (verified in the outcome ledger), **verified workflow outcomes** (up). Guardrails: wrong external writes = 0, unapproved consequential actions = 0, data mismatches surfaced not hidden. First proof: Varun runs Unbrand on BaseUnicorn and halves his weekly ops time.

## The problem (Varun's framing, sharpened)
A consumer brand is about 12 functions and 40 vendors: manufacturer, lab, packaging, regulator, store, marketplaces, quick commerce, ads, creators, logistics, payments, accounting. Today **the founder is the integration layer.** They copy numbers between Shopify, Shiprocket, Razorpay, Zoho, Blinkit reports and spreadsheets, and they decide from memory.

Each tool sees one slice, and each slice disagrees:
- Shopify shows GMV, Meta shows ROAS, the Blinkit report shows sell-through, Zoho shows the ledger. **Nobody answers "am I making money on this SKU, on this channel, this week?"**
- Funding fell from $1.6B (2022) to under $0.9B a year, so brands must run lean. 60–65% stall at ₹1–50 Cr; most over-depend on Meta and under-invest in retention (sources in `docs/archive/RESEARCH.md`).
- Existing products each own one layer (Shiprocket, GoKwik, EasyEcom, Unicommerce). No open system goes from idea → product → compliance → channels → operations → growth.

**The insight:** the missing piece is not more AI. It is **trusted cross-system truth plus safe execution.** Agents acting on wrong numbers just make confident mistakes faster. So we build the truth layer first and let workflows act on it, with the founder approving anything that matters.

## What BaseUnicorn is
The control plane for a consumer business:
1. **Brand memory** — products, SKUs, costs, suppliers, claims, decisions, documents.
2. **Canonical data** — every provider's records normalised, with source, freshness and conflicts visible.
3. **Workflows** — outcomes like "don't stock out", "recover NDRs", "reconcile payouts", run by deterministic code + AI + people, with approvals.
4. **Verification** — every external write is read back. Done means the provider confirms it.

Agents are the machinery inside workflows. **The founder sees their business, not an org chart of agents.**

## Where we sit
Shopify's Sidekick now does in-store work (inventory and product organisation, segments, Inbox replies, Flow automations, custom admin apps). **We don't compete inside Shopify.** We own what it can't see: courier, payment gateway, books, ads, marketplaces and quick commerce, and the money that leaks between them. The work we run is listed in `docs/WORKFLOWS.md`.

## What we never build
A storefront, a design editor, an accounting ledger, a payment gateway, a carrier network, a marketplace, an ad platform, or a government portal. Shopify, Canva, Zoho/Tally, Razorpay, Shiprocket/Delhivery, Amazon, Blinkit and Meta keep their jobs. We connect them, reconcile them and coordinate the work between them.

## Who we serve, in order
1. **First user:** an India D2C brand, ₹50L–₹20Cr a year, on Shopify + Shiprocket + Razorpay (+ Zoho, Meta), 1–10 people, founder still joining the tools by hand. Unbrand is customer zero. Marketplaces and quick commerce come in wave 2.
2. **Funnel (signs up first):** aspiring founder with an idea → free tools → brand kit → build journey.
3. **Later:** growing teams, agencies running many brands, then global brands via packs (US first).

## Where we win (the moat, ranked)
1. **Contribution-margin truth across channels.** CM1/CM2/CM3 per SKU per channel, D2C orders, marketplace settlements and q-com sell-in kept as *different* commercial events. Hard to build, compounds with every connector.
2. **Operator judgement as software.** Varun's playbooks become workflows, skills and packs (open source, CC BY-SA prose).
3. **India operations global tools won't build.** COD risk, NDR/RTO, COD remittance, courier weight disputes, GST-aware finance; then quick-commerce PO→GRN→deduction→settlement via report import.
4. **Trust record.** An outcome ledger that shows what was done, approved and verified, and what it saved.
5. **Later, opt-in benchmarks.** "Your RTO is 2× the category median."

## Product laws (break one and the feature is wrong)
1. Lifecycle and outcomes first; agents are machinery.
2. Providers stay authoritative for their own records; never silently overwrite.
3. Read before write. Draft before commit. Verify after write.
4. Money, messages, publishing, legal and destructive actions need founder approval, enforced in code.
5. LLMs interpret and propose. Deterministic code calculates money, picks the source of truth, authorises and executes.
6. Show uncertainty: verified / estimated / missing / stale / conflict. Never hide an estimate inside a clean number.
7. Honest status labels: Live, Beta, Partner required, Report import, Manual handoff, Coming soon. A manual process is never "Connected".
8. Sell-in ≠ sell-through. GMV ≠ brand revenue. SKU ≠ listing. Platform ROAS ≠ first-party truth.
9. A workflow earns a connector. No connector without a workflow that needs it.
10. Make three workflows excellent before adding a tenth connector.

## Glossary
- **Brand** — one consumer brand; every business row has `brandId`.
- **Workspace** — the account (people, billing); can own several brands.
- **Pack** — country × category rules and skills (`company/packs/in-food-supplements`). The core stays neutral.
- **Workflow** — a versioned outcome definition (`core/workflow.ts` contract) with steps, approvals and verification.
- **Channel account** — one selling relationship (a Shopify store, an Amazon seller ID, a Blinkit vendor code) with a commercial model.
- **Integration mode** — how data arrives: api, mcp, partner, file, report_import, manual.
- **Sell-in / sell-through** — what we sold to the channel / what the channel sold to consumers.
- **CM1/CM2/CM3** — contribution after COGS / after variable fulfilment, fees and shipping / after ad spend.

## Where things are
| Need | File |
|---|---|
| The workflows we run (the product) | `docs/WORKFLOWS.md` + `packages/core/src/workflow-catalog.ts` |
| Rules for working in this repo | `CLAUDE.md` (+ the `CLAUDE.md` inside each package) |
| What to build next, with prompts | `docs/BUILD_PLAN_V2.md` |
| Why the plan changed, what we added and cut | `docs/STRATEGY_REVIEW.md` |
| Stack and when to scale what | `docs/TECH_STACK.md` |
| How the current system works | `docs/ARCHITECTURE.md` |
| Full product target (4k lines; use the index) | `docs/spec/INDEX.md` → `docs/spec/SPEC_v2.md` |
| Every decision with its reason | `docs/DECISIONS.md` |
