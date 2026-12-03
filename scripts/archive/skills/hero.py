# Hero skills (P0). Rendered by scripts/write_skills.py. Numbers are operator starting points — tune per brand.
HERO = {}

HERO["cost-to-mrp"] = dict(
 description="Build the landed-cost and MRP model for a SKU and show contribution margin per channel before anyone commits to a price, a CM or a pack size.",
 packs=["global-packaged-goods"], approval="required before an MRP is printed on artwork or published on any channel",
 when=["A new SKU after spec-and-bom is drafted, and again when real quotes arrive","Any input moves more than 5%: raw material, packaging, freight, channel fee card, tax rate","Before a pack-size or price change"],
 inputs=["Quotes from quote-comparison (product cost per unit at the chosen volume tier) and packaging-sourcing","Tax rate for the HSN code (confirm with the accountant; India MRP is tax-inclusive)","Channel fee cards: payment gateway, marketplace referral + closing + fulfilment, quick-commerce margin, retail and distributor margins","Shipping rate card and the expected units per order","brand-graph: target CM2 per channel and the approval threshold"],
 steps=["Build landed cost per unit: product + primary pack + secondary pack + label + inbound freight (3–5% of goods) + testing amortised over the batch (e.g. ₹40,000 of tests ÷ 3,000 units = ₹13/unit) + shrinkage allowance (1–2%).","Work back from a target: MRP candidates at 4×, 5× and 6× landed cost for supplements and beauty, 2.5–3.5× for food and home care, 1.8–2.2× for electronics.","For each MRP candidate, compute per channel: selling price after the usual discount → net of tax → minus channel fees → minus fulfilment (shipping ÷ units per order, plus RTO provision on COD) → minus landed cost = CM1; minus marketing = CM2.","Price-ladder check: compare price per serving / per 100 g against the 3 nearest competitors from competitor-teardown. Note where you sit (value, mid, premium).","Pick the MRP with CM2 ≥ 15% on the lead channel and ≥ 5% on every channel you plan to open in the first 90 days. Prefer psychological endings (₹499, ₹999, $24.99).","Write the model to brand-graph (`upsert_sku` with mrp and unit_cost) and attach the table to the task."],
 rules=["Landed cost above 25% of MRP for supplements/beauty, or above 40% for food → the MRP or the spec is wrong. Go back to product-lead before pricing.","D2C CM2 below 10% at a 25% ad-to-revenue ratio → do not launch D2C-first; launch marketplace-first or redesign the pack (bigger pack, bundle).","Quick-commerce CM2 below 5% → list only as a visibility play with a cap on units, or skip.","Never price within 3% of a round number above it (₹1,019 instead of ₹999 loses more conversion than it earns).","Pack-size rule: AOV must cover shipping at least 6× on D2C (₹70 shipping → AOV ≥ ₹420)."],
 output="A table per MRP candidate (channel · selling price · net revenue · fees · fulfilment · landed · CM1 · marketing · CM2 · verdict), the recommended MRP with a one-paragraph rationale, and the assumptions list. Saved to brand-graph and the task.",
 approval_text="Set MRP for <SKU> at <price>. Landed cost <x> (<y>% of MRP). CM2: D2C <a>%, <marketplace> <b>%, <q-com> <c>%. Approve before artwork goes to print?",
 checklist=["Every cost line is a quote or a labelled assumption","Tax treatment is right for the country (inclusive in India/UK/EU, exclusive in US/CA)","CM2 shown for every planned channel"],
 refs=["Your channel fee cards (Amazon Seller Central fee schedule, Flipkart rate card, quick-commerce term sheets) — attach the version and date you used"],
)

HERO["unit-economics"] = dict(
 description="Compute true per-order and per-customer economics from real data every week, so growth spend is decided on contribution margin and payback, not revenue.",
 packs=["global-packaged-goods"], approval="none to compute; required before changing budgets or prices based on it",
 when=["Every Monday for the previous week","Before any budget increase above the approval threshold","When a channel's CM2 drops more than 3 points week on week"],
 inputs=["Orders and refunds (Shopify MCP), payouts and fees (Razorpay MCP, marketplace settlement reports)","Ad spend by campaign (Meta Ads, Google Ads MCP)","Shipping invoices and RTO/NDR outcomes (aggregator)","Landed cost per SKU from brand-graph (cost-to-mrp)","Cohort repeat data from cohort-ltv"],
 steps=["Build the order waterfall: gross sales → discounts → returns/RTO → net sales → COGS (landed) → shipping & packaging → payment fees → CM1 → marketing → CM2 → fixed costs → EBITDA.","Compute per order: AOV, CM1/order, CM2/order. Compute per new customer: blended CAC = new-customer ad spend ÷ new customers.","Payback: months until cumulative CM1 per customer ≥ CAC, using cohort repeat curves.","Split by channel and by payment mode (COD vs prepaid) — COD orders carry RTO cost and usually lower CM.","Flag the three biggest leaks in ₹ terms (e.g. RTO ₹1.2L, discounting ₹80k, a loss-making campaign ₹45k)."],
 rules=["CM2 < 0 on a channel for 2 consecutive weeks → recommend pausing scale spend there.","First-order CM1 must cover at least 60% of CAC, otherwise growth depends entirely on repeat — check cohort-ltv before scaling.","Payback > 6 months on D2C with < ₹50 lakh in the bank → cap acquisition spend at current level.","RTO cost > 4% of net sales → hand off to in-ndr-rto-recovery and in-cod-to-prepaid."],
 output="A one-page weekly unit-economics note (waterfall, per-channel CM, CAC, payback, top 3 leaks with ₹ impact) posted to the task and stored via brand-graph `record_kpis`.",
 approval_text="Based on last week's unit economics, change <budget/price/rule> from <a> to <b>. Expected impact: <₹/week>. Approve?",
 checklist=["Ties to payouts within 1%","COD/RTO costs included","Every number has its data source and date range"],
 refs=[],
)

HERO["coa-check"] = dict(
 description="Check every certificate of analysis (COA) against the approved spec before a batch is released, and catch the failures that make labels lie.",
 packs=["global-packaged-goods","in-food-supplements"], approval="batch release always needs human sign-off (batch-release)",
 when=["Every incoming batch of finished goods, before it is sold","Every incoming lot of active raw material for brand-owned formulas","When a third-party (NABL/ISO 17025) test result arrives"],
 inputs=["The COA (PDF/photo) — extract fields with Haiku into a table","The approved spec from brand-graph (actives with targets and tolerances, micro limits, heavy metals, moisture, pH, physical description)","Label claims from the claims ledger"],
 steps=["Confirm the COA is for this batch: batch number, product name, manufacturing and expiry dates match the batch record and the carton.","Confirm the lab: in-house or third-party; accreditation and scope (an NABL/ISO 17025 lab accredited for that test method). In-house-only COAs get a 'verify' flag on the first 3 batches.","Line up each parameter against spec: result, unit, method, limit. Mark pass/fail/missing.","Check actives against label claims: assay ≥ 100% of label claim at release is a common target for supplements so the product still meets the claim at end of shelf life (confirm your overage policy with the formulator).","Check microbiology (TPC, yeast & mould, E. coli, Salmonella, S. aureus as applicable) and heavy metals (Pb, As, Cd, Hg) against the pack's limits.","Write the verdict and hand to batch-release."],
 rules=["Any active below label claim → FAIL. Do not release; request retest at a third-party lab.","Micro or heavy metals over limit → FAIL and quarantine. Start recall-playbook if any units have shipped.","Missing parameter that the spec requires → HOLD until provided.","Results identical to the decimal across 3+ consecutive batches → suspicious; request a third-party test.","COA older than the batch or dated before manufacture → reject the document."],
 output="A COA check table (parameter · spec · result · status · method · lab), verdict PASS / HOLD / FAIL, stored with the batch in brand-graph and linked from the claims ledger.",
 approval_text="COA for batch <n> of <SKU>: <PASS/HOLD/FAIL>. <k> parameters checked, <issues>. Approve release / request retest?",
 checklist=["Batch numbers match","Lab accreditation and scope recorded","Every label claim has a matching assay result"],
 refs=["FSSAI notified/NABL-accredited labs — https://nabl-india.org (directory)","Pack limits in company/packs/<pack>/rules"],
)

HERO["sample-evaluation"] = dict(
 description="Run a structured, blind evaluation of manufacturer samples against the brief so the CM decision is made on evidence, not on the nicest sales rep.",
 packs=["global-packaged-goods"], approval="required before choosing a manufacturer or paying any sample/development fee",
 when=["Samples arrive from 2+ manufacturers after quote-comparison","A reformulation or flavour change","A second-source qualification"],
 inputs=["Product brief and spec (product-brief, spec-and-bom)","Samples with the supplier's spec sheet and any COA","An evaluation panel: 5–8 people from the target customer profile, not just the team"],
 steps=["Code the samples (A, B, C) so the panel doesn't know who made which.","Score each sample 1–5 on: taste/feel/fit (category-specific), mixability or texture, smell, appearance, packaging fit, and 'would buy again'.","Run lab checks for the claims that matter (protein %, SPF, active assay) on the top 2 samples — budget ₹5,000–₹15,000 per test in India.","Compare against the brief: does it meet every must-have? List gaps.","Combine: 50% panel score, 30% spec/lab conformance, 20% commercial (price, MOQ, lead time from quote-comparison).","Write the recommendation with the runner-up as backup."],
 rules=["Any must-have from the brief missed → the sample is out, whatever its score.","Panel 'would buy again' below 3.5/5 average → do not launch on this sample; iterate.","If lab results differ from the supplier's spec sheet by more than 10% on a claimed active → disqualify or retest.","Ask for a second round only if the gap is specific and fixable in one iteration (flavour, sweetness, viscosity)."],
 output="Scorecard table (criterion × sample), lab results, recommendation and backup, saved to brand-graph supplier records (status: sampling → approved/rejected).",
 approval_text="Recommend <CM> sample <code> (score <x>/5, lab conformance <y>). Backup: <CM2>. Approve moving to a pilot batch?",
 checklist=["Blind coding used","Panel matches target customer","Lab results attached for headline claims"],
 refs=[],
)

HERO["find-contract-manufacturer"] = dict(
 description="Build a vetted shortlist of 3–6 contract manufacturers for a product, with licences verified before anyone asks for samples.",
 packs=["global-packaged-goods","in-food-supplements"], approval="required before contacting manufacturers (outreach is a third-party message)",
 when=["After the product brief and spec draft are approved","When an existing CM fails on quality, capacity or price"],
 inputs=["Spec/BOM (format, actives, pack size), target volumes and target cost","supplier-graph.search_suppliers results (verified seed + official registries + discovery links)","Location preference (freight to your warehouse matters: inbound can be 3–8% of COGS)"],
 steps=["Run `supplier-graph.search_suppliers` with need=cm, the category and location. Start from verified entries; use discovery links for manual search only.","For each candidate, verify before contact: licence (`supplier-graph.verify_licence`, e.g. FSSAI 14-digit number on FoSCoS), GSTIN (`verify_gstin`), and that the licence covers the product category and format.","Check capability fit: do they already make this format (capsules vs gummies vs powder are different lines)? Ask for 2 reference brands.","Score 1–5 on: format fit, licence/quality systems (GMP, ISO 22000/FSSC, third-party audits), MOQ fit, location, responsiveness.","Keep 3–6. Hand to rfq-contract-manufacturer."],
 rules=["No valid licence covering the category → exclude.","Only makes the format via a sub-contractor → mark 'broker'; acceptable only with the actual plant disclosed and audited.","MOQ above 2× your first-batch budget → keep only if they offer a trial batch.","No response in 3 working days to an approved enquiry → drop to backup."],
 output="Shortlist table (name · format fit · licence verified Y/N + link · MOQ · location · score · notes) saved to brand-graph suppliers with status prospect.",
 approval_text="Contact <n> shortlisted manufacturers (<names>) with an enquiry? No commitment is made.",
 checklist=["Every licence verified on the official portal","No marketplace scraping used","Reasons recorded for each exclusion"],
 refs=["FoSCoS — https://foscos.fssai.gov.in","GST taxpayer search — https://services.gst.gov.in/services/searchtp"],
)

HERO["quote-comparison"] = dict(
 description="Normalise manufacturer quotes into one landed-cost comparison so the cheapest-looking quote doesn't win by hiding costs.",
 packs=["global-packaged-goods"], approval="required before selecting a supplier or paying any advance",
 when=["Quotes arrive from an RFQ (rfq-contract-manufacturer, packaging-sourcing)","Re-benchmarking a running supplier"],
 inputs=["Quotes (PDF, email, WhatsApp) — extract with Haiku into the standard fields","The RFQ fields so every quote is compared on the same spec and volumes","Freight estimate to your warehouse"],
 steps=["Extract each quote into: price per unit at each volume tier, what's included (packaging, label, testing, COA, freight, GST), MOQ, lead time (first + repeat), advance %, payment terms, validity date.","Normalise to landed cost per unit at YOUR planned volume: add anything excluded (e.g. testing ₹40k per batch ÷ units; packaging if brand-supplied; freight).","Add the cost of cash: advance % × order value × (lead time in months) × 1.5%/month.","Rank on landed cost, then on risk (advance, track record, licence, lead time).","Show the decision table and the recommendation."],
 rules=["Quotes not on the same spec → send back; never compare a 20 g-protein scoop with a 24 g one.","A quote more than 25% below the median → ask what's different (actives grade, overage, testing). Cheap usually means spec drift.","Advance above 50% with no prior orders → negotiate (moq-negotiation-prep) or prefer an alternative within 5% cost.","Lead time longer than your stock cover at launch + 30 days → risk flag."],
 output="Comparison table (supplier · price at tier · inclusions · normalised landed cost · MOQ · lead time · advance · cost of cash · risk) and a recommendation, saved to brand-graph RFQ quotes.",
 approval_text="Select <supplier> at <landed cost>/unit (vs <next> at <cost>). Advance <x>% = <₹>. Approve selection (no payment yet)?",
 checklist=["All quotes on the same spec and tier","Exclusions added back","Validity dates noted"],
 refs=[],
)

HERO["moq-negotiation-prep"] = dict(
 description="Prepare the negotiation brief to bring a supplier's MOQ, price or advance down to what a launch budget can carry.",
 packs=["global-packaged-goods"], approval="required before making any offer or commitment",
 when=["The preferred supplier's MOQ or advance exceeds the first-batch budget","Reorders where volume has grown 2× since the last price"],
 inputs=["quote-comparison table","First-batch budget and cash runway from finance","Demand forecast for 6 months (demand-forecast)"],
 steps=["Work out what you can actually commit: units = first-batch budget ÷ landed cost; months of cover = units ÷ forecast monthly sales.","Prepare 4 levers, in order of what costs the supplier least: (1) split delivery — commit full MOQ, take it in 2–3 call-offs; (2) shared raw-material lot with your next SKU; (3) higher unit price for a trial batch (often +8–15% for half MOQ); (4) longer commitment (12-month volume letter, non-binding).","Prepare the advance ask: 30% advance / 70% on dispatch is common; propose 25/75 or 30% / 70% within 15 days of delivery once you have 2 clean batches.","Set walk-away numbers: max price, max MOQ, max advance.","Write the talk track and the email."],
 rules=["Never commit to more than 6 months of forecast cover for a new SKU with shelf life ≤ 24 months.","A 'trial batch' premium above 20% → compare with the backup supplier before accepting.","Don't trade formula ownership for a better price."],
 output="A one-page negotiation brief (position, levers, walk-away numbers, draft message) attached to the RFQ in brand-graph.",
 approval_text="Negotiate with <supplier>: ask for <MOQ/price/advance>, walk away above <x>. Approve sending this offer?",
 checklist=["Walk-away numbers set","Cash impact shown","Shelf life vs cover checked"],
 refs=[],
)

HERO["packaging-sourcing"] = dict(
 description="Source primary and secondary packaging that fits the product, the budget and the label rules, with lead times that don't block launch.",
 packs=["global-packaged-goods","in-food-supplements"], approval="required before placing packaging orders or paying for print plates/tooling",
 when=["After format and pack size are set in spec-and-bom","A redesign, a supplier failure or a cost-down project"],
 inputs=["Product format, fill weight/volume, shelf life and storage needs (moisture, light, oxygen)","Brand identity and label design brief","Volumes (first batch + 12-month forecast)"],
 steps=["Choose the pack type with the CM: e.g. HDPE jar with induction seal and silica sachet for powders/capsules; stand-up pouch with zip (barrier laminate) for powders; PET bottle for liquids; airless pump for actives.","Check compatibility: the CM's line must fill this pack (neck size, pouch width). Get a fill trial.","RFQ 2–3 packaging vendors via supplier-graph.draft_rfq: price at 2 tiers, MOQ (printed pouches often 5,000–10,000; labels 1,000+), print method (digital for small runs, rotogravure for large), lead time, plate/cylinder costs.","Request food-contact / migration compliance declarations where relevant.","Run a 1.2 m drop test and a 48-hour leak test on filled samples for D2C.","Compute EPR implications (epr-packaging-calc) — mono-material packs are cheaper to comply with."],
 rules=["First batch under 3,000 units → use stock containers + printed labels/sleeves, not custom printed pouches (avoids cylinder costs and big MOQs).","Lead time longer than CM lead time → order packaging first; packaging is the most common launch delay.","Packaging cost above 8% of MRP for supplements (12% for beauty) → simplify (drop the mono-carton, smaller cap).","Never approve print without a signed-off proof (dieline-and-artwork-handoff) and a PASS from label-check."],
 output="Packaging spec sheet, vendor comparison, test results and the recommended order, saved to brand-graph SKU spec.",
 approval_text="Order <qty> <pack> from <vendor> at <₹/unit>, lead time <d> days, plates/tooling <₹>. Approve?",
 checklist=["Fill trial done","Drop/leak test passed","Label-check PASS on final artwork"],
 refs=["Indian Institute of Packaging — https://www.iip-in.com"],
)

HERO["reorder-planning"] = dict(
 description="Set reorder points and order quantities for every SKU so you never stock out and never sit on expiring stock.",
 packs=["global-packaged-goods"], approval="required before issuing a purchase order",
 when=["Daily check of stock cover; weekly review of reorder points","Lead time or demand changes by more than 15%","Before festive/sale peaks (6–8 weeks ahead)"],
 inputs=["Stock on hand and in transit by location (OMS, 3PL, marketplace FBA, quick-commerce warehouses)","Daily sales by SKU (last 8 weeks) and demand-forecast","Supplier lead time (order → goods received) and its variability","Shelf life and minimum remaining shelf life accepted by channels"],
 steps=["Average daily demand D = forecast for the next lead-time window ÷ days.","Safety stock = Z × σ(daily demand) × √(lead time days). Use Z = 1.65 (95% service) for hero SKUs, 1.28 (90%) for the tail.","Reorder point = D × lead time + safety stock.","Order quantity = max(MOQ, D × (review period + lead time) + safety stock − stock on hand − on order), rounded to case packs.","Cap by shelf life: never hold more than (shelf life − channel minimum remaining life − 30 days) of demand.","When stock ≤ reorder point, draft the PO (purchase-order) and request approval."],
 rules=["Stock cover < lead time + 7 days on a hero SKU → urgent approval request.","Quick-commerce and marketplaces often reject inward stock with less than 60–70% shelf life remaining — check each channel's rule and plan FEFO (fefo-expiry-control).","Cover > 120 days on a SKU with ≤ 18 months shelf life → stop reorders, push sell-through.","Do not reorder on a SKU with an open quality issue (coa-check HOLD/FAIL)."],
 output="Reorder table per SKU (on hand · on order · daily demand · lead time · safety stock · reorder point · suggested qty · cover days) and draft POs, saved to brand-graph.",
 approval_text="Reorder <qty> of <SKU> from <supplier> for <₹>. Cover falls to <d> days on <date> without it. Approve PO?",
 checklist=["All stock locations counted","Shelf-life cap applied","MOQ and case pack respected"],
 refs=[],
)

HERO["in-fssai-licensing"] = dict(
 description="Work out which FSSAI registration or licence a food or supplement brand needs in India and assemble the FoSCoS application pack for a human to file.",
 packs=["in-food-supplements"], approval="filing is always done by a human; agent prepares documents only",
 when=["Before the first product is manufactured or sold","Turnover crosses a tier, a new state or an import begins","Annual renewal / annual return windows"],
 inputs=["Business model: brand owner with a CM (marketer), own manufacturing, importer, e-commerce seller","Turnover estimate and states of operation","Entity documents, address proof, CM's licence copy"],
 steps=["Determine the tier from IN-FSSAI-LIC-001 (compliance-engine.required_licences): basic registration, State or Central licence. Note that operating across states, importing or e-commerce FBO activity commonly pushes you to Central — confirm on FoSCoS before applying.","List the kinds of business to select on FoSCoS (e.g. 'Trade/Retail — Marketer' or 'Manufacturer'), and the food categories (health supplements map to the Nutra regulations).","Check product approval: any non-standardised or novel ingredient needs product approval (IN-FSSAI-NOVEL-001) — budget months, not weeks.","Build the document pack: ID and address proof, entity proof (incorporation/partnership deed/GST), premises proof, list of food categories, CM licence and agreement, food safety management plan if required, NOC where applicable.","Prepare the label to show the brand owner's licence number (and the manufacturer's) — run label-check.","Add renewal and annual-return dates to compliance-calendar."],
 rules=["Never sell or list before the licence/registration number is issued — marketplaces ask for it at listing.","If the CM's licence doesn't cover the product category, the CM can't make it for you — stop.","Every rule used is from the pack with source and as_of; unverified rules are presented as 'confirm with consultant'."],
 output="A licence decision note (tier, why, sources), a document checklist with status, and the draft application summary for a human to file on FoSCoS.",
 approval_text="Apply for FSSAI <tier> licence as <kind of business> for <categories>. Fee <₹> per year (confirm on FoSCoS). Approve filing by <person>?",
 checklist=["Tier decision cites IN-FSSAI-LIC-001 and as_of","CM licence verified on FoSCoS","Calendar entries created"],
 refs=["FoSCoS — https://foscos.fssai.gov.in","FSSAI health supplements — https://fssai.gov.in/cms/health-supplements.php"],
)

HERO["in-quick-commerce-onboarding"] = dict(
 description="Get a product listed and selling profitably on Indian quick-commerce apps (Blinkit, Zepto, Swiggy Instamart, BB Now) without burning margin on visibility.",
 packs=["in-food-supplements"], approval="required before signing terms, committing inventory or spending on platform ads",
 when=["After D2C/marketplace shows repeat demand (rule of thumb: 300+ orders/month in target cities)","A distributor or platform category manager reaches out"],
 inputs=["Cost-to-MRP with quick-commerce CM2","Brand assets: catalog images, FSSAI licence, GST, trademark status, barcodes (GS1)","Target cities and dark-store clusters"],
 steps=["Check fit: impulse or top-up purchase, price point that works at ~MRP, compact and sturdy pack, shelf life ≥ 9 months (platforms reject short-dated inward stock).","Choose the route: direct seller onboarding vs via an aggregator/distributor (adds ~5–10% margin but handles POs, inwarding and claims).","Prepare the catalog: GS1 barcodes, 6+ images incl. back-of-pack and nutrition, exact net quantity, MRP, shelf life, case size, HSN and GST.","Negotiate terms: platform margin (25–35% typical), payment terms, visibility/listing fees, shortage and expiry claims process, return policy for near-expiry.","Plan launch: 1–2 cities, 30–60 dark stores, initial PO sizing from demand-forecast, sampling or in-app ads with a hard budget cap.","Hand ongoing PO and payout reconciliation to in-quick-commerce-po-recon."],
 rules=["CM2 after platform margin and ads below 5% → launch only as a capped visibility play or skip.","Sell-through below 1 unit/store/week after 6 weeks → stop expansion, fix listing/price/visibility.","Fill-rate on POs below 90% hurts ranking — don't accept POs you can't fill.","Never accept terms where expiry and damage claims are open-ended; insist on a claims window and evidence."],
 output="Onboarding plan, signed-off term sheet summary, catalog file and launch tracker in brand-graph; weekly sell-through report.",
 approval_text="Sign <platform> terms: margin <x>%, payment <d> days, launch <cities>/<stores> with first PO <units>. Visibility budget cap <₹>. Approve?",
 checklist=["Shelf life meets inward norms","GS1 barcodes registered","Claims process written into terms"],
 refs=[],
)

HERO["in-cod-to-prepaid"] = dict(
 description="Shift Indian D2C orders from cash-on-delivery to prepaid with nudges that cost less than the RTO they prevent.",
 packs=["in-food-supplements"], approval="required to change checkout payment options, incentives or COD fees",
 when=["COD share above 40% or RTO above 15%","Weekly review alongside in-ndr-rto-recovery"],
 inputs=["Orders by payment mode, pincode, campaign and RTO outcome (last 60 days)","RTO cost per order (forward + reverse freight + handling + damaged stock)","Checkout app capabilities (partial COD, prepaid discount, COD fee, OTP)"],
 steps=["Measure: COD share, RTO% COD vs prepaid, RTO cost per COD order. Typical Indian data shows COD RTO many times prepaid RTO.","Compute break-even incentive: max prepaid discount = P(RTO|COD) × RTO cost − P(RTO|prepaid) × RTO cost. E.g. 25% × ₹300 − 4% × ₹300 ≈ ₹63 per order.","Test nudges in order of cost: (1) prepaid-first checkout layout + UPI intent; (2) 'prepaid ships first'; (3) small prepaid discount within break-even; (4) COD fee ₹29–49; (5) partial COD (₹99 upfront) on risky pincodes; (6) COD → prepaid conversion message after order via WhatsApp with a link.","Run each as an A/B for 2 weeks or 1,000 orders, whichever is first; measure net delivered revenue, not conversion alone.","Roll out winners; keep COD for low-risk pincodes and repeat customers with delivered history."],
 rules=["Prepaid incentive must stay below break-even per order.","Conversion drop is acceptable if delivered orders × CM rise — judge on delivered CM.","Repeat customers with 2+ delivered COD orders keep COD.","Pincodes with RTO > 30% → partial COD or prepaid only (also in in-ndr-rto-recovery)."],
 output="A weekly COD→prepaid report (COD share, RTO by mode, tests running, ₹ saved) and approval requests for rule changes.",
 approval_text="Change checkout: <rule> (e.g. ₹39 COD fee, 5% prepaid discount). Break-even <₹>/order; expected RTO −<x> pts. Approve?",
 checklist=["Break-even computed from your own RTO cost","Judged on delivered CM","Repeat-customer exception applied"],
 refs=["ClickPost ecommerce RTO statistics (2026) — industry benchmark, verify against your own data"],
)

def merge_existing():
    """Hero skills that already had real content in the kit keep it; we only bump status and add review flags."""
    return ["label-check", "rfq-contract-manufacturer", "in-ndr-rto-recovery"]
