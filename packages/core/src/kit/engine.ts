/**
 * Deterministic kit engine. Produces every section from the founder's input, the catalog, the packs
 * and the supplier seed. The AI layer (ai.ts) can replace summary/names/positioning/spec text.
 */
import suppliersData from "../../generated/suppliers.json";
import { type Category, type Country, formatMoney } from "../catalog";
import { checkLabel, DISCLAIMER, PACKS, requiredLicences, resolvePacks, isLabelRule } from "../compliance";
import type { BrandInput, KitInput, LabelCheckResult, Supplier } from "../schemas";
import type { AiKitDraft } from "./ai";
import { type CostModel } from "./costing";
import { keywords } from "./names";

const SUPPLIERS = suppliersData as unknown as Supplier[];

export const TEAMS = {
  strategy: "Strategy & Insights",
  product: "Product (NPD)",
  sourcing: "Sourcing & Supply",
  regulatory: "Regulatory & Legal",
  brand: "Brand & Creative",
  commerce: "Commerce & Channels",
  growth: "Growth & Marketing",
  cx: "Customer Experience",
  fulfilment: "Fulfilment & Logistics",
  finance: "Finance",
  data: "Data & Analytics",
  leadership: "Leadership",
} as const;

export type Summary = AiKitDraft["summary"];
export type Positioning = AiKitDraft["positioning"];
export type Spec = AiKitDraft["spec"] & { makerType: string; shelfLife: string; facts?: { label: string; value: string }[] };

const productNoun = (input: KitInput) => (input.path === "idea" ? input.idea : input.productName);

const FORMAT_HINTS: [RegExp, RegExp][] = [
  [/\b(coffee|shake|whey|protein|powder|mix|latte|creatine|collagen|electrolyte)/i, /powder|mix/i],
  [/\bgumm/i, /gumm/i],
  [/\b(drink|shot|juice|beverage|soda|tonic|kombucha|water)/i, /beverage|liquid|rtd|shot/i],
  [/\b(cookie|bar|snack|chips|crisps|bites|granola|namkeen|makhana)/i, /snack/i],
  [/\b(spread|butter|sauce|jam|pickle|chutney|dip)/i, /spread|sauce/i],
  [/\b(oil)/i, /oil/i],
  [/\b(serum)/i, /serum/i],
  [/\b(cream|lotion|moisturi[sz]er|balm)/i, /cream|lotion/i],
  [/\b(sunscreen|spf)/i, /sunscreen/i],
  [/\b(shampoo|conditioner|hair)/i, /hair|shampoo/i],
  [/\b(tea|infusion|kadha)/i, /tea/i],
  [/\b(capsule|tablet|pill|softgel)/i, /capsule|tablet/i],
  [/\b(tee|t-shirt|shirt|hoodie)/i, /tee/i],
  [/\b(earbud|headphone|speaker|audio)/i, /audio/i],
  [/\b(charger|power ?bank|cable)/i, /charger|power/i],
  [/\b(treat|chew)/i, /treat/i],
];

/** Pick the category format that best matches the idea text (falls back to the category default). */
export function pickFormat(text: string, category: Category): string {
  for (const [idea, fmt] of FORMAT_HINTS) {
    if (idea.test(text)) {
      const hit = category.formats.find((f) => fmt.test(f));
      if (hit) return hit;
    }
  }
  const words = keywords(text);
  return category.formats.find((f) => words.some((w) => f.toLowerCase().includes(w))) ?? category.formats[0];
}

export function engineSummary(input: KitInput, country: Country, category: Category): Summary {
  const kw = keywords(productNoun(input));
  const thing = productNoun(input).replace(/\.$/, "");
  const customer = {
    supplements: "Urban 25–40-year-olds who already buy one supplement and read labels before they buy",
    "food-beverage": "Busy 22–40-year-olds swapping a daily habit for a better-for-you version",
    beauty: "18–35-year-olds with a routine who research ingredients before buying",
    "wellness-ayurveda": "30–50-year-olds who trust traditional ingredients but want modern formats",
    fashion: "18–30-year-olds who buy on Instagram and value fit and fabric over logos",
    "pet-care": "First-time pet parents in metros who treat pets as family",
    "baby-kids": "New parents (0–3 years) who over-research safety and ingredients",
  } as Record<string, string>;
  return {
    headline: `${thing} for ${country.name === "Somewhere else" ? "your market" : country.name}, positioned in ${category.name.toLowerCase()}.`,
    product: `${thing}${input.path === "idea" && input.details ? ` — ${input.details.slice(0, 220)}` : ""}. First SKU in a ${pickFormat(productNoun(input), category).toLowerCase()} format, built to be repeat-purchased.`,
    customer: customer[category.slug] ?? `Online-first 22–40-year-old shoppers in ${country.name === "Somewhere else" ? "your market" : country.name} who already buy ${category.name.toLowerCase()} and want a better option`,
    pains: [
      `Current ${kw[0] ?? "options"} are either generic or overpriced for what is inside`,
      "Hard to trust claims — labels are vague about quantities and sourcing",
      "Buying is inconvenient: not available where they already shop",
    ],
    whereTheyShop: [country.marketplaces[0], country.quickCommerce[0], "Brand websites via Instagram"].filter(Boolean) as string[],
    risks: [
      category.claimRisk === "high" ? "Claims risk: regulators and platforms police health/beauty claims closely" : "Differentiation risk: easy for others to copy",
      "Customer acquisition cost may exceed first-order margin — retention has to carry the economics",
      "Working capital: MOQ and lead times lock up cash before the first sale",
    ],
  };
}

export function enginePositioning(input: KitInput, category: Category, brand: string): Positioning {
  const kw = keywords(productNoun(input));
  return {
    statement: `For ${category.name.toLowerCase()} shoppers who want proof, not promises, ${brand} is the ${kw[0] ?? category.name.toLowerCase()} brand that shows exactly what is inside, unlike legacy brands that hide behind vague labels.`,
    pitch: `${kw[0] ? kw[0].charAt(0).toUpperCase() + kw[0].slice(1) : "Everyday essentials"}, made honest.`,
    pillars: ["Radical transparency (every number on pack is tested)", "Made for daily use, not a one-time trial", "Fair price per use"],
    proofPoints: ["Third-party lab report (COA) for every batch, linked by QR", category.tests[0] ?? "Independent testing", "Named manufacturing partner with a valid licence"],
    tone: ["Plain-spoken", "Confident", "Warm"],
  };
}

export function engineSpec(input: KitInput, category: Category, model: CostModel, country: Country): Spec {
  const f = (n: number) => formatMoney(n, country);
  if (input.path === "brand") {
    const facts = [
      { label: "Product", value: input.productName },
      { label: "Brand", value: input.brandName || "—" },
      { label: "MRP", value: input.mrp ? f(input.mrp) : "not provided" },
      { label: "Net quantity", value: input.netQuantity || input.label?.net_quantity || "not provided" },
      { label: "Claims", value: input.claims || (input.label?.claims ?? []).join(", ") || "none listed" },
      { label: "Channels", value: input.channels.join(", ") || "not provided" },
    ];
    return {
      format: pickFormat(`${input.productName} ${input.description}`, category), packSize: input.netQuantity || "—", components: [], tests: category.tests,
      openQuestions: ["Is the current COA less than 6 months old?", "Who owns the formula — you or the manufacturer?", "What is the reorder lead time and MOQ?"],
      makerType: category.makerType, shelfLife: category.shelfLifeMonths ? `${category.shelfLifeMonths} months (typical)` : "n/a", facts,
    };
  }
  return {
    format: pickFormat(productNoun(input), category),
    packSize: category.slug === "supplements" ? "30 servings (one month)" : category.slug === "food-beverage" ? "Single-serve + 6-pack" : "Standard retail size",
    components: [
      { item: "Core product", spec: `${productNoun(input)}`, note: `Target cost ${f(model.unit.product)} per unit` },
      { item: "Primary packaging", spec: category.rawMaterials.at(-1) ?? "Primary pack", note: `Target ${f(model.unit.packaging)} incl. label` },
      { item: "Secondary packaging", spec: "Shipper carton / mono-carton", note: "Plan for 1.2 m drop test for D2C" },
      { item: "Label", spec: "Per pack rules (see compliance)", note: "Run label-check before print" },
      ...category.rawMaterials.slice(0, 2).map((r) => ({ item: r, spec: "To be specified with the manufacturer", note: "Ask for 2 alternates" })),
    ],
    tests: category.tests,
    openQuestions: ["Which format wins on cost per serving at your MOQ?", "Can the manufacturer supply a sample in 3 weeks?", "Who owns the formula and tooling?"],
    makerType: category.makerType,
    shelfLife: category.shelfLifeMonths ? `${category.shelfLifeMonths} months (typical; confirm with stability data)` : "n/a",
  };
}

export type ComplianceData = {
  packs: { slug: string; name: string; version: string; as_of: string }[];
  warnings: string[];
  regulators: string[];
  licences: ReturnType<typeof requiredLicences>;
  checklist: { rule_id: string; title: string; severity: string; source: string | null; as_of: string | null; status: string }[];
  labelCheck: LabelCheckResult | null;
  disclaimer: string;
};

export function engineCompliance(input: KitInput, country: Country, category: Category): ComplianceData {
  const packSlug = category.packs[country.code] ?? null;
  const { packs, warnings } = resolvePacks(country.name, packSlug);
  const regulators = country.code === "IN" ? category.regulatorsIN : country.code === "US" ? category.regulatorsUS : [`${country.name} pack coming soon — confirm regulators locally`];
  const checklist = PACKS.filter((p) => packs.includes(p.slug)).flatMap((p) =>
    p.rules.filter((r) => isLabelRule(r) && r.status !== "superseded").filter((r) => !r.applies_to || r.applies_to.includes(category.slug))
      .map((r) => ({ rule_id: r.id, title: r.title, severity: r.severity, source: r.source ?? null, as_of: r.as_of ?? null, status: r.status })),
  );
  let labelCheck: LabelCheckResult | null = null;
  if (input.path === "brand" && input.label && Object.values(input.label).some((v) => v !== undefined && v !== "")) {
    labelCheck = checkLabel(packs, { ...input.label, product_name: input.label.product_name || input.productName, claims: input.label.claims ?? (input.claims ? input.claims.split(",").map((s) => s.trim()).filter(Boolean) : undefined) }, { category: category.slug });
  }
  return {
    packs: PACKS.filter((p) => packs.includes(p.slug)).map((p) => ({ slug: p.slug, name: p.name, version: p.version, as_of: p.as_of })),
    warnings, regulators, licences: requiredLicences(packs), checklist, labelCheck, disclaimer: DISCLAIMER,
  };
}

export type SupplierData = {
  shortlist: { need: string; name: string; url: string | null; verified: string; note: string }[];
  briefs: { need: string; ask: string }[];
  note: string;
};

export function engineSuppliers(country: Country, category: Category): SupplierData {
  const relevant = SUPPLIERS.filter((s) => (s.country === country.code || country.code === "OTHER") && (s.categories.includes("all") || s.categories.includes(category.slug)));
  const order = { verified: 0, "official-directory": 1, community: 2, unverified: 3 } as const;
  relevant.sort((a, b) => order[a.verified] - order[b.verified]);
  return {
    shortlist: relevant.map((s) => ({ need: s.type, name: s.name, url: s.contact_url ?? null, verified: s.verified, note: s.moq_note ?? "" })),
    briefs: [
      { need: "Contract manufacturer", ask: `${category.makerType}. Ask for: licence number, 3 tiered prices, MOQ, lead time, who supplies packaging, COA per batch, formula ownership.` },
      { need: "Testing lab", ask: `Accredited lab for: ${category.tests.slice(0, 3).join(", ")}.` },
      { need: "Packaging", ask: `${category.rawMaterials.at(-1) ?? "Primary packaging"} — ask for MOQ at 2 tiers, print method, and a food/skin-contact compliance declaration where relevant.` },
    ],
    note: relevant.some((s) => s.verified === "verified")
      ? "Verified partners are listed first."
      : "The BaseUnicorn verified partner network is still being seeded, so this shortlist starts with the official registries you use to find and verify suppliers. Your Sourcing team drafts RFQs only after you approve.",
  };
}

export type ChannelPlan = {
  recommended: { channel: string; role: string; why: string; start: string }[];
  later: { channel: string; why: string }[];
};

export function engineChannels(country: Country, category: Category, model: CostModel): ChannelPlan {
  const byKey = Object.fromEntries(model.channels.map((c) => [c.key, c]));
  const m = (k: string) => (byKey[k] ? `CM2 ${byKey[k].cm2Pct}%` : "");
  const rec: ChannelPlan["recommended"] = [
    { channel: "D2C website (Shopify)", role: "Brand home, first-party data, retention", why: `Highest margin per order (${m("d2c")}) and you own the customer for email/WhatsApp repeat.`, start: "Week 3" },
    { channel: country.marketplaces[0], role: "Demand capture", why: `Shoppers already search here for ${category.name.toLowerCase()}. ${m("marketplace")} after fees and ads.`, start: "Week 4" },
  ];
  const later: ChannelPlan["later"] = [];
  if (category.quickCommerceFit === "strong") rec.push({ channel: country.quickCommerce.slice(0, 2).join(" / "), role: "Impulse + repeat in metros", why: `Strong category fit. ${m("quick")}. Start with 1–2 cities and watch sell-through weekly.`, start: "Month 2" });
  else if (category.quickCommerceFit === "ok") later.push({ channel: country.quickCommerce.slice(0, 2).join(" / "), why: `Possible once you have repeat demand. ${m("quick")} after platform margin.` });
  later.push({ channel: "Retail via distributors", why: `Needs scale and trade-scheme budget. ${m("retail")} at standard margins — revisit after ${country.code === "IN" ? "₹50 lakh" : "$100k"} annual run-rate.` });
  if (country.code === "IN") later.push({ channel: "ONDC", why: "Low commission, but discovery is still thin. Cheap to list once the catalog is ready." });
  return { recommended: rec, later };
}

export type LaunchPlan = { weeks: { week: number; theme: string; tasks: { task: string; team: string; approval: boolean }[] }[] };

export function engineLaunch(input: KitInput, country: Country, category: Category, packSlug: string | null): LaunchPlan {
  if (input.path === "brand") {
    return {
      weeks: [
        { week: 1, theme: "Stop the leaks", tasks: [
          { task: "Fix label blockers from the audit and re-run label-check", team: TEAMS.regulatory, approval: true },
          { task: country.codCommon ? "Turn on NDR workflow and COD→prepaid nudges (in-ndr-rto-recovery, in-cod-to-prepaid)" : "Set up failed-delivery follow-ups", team: TEAMS.fulfilment, approval: false },
          { task: "Rebuild unit economics per channel from real invoices", team: TEAMS.finance, approval: false },
        ] },
        { week: 2, theme: "Fix the funnel", tasks: [
          { task: "Rewrite PDP and marketplace listing with proof points", team: TEAMS.commerce, approval: true },
          { task: "Launch post-purchase and replenishment flows", team: TEAMS.growth, approval: true },
          { task: "Set contribution-margin guardrails on ad spend", team: TEAMS.growth, approval: true },
        ] },
        { week: 3, theme: "Supply discipline", tasks: [
          { task: "Set reorder points and safety stock for top SKUs", team: TEAMS.sourcing, approval: false },
          { task: "Re-benchmark CM pricing with an RFQ to 3 manufacturers", team: TEAMS.sourcing, approval: true },
        ] },
        { week: 4, theme: "Run on autopilot", tasks: [
          { task: "Morning brief live: revenue, CM2, RTO, stock cover, approvals", team: TEAMS.data, approval: false },
          { task: "Weekly creative testing loop (5 new ads/week)", team: TEAMS.brand, approval: true },
          { task: "Review: what to scale, what to kill", team: TEAMS.leadership, approval: true },
        ] },
      ],
    };
  }
  return {
    weeks: [
      { week: 1, theme: "Lock the product", tasks: [
        { task: "Approve name shortlist and run trademark knockout searches", team: TEAMS.regulatory, approval: true },
        { task: "Approve product brief and spec/BOM draft", team: TEAMS.product, approval: true },
        { task: `Send RFQs to 3–6 ${category.makerType.toLowerCase()}s`, team: TEAMS.sourcing, approval: true },
        { task: "Start licences: " + (packSlug ? "FSSAI on FoSCoS, GST, trademark filing" : "entity, tax registration, trademark filing"), team: TEAMS.regulatory, approval: true },
      ] },
      { week: 2, theme: "Samples and identity", tasks: [
        { task: "Compare quotes and pick 2 manufacturers for samples", team: TEAMS.sourcing, approval: true },
        { task: "Identity system and label design brief", team: TEAMS.brand, approval: true },
        { task: "Packaging RFQs (2 vendors)", team: TEAMS.sourcing, approval: true },
      ] },
      { week: 3, theme: "Test and build", tasks: [
        { task: `Sample evaluation + lab tests (${category.tests[0]})`, team: TEAMS.product, approval: false },
        { task: "Label-check the final artwork against the pack", team: TEAMS.regulatory, approval: true },
        { task: "Build the Shopify store, payments and shipping", team: TEAMS.commerce, approval: true },
      ] },
      { week: 4, theme: "Pre-launch", tasks: [
        { task: "Place first PO (deposit)", team: TEAMS.finance, approval: true },
        { task: "Waitlist page, 20 creator seeding kits, launch content calendar", team: TEAMS.growth, approval: true },
        { task: `List on ${country.marketplaces[0]} (draft, publish on stock arrival)`, team: TEAMS.commerce, approval: true },
        { task: "Morning brief + approval inbox live", team: TEAMS.data, approval: false },
      ] },
    ],
  };
}

export type AuditItem = { area: string; status: "good" | "warn" | "bad"; finding: string; fix: string; team: string };
export type AuditData = { score: number; items: AuditItem[] };

export function engineAudit(input: BrandInput, country: Country, category: Category, model: CostModel, compliance: ComplianceData): AuditData {
  const items: AuditItem[] = [];
  const add = (i: AuditItem) => items.push(i);
  const d2c = model.channels.find((c) => c.key === "d2c");

  // Label
  if (compliance.labelCheck) {
    const lc = compliance.labelCheck;
    add({ area: "Label compliance", status: lc.verdict === "PASS" ? "good" : lc.verdict === "BLOCKED" ? "bad" : "warn", finding: `${lc.verdict}: ${lc.summary.fail} failing, ${lc.summary.unknown} to review, ${lc.summary.pass} passing.`, fix: lc.summary.fail ? "Fix the failing rules listed in the compliance section before the next print run." : "Keep a COA-linked claims ledger.", team: TEAMS.regulatory });
  } else {
    add({ area: "Label compliance", status: "warn", finding: "No label data provided, so the label could not be checked.", fix: "Upload a label photo or fill in the label fields to run label-check.", team: TEAMS.regulatory });
  }
  // Pricing & margin
  if (d2c) {
    add({ area: "Pricing & margin", status: d2c.verdict === "healthy" ? "good" : d2c.verdict === "thin" ? "warn" : "bad", finding: `Modelled D2C contribution after ads: ${d2c.cm2Pct}% (${formatMoney(d2c.cm2, country)} per unit) at MRP ${formatMoney(model.mrp, country)}.`, fix: d2c.verdict === "healthy" ? "Protect it with margin guardrails on discounts and ads." : "Raise AOV with bundles/packs, cut COGS via RFQ, or reprice. Do not scale ads below 10% CM2.", team: TEAMS.finance });
  }
  // RTO / COD
  if (country.codCommon) {
    const rto = input.rtoRate;
    const cod = input.codShare;
    if (rto !== undefined) add({ area: "RTO risk", status: rto <= 12 ? "good" : rto <= 20 ? "warn" : "bad", finding: `RTO at ${rto}%${cod !== undefined ? ` with ${cod}% COD` : ""}.`, fix: rto <= 12 ? "Keep working the NDR queue daily." : "Run the NDR queue twice a day, require partial prepaid on pincodes above 30% RTO, nudge COD→prepaid with a small incentive.", team: TEAMS.fulfilment });
    else add({ area: "RTO risk", status: "warn", finding: "RTO rate unknown.", fix: "Pull 60 days of shipments from your aggregator; RTO by pincode is the first report to build.", team: TEAMS.fulfilment });
    if (cod !== undefined && cod > 60) add({ area: "Payment mix", status: "bad", finding: `${cod}% of orders are COD.`, fix: "Offer prepaid discount (2–5%) and partial-COD on risky pincodes.", team: TEAMS.growth });
  }
  // Ads
  if (input.adSpendShare !== undefined) {
    const a = input.adSpendShare;
    add({ area: "Ad efficiency", status: a <= 25 ? "good" : a <= 35 ? "warn" : "bad", finding: `Ads are ${a}% of revenue.`, fix: a <= 25 ? "Keep creative testing weekly to avoid fatigue." : "Cut spend to campaigns above break-even ROAS, test 5 new creatives a week, shift budget to retention.", team: TEAMS.growth });
  }
  // Retention
  if (input.repeatRate !== undefined) {
    const r = input.repeatRate;
    add({ area: "Retention", status: r >= 25 ? "good" : r >= 15 ? "warn" : "bad", finding: `${r}% of customers reorder within 90 days.`, fix: r >= 25 ? "Add loyalty/referral to compound it." : "Launch replenishment reminders timed to pack size, a subscription option, and WhatsApp post-purchase flows.", team: TEAMS.growth });
  } else add({ area: "Retention", status: "warn", finding: "Repeat rate unknown.", fix: "Build a 90-day cohort report — retention decides whether paid acquisition can ever pay back.", team: TEAMS.data });
  // Listing quality
  const desc = input.description ?? "";
  add({ area: "Listing quality", status: desc.length > 400 ? "good" : desc.length > 120 ? "warn" : "bad", finding: desc.length ? `Description is ${desc.length} characters.` : "No product description provided.", fix: "Lead with the outcome, show what's inside with numbers, add 3 proof points and a usage guide. 6+ images including an infographic and a lab-report image.", team: TEAMS.commerce });
  // Channel concentration
  const ch = input.channels ?? [];
  add({ area: "Channel mix", status: ch.length >= 2 ? "good" : "warn", finding: ch.length ? `Selling on ${ch.join(", ")}.` : "Channels not provided.", fix: ch.length >= 2 ? "Track CM2 per channel monthly." : `Add ${country.marketplaces[0]} for demand capture before spending more on D2C ads.`, team: TEAMS.commerce });
  // Claims
  const claims = (input.claims || "").toLowerCase();
  if (/cure|treat|prevent|clinically|guarantee|100%/.test(claims)) add({ area: "Claims", status: "bad", finding: "Claims include medicinal or absolute language.", fix: "Remove or substantiate. Medicinal claims are not allowed on foods, supplements or cosmetics.", team: TEAMS.regulatory });
  void category;

  const penalty = items.reduce((n, i) => n + (i.status === "bad" ? 14 : i.status === "warn" ? 6 : 0), 0);
  return { score: Math.max(5, 100 - penalty), items };
}
