/**
 * Store audit rules. Pure functions over a Snapshot: same snapshot → same findings. Thresholds are written as
 * constants so an operator can read and argue with them. Every finding ends with the same call to action.
 * Claim wording is checked by pack rules with `check: claims-scan` (cited phrase patterns, no model call).
 */
import { categoryBySlug, countryByCode } from "../catalog";
import { claimFix, evaluateRule, isClaimsScan, isLabelRule, matchClaims, PACKS } from "../compliance";
import { buildCostModel } from "../kit/costing";
import { toMinor } from "../money";
import type { LabelJson, ListingJson } from "../schemas";
import { AUDIT_CTA, type AuditFinding, type AuditOutput, type Snapshot, type SnapshotProduct } from "./schemas";

export const T = {
  shortTitle: 20,
  longTitle: 150,
  thinDescription: 300,
  minImages: 3,
  share: 0.3, // "a problem" once it affects 30% of products
  soldOutShare: 0.25,
  deepDiscount: 0.4,
  discountedShare: 0.5,
  smallCatalog: 4,
  amazon: { minTitle: 80, minBullets: 5, minImages: 6, minRating: 4.0, minReviews: 50 },
  maxComplianceSample: 10,
};

type Draft = Omit<AuditFinding, "cta">;
const f = (d: Draft): AuditFinding => ({ ...d, cta: AUDIT_CTA });
const pct = (n: number) => `${Math.round(n * 100)}%`;
const share = (ps: SnapshotProduct[], pred: (p: SnapshotProduct) => boolean) => (ps.length ? ps.filter(pred).length / ps.length : 0);
export const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  if (!s.length) return 0;
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// ── Listing quality
function listingRules(s: Snapshot): Draft[] {
  const out: Draft[] = [];
  const ps = s.products;
  if (s.platform === "amazon") {
    const p = ps[0];
    const a = T.amazon;
    if (p.title.length < a.minTitle) out.push({ id: "amz-title", area: "listing", severity: "medium", title: "Title is too short to rank", evidence: `${p.title.length} characters; strong listings in most categories use 80-200.`, fix: "Lead with brand + product + key benefit + size/count, e.g. \"Brand Protein Coffee, 30 Servings, 1 kg\"." });
    if ((p.bullets ?? 0) < a.minBullets) out.push({ id: "amz-bullets", area: "listing", severity: "medium", title: "Fewer than 5 bullet points", evidence: `${p.bullets ?? 0} bullets pasted.`, fix: "Use all 5 bullets: benefit, ingredients/material, how to use, who it's for, trust (tests, certifications)." });
    if (p.images < a.minImages) out.push({ id: "amz-images", area: "listing", severity: "high", title: "Not enough images", evidence: `${p.images} images; buyers expect 6-9 (pack front, back label, in-use, size, benefits, comparison).`, fix: "Add a back-of-pack image (shoppers check the label), an infographic and a lifestyle shot." });
    if (p.rating !== undefined && p.rating < a.minRating) out.push({ id: "amz-rating", area: "listing", severity: "high", title: `Rating below ${a.minRating}`, evidence: `${p.rating}★. Below 4.0 conversion drops sharply and ads get expensive.`, fix: "Read the last 30 one- and two-star reviews, fix the top complaint (taste, packaging, size), then reply to each." });
    if (p.reviewCount !== undefined && p.reviewCount < a.minReviews) out.push({ id: "amz-reviews", area: "growth", severity: "medium", title: "Too few reviews for shoppers to trust", evidence: `${p.reviewCount} reviews.`, fix: "Enrol in Vine (where available) and add a review request to every delivered order." });
    return out;
  }
  if (!ps.length) return out;
  const short = share(ps, (p) => p.title.length < T.shortTitle || p.title.length > T.longTitle);
  if (short >= T.share) out.push({ id: "titles", area: "listing", severity: "medium", title: "Product titles don't say enough", evidence: `${pct(short)} of products have titles under ${T.shortTitle} or over ${T.longTitle} characters.`, fix: "Name + what it is + size/variant, e.g. \"Cold Brew Coffee Concentrate, 500 ml\". Search engines and ads read the title first." });
  const thin = share(ps, (p) => p.text.length < T.thinDescription);
  if (thin >= T.share) out.push({ id: "descriptions", area: "listing", severity: "high", title: "Thin product descriptions", evidence: `${pct(thin)} of products have under ${T.thinDescription} characters of description.`, fix: "Cover who it's for, the main benefit, what's inside, how to use, size, and one proof point. 150-300 words each." });
  const fewImg = share(ps, (p) => p.images < T.minImages);
  if (fewImg >= T.share) out.push({ id: "images", area: "listing", severity: "high", title: "Not enough product images", evidence: `${pct(fewImg)} of products have fewer than ${T.minImages} images.`, fix: "Aim for 5+: pack front, back label, in use, scale/size, and one benefits graphic." });
  const vars = ps.reduce((a, p) => a + p.variants, 0);
  const noSku = ps.reduce((a, p) => a + p.variantsWithoutSku, 0);
  if (vars && noSku / vars >= 0.2) out.push({ id: "skus", area: "listing", severity: "medium", title: "Variants without SKUs", evidence: `${noSku} of ${vars} variants have no SKU.`, fix: "Give every variant a SKU. Without it, inventory, marketplaces and warehouses can't stay in sync." });
  const soldOut = share(ps, (p) => !p.available);
  if (soldOut >= T.soldOutShare) out.push({ id: "sold-out", area: "growth", severity: "high", title: "Many products are sold out", evidence: `${pct(soldOut)} of listed products show as unavailable.`, fix: "Reorder best sellers before they run out (track days of cover), or hide sold-out items and offer back-in-stock alerts." });
  const untyped = share(ps, (p) => !p.productType && !p.tags.length);
  if (untyped >= 0.5) out.push({ id: "taxonomy", area: "listing", severity: "low", title: "Products have no type or tags", evidence: `${pct(untyped)} of products have neither.`, fix: "Set a product type and 3-5 tags so collections, filters and Google Shopping feeds work." });
  if (s.home && !s.home.metaDescription) out.push({ id: "meta-description", area: "growth", severity: "low", title: "Home page has no meta description", evidence: "Google writes its own snippet for you.", fix: "Write a 140-160 character description: what you sell, for whom, and why you." });
  return out;
}

// ── Price and margin
function pricingRules(s: Snapshot, country: string, category: string): { drafts: Draft[]; margin: AuditOutput["margin"] } {
  const drafts: Draft[] = [];
  const priced = s.products.filter((p) => p.price > 0);
  if (!priced.length) return { drafts, margin: null };
  const c = countryByCode(country);
  const cat = categoryBySlug(category);
  const price = median(priced.map((p) => p.price));
  const compare = median(priced.map((p) => p.compareAt ?? 0).filter(Boolean));
  // The cost model sells D2C at 90% and marketplace at 85% of MRP; back out an MRP that reproduces the real price.
  const isAmazon = s.platform === "amazon";
  const mrp = compare || price / (isAmazon ? 0.85 : 0.9);
  const model = buildCostModel({ country: c, category: cat, mrp });
  const row = model.channels.find((r) => r.key === (isAmazon ? "marketplace" : "d2c"))!;
  const margin = {
    currency: c.currency,
    medianPriceMinor: toMinor(price, c.currency),
    channel: row.channel,
    cm2Pct: row.cm2Pct,
    verdict: row.verdict,
    assumptions: `Estimate, not your books: ${cat.name.toLowerCase()} cost shares (product ~${Math.round(cat.cogsShare * 100)}% and packaging ~${Math.round(cat.packShare * 100)}% of MRP), ${row.notes}`,
  };
  if (row.verdict !== "healthy")
    drafts.push({
      id: "margin",
      area: "pricing",
      severity: row.verdict === "loss" ? "high" : "medium",
      title: row.verdict === "loss" ? "Orders likely lose money after ads and shipping" : "Thin margin after ads and shipping",
      evidence: `At a median price of ${c.symbol}${Math.round(price)}, estimated contribution after marketing is ${row.cm2Pct}% on ${row.channel}.`,
      fix: "Raise the average order (bundles, packs of 2-3, free-shipping threshold above your median price) before raising ad spend. Check landed cost against real supplier quotes.",
    });
  const shipShare = row.netRevenue ? row.fulfilment / row.netRevenue : 0;
  if (!isAmazon && shipShare > 0.15 && !s.home?.freeShippingThreshold)
    drafts.push({ id: "aov", area: "pricing", severity: "medium", title: "Shipping eats too much of each order", evidence: `Shipping and returns are ~${pct(shipShare)} of net revenue at your median price, and we found no free-shipping threshold.`, fix: `Set free shipping above roughly ${c.symbol}${Math.round(price * 1.6)} and add a bundle near that price.` });
  const discounted = priced.filter((p) => p.compareAt && (p.compareAt - p.price) / p.compareAt >= T.deepDiscount);
  if (!isAmazon && discounted.length / priced.length >= T.discountedShare)
    drafts.push({ id: "discounting", area: "pricing", severity: "medium", title: "Permanent deep discounts", evidence: `${discounted.length} of ${priced.length} products show ${pct(T.deepDiscount)}+ off.`, fix: "A discount that never ends trains buyers to wait and hides your real price. Keep one honest price and run dated offers." });
  return { drafts, margin };
}

// ── Label rules from the pack, on listing text only
const SEV: Record<string, number> = { blocker: 0, major: 1, minor: 2 };
const LISTING_FIELDS = new Set(["net_quantity", "unit", "mrp", "country_of_origin", "fssai_license_number", "ingredients", "manufacturer", "marketer"]);

export function labelFromText(p: SnapshotProduct): { label: LabelJson; listing: ListingJson } {
  const t = `${p.title}. ${p.text}`;
  const qty = t.match(/(\d+(?:\.\d+)?)\s?(kg|g|gm|gms|grams?|ml|l|ltr|litres?|liters?|capsules?|caps|tablets?|tabs|softgels?|gummies|sachets?|pieces?|pcs|servings?)\b/i);
  const origin = t.match(/country of origin\s*[:-]?\s*([a-z][a-z ]{2,30})/i)?.[1] ?? t.match(/\bmade in (india|usa|the usa|china|germany|uk|italy|france|japan|korea|thailand|vietnam)\b/i)?.[1];
  const fssai = /fssai/i.test(t) ? t.match(/\b(\d{14})\b/)?.[1] : undefined;
  const ingredients = t.match(/ingredients?\s*[:-]\s*([^.]{5,400})/i)?.[1];
  const maker = t.match(/(?:manufactured|marketed|packed)\s+(?:and\s+\w+\s+)?by\s*[:-]?\s*([^.]{5,200})/i)?.[1];
  const claims = (t.match(/[^.!?]*\b(cure[sd]?|treat(s|ment)?|prevent(s|ion)?|heal(s)?|immunity|diabet\w*|cancer|clinically proven|guaranteed|100%|boosts?|reduces?)\b[^.!?]*/gi) ?? []).map((x) => x.trim()).slice(0, 10);
  const label: LabelJson = {
    product_name: p.title,
    net_quantity: qty ? qty[1] : undefined,
    unit: qty ? qty[2] : undefined,
    mrp: p.compareAt ?? (p.price || undefined),
    country_of_origin: origin,
    fssai_license_number: fssai,
    ingredients: ingredients ? ingredients.split(/,\s*/).filter(Boolean) : undefined,
    manufacturer: maker ? { name: maker, address: maker } : undefined,
    claims,
  };
  return { label, listing: { country_of_origin: origin, mrp: label.mrp, net_quantity: qty ? `${qty[1]} ${qty[2]}` : undefined } };
}

/** global-packaged-goods plus the country × category pack, or null when no pack covers this country and category. */
function auditPacks(country: string, category: string): string[] | null {
  const packSlug = categoryBySlug(category).packs[country as keyof ReturnType<typeof categoryBySlug>["packs"]];
  return packSlug && PACKS.some((p) => p.slug === packSlug) ? ["global-packaged-goods", packSlug] : null;
}

// ── Claims wording (pack rules with `check: claims-scan`), on everything the listing says
const CLAIM_SEVERITY = { blocker: "high", major: "high", minor: "medium" } as const;

function claimsRules(s: Snapshot, country: string, category: string): { drafts: Draft[]; failing: number } {
  const packs = auditPacks(country, category);
  if (!packs || !s.products.length) return { drafts: [], failing: 0 };
  const rules = PACKS.filter((p) => packs.includes(p.slug)).flatMap((p) => p.rules.filter((r) => r.status !== "superseded" && isClaimsScan(r)));
  const where = s.platform === "amazon" ? "the listing you pasted" : `${s.products.length} product page${s.products.length === 1 ? "" : "s"}`;
  const drafts: Draft[] = [];
  for (const rule of rules) {
    const phrases: string[] = [];
    let products = 0;
    for (const p of s.products) {
      const hits = matchClaims(rule, `${p.title}. ${p.text}`);
      if (!hits.length) continue;
      products++;
      for (const h of hits) if (!phrases.some((x) => x.toLowerCase() === h.toLowerCase())) phrases.push(h);
    }
    if (!products) continue;
    const verified = rule.status === "verified" || rule.status === "baseline";
    const shown = phrases.slice(0, 3);
    const count = s.platform === "amazon" ? where : `${products} of ${where}`;
    drafts.push({
      id: `claim-${rule.id}`,
      area: "compliance",
      // An unverified rule is never presented as fact: it is capped at medium and says so.
      severity: verified ? CLAIM_SEVERITY[rule.severity] : "medium",
      title: `${verified ? "" : "Unverified rule: "}${rule.title} (${rule.id})`,
      evidence: `Found ${shown.map((x) => `"${x}"`).join(", ")}${phrases.length > shown.length ? ` and ${phrases.length - shown.length} more` : ""} in ${count}. ${rule.citation ?? ""}${rule.citation ? "." : ""}${verified ? "" : " This rule is unverified in our pack: confirm it with a regulatory consultant before acting on it."}`.replace(/\s+/g, " ").trim(),
      fix: `${claimFix(rule, shown[0])}${rule.source ? ` Source: ${rule.source}${rule.as_of ? ` (checked ${rule.as_of})` : ""}` : ""}`,
    });
  }
  return { drafts, failing: drafts.length };
}

function complianceRules(s: Snapshot, country: string, category: string): { drafts: Draft[]; compliance: AuditOutput["compliance"] } {
  const packs = auditPacks(country, category);
  if (!packs || !s.products.length) return { drafts: [], compliance: null };
  const rules = PACKS.filter((p) => packs.includes(p.slug)).flatMap((p) =>
    p.rules
      // Claim wording is scanned by claimsRules over the full text; here only the declarations a listing must show.
      .filter((r) => r.status !== "superseded" && isLabelRule(r) && !isClaimsScan(r))
      .filter((r) => {
        const c = r.check ?? "";
        const refs = [...c.matchAll(/(label|listing)\.(\w+)/g)].map((m) => m[2]);
        return refs.length > 0 && refs.every((f) => LISTING_FIELDS.has(f));
      })
      .map((r) => ({ rule: r, pack: p.slug })),
  );
  const sample = s.products.slice(0, T.maxComplianceSample);
  const tally = new Map<string, { title: string; severity: string; verified: boolean; source: string | null; count: number; evidence: string; fix: string }>();
  for (const p of sample) {
    const { label, listing } = labelFromText(p);
    for (const { rule, pack: slug } of rules) {
      const r = evaluateRule(rule, slug, { label, listing, category });
      if (r.status !== "fail") continue;
      const t = tally.get(rule.id) ?? { title: rule.title, severity: rule.severity, verified: r.verified || rule.status === "baseline", source: r.source, count: 0, evidence: r.evidence, fix: r.fix };
      t.count++;
      tally.set(rule.id, t);
    }
  }
  const drafts: Draft[] = [...tally.entries()]
    // Blockers first, then verified/baseline rules, then how many pages fail.
    .sort((a, b) => SEV[a[1].severity] - SEV[b[1].severity] || Number(b[1].verified) - Number(a[1].verified) || b[1].count - a[1].count)
    .slice(0, 5)
    .map(([id, t]) => ({
      id: `label-${id}`,
      area: "compliance",
      // Read from description text only (themes often show maker details in tabs we can't see), so at most medium.
      severity: t.severity === "minor" ? "low" : "medium",
      title: `${t.title} (${id})`,
      evidence: `${t.count} of ${sample.length} product descriptions: ${t.evidence.replace(/^Missing or invalid:/, "Not found in the description text:")}${t.verified ? "" : " This rule is unverified in our pack: confirm it with a regulatory consultant."}`,
      fix: `${t.fix}${t.source ? ` Source: ${t.source}` : ""}`,
    }));
  return {
    drafts,
    compliance: {
      packs,
      checked: sample.length,
      failing: tally.size,
      note: "Checked from the product page text only: the declarations an online listing must show, and claim wording the regulator restricts (a clean claims scan does not prove your copy is compliant). Your printed label needs its own check (batch, dates, nutrition): use the label checker in your brand kit.",
    },
  };
}

// ── Returns and RTO
function returnsRules(s: Snapshot, country: string, category: string): Draft[] {
  const h = s.home;
  if (!h) return [];
  const out: Draft[] = [];
  const sizeText = h.sizeChart || s.products.some((p) => /size (chart|guide)/i.test(p.text));
  if (!h.returnsPolicy && (h.linksReadable || h.shopify)) out.push({ id: "returns-policy", area: "returns", severity: "high", title: "No returns policy found", evidence: h.shopify ? "No refund policy at Shopify's standard /policies/refund-policy page, and no returns link on the home page." : "We found no returns or refund policy link on the page.", fix: "Publish a short, clear returns policy and link it in the footer and on product pages. Unclear policies raise disputes and chargebacks." });
  if (!h.shippingPolicy && (h.linksReadable || h.shopify)) out.push({ id: "shipping-policy", area: "returns", severity: "medium", title: "No shipping policy linked", evidence: "No shipping or delivery policy link found.", fix: "State delivery times by region and shipping charges. \"Where is my order?\" is the top support ticket for young brands." });
  if (country === "IN" && h.cod && !h.prepaidNudge) out.push({ id: "cod-rto", area: "returns", severity: "medium", title: "Cash on delivery with no prepaid nudge", evidence: "COD is offered but we found no prepaid discount or offer. COD orders in India are commonly returned-to-origin at 20-30%.", fix: "Offer 5-10% off or free shipping on prepaid, confirm COD orders by WhatsApp/IVR before dispatch, and block repeat-RTO pincodes." });
  if (["fashion", "footwear-accessories", "sports-fitness"].includes(category) && !sizeText && h.linksReadable) out.push({ id: "size-chart", area: "returns", severity: "high", title: "No size guide found", evidence: "Wrong size is the most common reason for apparel and footwear returns.", fix: "Add a size chart with body measurements (cm and inches) and a \"fits like\" note on every product." });
  if (!h.tracking && h.linksReadable) out.push({ id: "tracking", area: "returns", severity: "low", title: "No order-tracking page", evidence: "No \"track your order\" link found.", fix: "Add a tracking page and send tracking links by WhatsApp/SMS/email at dispatch." });
  return out;
}

// ── Growth gaps
function growthRules(s: Snapshot, country: string): Draft[] {
  const h = s.home;
  const out: Draft[] = [];
  if (h) {
    const pixelsKnown = h.appPixels === 0;
    if (!h.pixels.meta && pixelsKnown) out.push({ id: "meta-pixel", area: "growth", severity: "high", title: "No Meta pixel", evidence: "We found no Facebook/Instagram pixel on the page.", fix: "Install the Meta pixel and the Conversions API (Shopify's Facebook channel does both) before running any Instagram ads." });
    if (!h.pixels.google && pixelsKnown) out.push({ id: "google-tag", area: "growth", severity: "medium", title: "No Google Analytics or Tag Manager", evidence: "No Google tag found.", fix: "Install GA4 (via Shopify's Google channel) so you can see which channels actually sell." });
    if (!h.reviewsApp) out.push({ id: "reviews", area: "growth", severity: "high", title: "No product reviews", evidence: "No reviews app found on the page.", fix: "Add a reviews app (Judge.me has a free plan) and request a review 7-10 days after delivery." });
    if (!h.emailCapture && h.linksReadable) out.push({ id: "email-capture", area: "growth", severity: "medium", title: "No email or SMS capture", evidence: "No signup form found.", fix: "Add a signup with a first-order offer and a 3-email welcome flow. Owned lists are the cheapest repeat sales." });
    if (country === "IN" && !h.whatsapp && h.linksReadable) out.push({ id: "whatsapp", area: "growth", severity: "low", title: "No WhatsApp contact", evidence: "Indian shoppers expect to ask questions on WhatsApp.", fix: "Add a WhatsApp chat button and use it for COD confirmation and order updates." });
  }
  if (s.platform !== "amazon" && s.products.length && s.products.length < T.smallCatalog && !s.products.some((p) => /\b(combo|bundle|pack of|kit|set of)\b/i.test(p.title)))
    out.push({ id: "bundles", area: "growth", severity: "medium", title: "No bundles or multipacks", evidence: `${s.products.length} products and none sold as a bundle.`, fix: "Add a 2-pack or starter kit priced near your free-shipping threshold. It lifts order value without more ad spend." });
  return out;
}

const WEIGHT = { high: 12, medium: 6, low: 2 } as const;
const ORDER = { high: 0, medium: 1, low: 2 } as const;

export function runRules(s: Snapshot, ctx: { country: string; category: string }) {
  const pricing = pricingRules(s, ctx.country, ctx.category);
  const claims = claimsRules(s, ctx.country, ctx.category);
  const compliance = complianceRules(s, ctx.country, ctx.category);
  if (compliance.compliance) compliance.compliance.failing += claims.failing;
  // Claims first: within a severity the order is stable, so a risky claim leads the summary.
  const findings = [...claims.drafts, ...listingRules(s), ...pricing.drafts, ...compliance.drafts, ...returnsRules(s, ctx.country, ctx.category), ...growthRules(s, ctx.country)]
    .map(f)
    .sort((a, b) => ORDER[a.severity] - ORDER[b.severity]);
  // Smooth decay: one high issue ≈ 92, five ≈ 67, a store with everything missing lands around 25-35.
  const score = Math.max(5, Math.round(100 * Math.exp(-findings.reduce((a, x) => a + WEIGHT[x.severity], 0) / 150)));
  return { findings, score, margin: pricing.margin, compliance: compliance.compliance };
}
