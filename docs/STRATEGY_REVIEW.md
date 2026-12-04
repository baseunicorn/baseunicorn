# Strategy review of SPEC_v2 (4 Dec 2026)

Input: `docs/spec/SPEC_v2.md` (44 sections), the original problem in `docs/archive/PRD.md` §2 and `docs/archive/RESEARCH.md`, and the code on `main` after Phase 5 (engine, Shopify connector, cockpit merged).
Goal: the best OS for consumer brands, built by one founder with Claude Code, without breaking at scale.

## 1. Verdict in one paragraph
SPEC_v2 has the right philosophy: workflows over agents, providers stay authoritative, verify after write, honest labels, sell-in ≠ sell-through. Its weakness is breadth. It describes 19 touchpoints, 9 channel types and 15+ providers, with two roadmaps (Phases 0–10 and A–L) that both put weeks of lifecycle and integration plumbing before a single paying brand gets a better week. **Best does not mean widest.** The plan below keeps the philosophy, narrows the build to the truth layer plus three workflows, moves the India-only advantage (quick-commerce reports) much earlier because it needs no API approval, and cuts or defers everything that is low-frequency, approval-gated or someone else's core business.

## 2. The sharpened problem
The founder is the integration layer between 12 functions and ~40 vendors, and each system's numbers disagree. The pain that makes someone pay is not "I need agents". It is:
1. "I don't know my real margin per SKU per channel." (Shopify GMV, Meta ROAS, Blinkit sell-through and Zoho ledger all disagree.)
2. "Money leaks where systems meet." (RTO, unclaimed q-com deductions, payout gaps, stockouts on fast movers, dead stock elsewhere.)
3. "I am the only one who can join the dots, so nothing runs without me."

So the order of value is **truth → alerts → proposed action → approved action → verified outcome.** Every phase below moves one step along that chain for a narrow slice.

## 3. Keep from SPEC_v2 (it's right)
- Per-domain/per-field source of truth with visible conflicts (§6.2–6.3)
- Provenance and status on every number: verified / estimated / missing / stale / conflict (§10.3, §15.2)
- Webhook inbox: verify → persist → enqueue → ack; never run agents inline (§12.1)
- Idempotent action ledger; `unknown_outcome` reconciled before any retry (§12.5)
- Verify after write (§13.5)
- Channel archetypes; q-com PO/GRN/deduction/settlement as its own model (§28, §29.5)
- Report import as a first-class feature (§37)
- Capability registry with honest labels (§38)
- Definition of done (§25) and non-negotiable rules (§41)

## 4. Add (missing or too late in SPEC_v2)
| # | Add | Why it matters | Phase |
|---|---|---|---|
| A1 | **Cost capture first.** `CostComponent` per SKU (COGS, packaging, inbound freight; effective dates, source, confidence) collected in a 2-minute onboarding step, CSV-importable | No landed cost, no true CM. The spec only asks for costs at §3.3 step 9 and models them at §34. Without it every margin number is an estimate | V2-1 |
| A2 | **Trust score per brand.** One number: share of today's key metrics whose inputs are verified and fresh | Founders see why a number is uncertain. Autonomy is allowed only above a threshold | V2-1 |
| A3 | **Global write kill switch** per brand (pause all external writes) | §18 mentions it in passing. It is the safety control that makes founders comfortable turning on autonomy | V2-1 |
| A4 | **Outcome ledger with ₹ value.** Each workflow declares how its value is computed (stockout days avoided × velocity × CM, deduction recovered, RTO saved) and labels it estimated or verified | The trial converts on "what BaseUnicorn did for you this month". The spec names an outcome ledger but never says how value is measured | V2-3 |
| A5 | **Free "Quick-commerce margin check".** Upload a Blinkit/Zepto/Instamart report → true sell-in margin after deductions, no login | The strongest India acquisition hook. Zero API dependency. Reuses the report-import parsers | V2-2 |
| A6 | **Postgres row-level security** on brand-owned tables in cloud mode, on top of `brandId` filtering | Defence in depth before many tenants share one database. App-level scoping alone fails on one missed `where` | V2-9 |
| A7 | **Cost metering per brand** (AI tokens + sync calls) feeding `UsageLedger` | We must know BaseUnicorn's own unit economics per plan before pricing is final | V2-1 |
| A8 | **Time-to-first-truth target:** a trusted health report within 10 minutes of connecting Shopify | The spec says "don't make them wait until morning" but sets no target. A target forces sync and metric design | V2-1 |
| A9 | **Ship v1 publicly now**, before v2 work | Phases 0–5 are merged. Waiting weeks for v2 delays content, stars and feedback. Ship Phase 7 (without desktop) first | V2-0b |

## 5. Cut or defer (with the reason)
| Spec area | Decision | Reason |
|---|---|---|
| §27.1 Company formation | **Cut to pack content** (a checklist skill) | Rare, owned by CAs and incorporation services, no data moat |
| §27.19 Export / international | **Defer** | Post-PMF expansion; packs cover country rules later |
| §27.12, §30.7 Retail / distributor / general trade | **Defer** (keep `channelType` values so the model has room) | Different buyer and workflow; would split focus |
| §27.13 Social / creator commerce | **Defer** | Attribution is weak; Meta read-only covers most of the signal |
| §30.6 ONDC | **Defer** | Partner-only route; low volume for the wedge ICP |
| §37.3 Email report intake | **Defer** | Mailbox access risk; manual upload first |
| §32.8 Command interface | **Defer** | Needs a stable object model; chat-to-mutation risk |
| §31.4 Tally local bridge | **Defer**; ship a Tally-importable CSV export instead | On-prem bridge is a support burden; export covers most of the value |
| §8.3 Delhivery direct | **Defer** until a paying brand needs it | Shiprocket covers most of the ICP |
| §8.6 Canva Autofill API | **Defer**; manual handoff with a generated brief now | Plan-gated (Pro/Teams), async jobs, little revenue impact |
| §8.7–8.8 Ad write actions | **Defer indefinitely**; read-only reporting | App review, and Meta/Google automate targeting themselves; our value is margin-aware recommendations |
| §8.9 Amazon SP-API build | **Apply now, build later**; settlement-report import in V2-2 | Approval takes calendar time; report import gives the money truth sooner |
| §30.5 Flipkart API | **Report import first** | Same reason |
| §10.4 `ProviderConnection` + `BrandIntegrationBinding` | **Minimal now**: add `externalAccountId`, unique `[brandId, key, externalAccountId]`. Full binding in the agency phase | Unblocks multi-store without a big migration |
| §13.3 / §36.3 new risk-class enums | **Don't add.** Map onto the existing `Risk` + flags | One risk model, already enforced by the engine |
| `WorkflowStep`, `EvidenceArtifact` as new tables | **Reuse** `Run`/`Task` and `Asset` with typed links | No second source of truth (spec §0 rule 4) |
| Lifecycle as a heavy Phase 1 (spec §20 Phase 1, §39 Phase B) | **Slim and later (V2-6)**: content-defined stages, milestone evidence, one Journey screen | Paying users are live brands. The journey feeds the idea-stage funnel but must not delay the truth layer |
| v1 Phase 6 Desktop app | **Founder decision needed. Recommendation: defer** | The moat runs 24/7 on webhooks and reconciliation; a sleeping laptop breaks "business under control". Electron + embedded Postgres + Apple/Windows signing costs days and money. Docker self-host keeps open-source credibility. Revisit once the ops product has paying users |

## 6. Re-sequenced roadmap (summary; prompts in `BUILD_PLAN_V2.md`)
| Phase | Ships | Unlocks |
|---|---|---|
| V2-0 | Docs, context system, core contracts (this PR) | Cheap, consistent Claude sessions |
| V2-0b | v1 public launch (old Phase 7 minus desktop) | Content, stars, feedback |
| V2-1 | **Truth layer**: costs, provenance and freshness on metrics, data policy, multi-account integrations, webhook inbox, action ledger, kill switch, trust score; real-store Shopify validation | Every later number is trustworthy |
| V2-2 | **Channels + report import**: channel accounts, archetypes, import centre, q-com and Amazon settlement parsers, q-com P&L, free q-com margin tool | India moat, no API approvals needed |
| V2-3 | **Workflow A: replenishment** across own warehouse + q-com held stock; PO draft/export; outcome ledger | First verified ₹ outcome |
| V2-4 | **Razorpay + Workflow C: payment/settlement reconciliation** | Cash truth |
| V2-5 | **Shiprocket + Workflow B: order → delivery, NDR/RTO** | Biggest India D2C leak |
| V2-6 | **Lifecycle-first UX**: Journey, Today v2, progressive onboarding, Connections control centre with honest labels | Product feels like one OS |
| V2-7 | **Zoho Books read-only + month-end close pack** | Accountant-ready |
| V2-8 | **Launch journey**: spec versions, PIM, claims evidence, Canva manual handoff, Shopify draft product | Idea → live store |
| V2-9 | **Scale and ship v2**: evals, RLS, billing (Stripe + Razorpay), observability | Paid at scale |
| Later | Meta/Google read-only, Amazon SP-API, Flipkart API, desktop, multi-brand/agency, retail, ONDC, export | — |

## 7. Decisions Varun needs to make (also in DECISIONS.md as "pending")
1. Desktop app: defer (recommended) or keep for launch?
2. Wedge ICP as stated in IDEA.md: confirm.
3. CM definitions: CM1 = net revenue − landed COGS; CM2 = CM1 − (shipping + packaging + payment/marketplace/platform fees + RTO cost); CM3 = CM2 − ad spend. Confirm.
4. Which q-com platform's reports first (recommend Blinkit, then Zepto)? Varun to supply sample exports (anonymised) for parser fixtures.
5. Start the Amazon SP-API developer application now (calendar time).

## 8. Update, 4 Dec 2026 (evening): D2C first, keep the stack, workflows are the product
Varun's direction: run a D2C brand efficiently **without changing its tools** (Shopify, Zoho, Meta, Shiprocket, Razorpay stay), with agents and one dashboard taking over the cross-tool work. Monetisation is secondary to that.

What changed:
- The product is now the workflow catalogue in `docs/WORKFLOWS.md`: **Run Pack v1** (12 workflows) then Wave 2 (12 more), built from research into where Indian D2C brands lose time and money (COD/RTO, NDR, WISMO, weight disputes, COD remittance, gateway payouts, stockouts, ad waste, retention, q-com).
- Positioning against Shopify Sidekick: Sidekick works inside Shopify; BaseUnicorn works across the tools Sidekick can't see.
- Quick-commerce recovery is one Wave 2 workflow (W21), not the wedge.
- Build order follows the workflows: runner + brief/P&L (Shopify only) → Shiprocket (RTO/COD) → Razorpay + messaging → Zoho (replenishment, close) → Meta read-only → one cockpit (release gate: Unbrand runs a week on it) → Wave 2 → build journey → scale.
- Customer zero is Unbrand. Proof metric: Varun's weekly ops hours halved, with every rupee saved traceable.
- Section 6 above is superseded by `docs/BUILD_PLAN_V2.md`; sections 2–5 still hold.
