/**
 * Trademark knockout (ARCHITECTURE §5). Two parts, both free and deterministic:
 * 1. Links to the official registries the founder must search themselves (we never query them automatically).
 * 2. A similarity score against a short local list of known brands in the category.
 * Always labelled "Knockout search, not legal clearance".
 */
import { categoryBySlug, countryByCode } from "../catalog";
import { KNOWN_BRANDS } from "./known-brands";
import type { TrademarkInput, TrademarkOutput } from "./schemas";

/** Nice classes per category (same as the kit). Confirm with a trademark attorney before filing. */
export const TM_CLASSES: Record<string, string> = {
  "food-beverage": "29, 30, 32", supplements: "5 (and 29/30 for food formats)", beauty: "3", "home-care": "3, 5", fashion: "25",
  "footwear-accessories": "18, 25", jewellery: "14", "baby-kids": "3, 5, 28", "pet-care": "31, 5", "home-kitchen": "8, 21",
  electronics: "9", "sports-fitness": "28, 25", "wellness-ayurveda": "5, 3, 30", "alcohol-regulated": "33 (32 for beer)", "gifting-stationery": "16",
};

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z]/g, "");

/** Sound-alike skeleton: c/k/q → k, ph → f, z → s, w → v, y → i, drop doubled letters and inner vowels. */
export function skeleton(s: string): string {
  const n = norm(s).replace(/ph/g, "f").replace(/ck/g, "k").replace(/[cq]/g, "k").replace(/z/g, "s").replace(/w/g, "v").replace(/y/g, "i").replace(/(.)\1+/g, "$1");
  return n.charAt(0) + n.slice(1).replace(/[aeiou]/g, "");
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

const ratio = (a: string, b: string) => (a.length || b.length ? 1 - levenshtein(a, b) / Math.max(a.length, b.length) : 0);

/** 0-100 similarity between a candidate and one existing brand, with the strongest reason. */
export function similarity(name: string, brand: string): { score: number; why: string } {
  const a = norm(name);
  const b = norm(brand);
  if (!a || !b) return { score: 0, why: "" };
  if (a === b) return { score: 100, why: "Same name" };
  const spelling = Math.round(ratio(a, b) * 100);
  const sa = skeleton(name);
  const sb = skeleton(brand);
  const sound = sa.length >= 3 && sb.length >= 3 ? Math.round(ratio(sa, sb) * 92) : 0;
  const contains = b.length >= 4 && a.includes(b) ? 88 : a.length >= 4 && b.includes(a) ? 80 : 0;
  const best = Math.max(spelling, sound, contains);
  const why = best === contains ? `Contains "${brand}"` : best === sound ? "Sounds similar" : "Spelled similarly";
  return { score: best, why };
}

export function closestBrand(name: string, category: string) {
  let top: { brand: string; score: number; why: string } | null = null;
  for (const brand of KNOWN_BRANDS[category] ?? []) {
    const s = similarity(name, brand);
    if (!top || s.score > top.score) top = { brand, ...s };
  }
  return top;
}

function registries(name: string, countryCode: string, classes: string): TrademarkOutput["registries"] {
  const how = (extra = "") => `Search the word mark "${name}" and close spellings in class ${classes}.${extra}`;
  const all = {
    IN: { registry: "IP India public search", url: "https://tmrsearch.ipindia.gov.in/tmrpublicsearch/", how: how(" Use \"Wordmark\" search with \"Contains\" and \"Phonetic\" both.") },
    US: { registry: "USPTO trademark search", url: "https://tmsearch.uspto.gov/", how: how(" Check live and dead marks; dead marks can still be revived.") },
    EU: { registry: "EUIPO eSearch plus", url: "https://euipo.europa.eu/eSearch/", how: how(" For national EU marks too, repeat it in TMview.") },
    WIPO: { registry: "WIPO Global Brand Database", url: "https://branddb.wipo.int/", how: how(" Covers international (Madrid) filings and many national offices.") },
  };
  const country = countryByCode(countryCode);
  const home = countryCode === "IN" ? all.IN : countryCode === "US" ? all.US : countryCode === "DE" ? all.EU : { registry: country.trademarkSearch.name, url: country.trademarkSearch.url, how: how() };
  const rest = [all.IN, all.US, all.EU, all.WIPO].filter((r) => r.url !== home.url);
  return [home, ...rest];
}

export function runTrademark(input: TrademarkInput): TrademarkOutput {
  const category = categoryBySlug(input.category);
  const classes = TM_CLASSES[category.slug] ?? "—";
  const matches = (KNOWN_BRANDS[category.slug] ?? [])
    .map((brand) => ({ brand, ...similarity(input.name, brand) }))
    .filter((m) => m.score >= 55)
    .sort((x, y) => y.score - x.score)
    .slice(0, 5);
  const topScore = matches[0]?.score ?? 0;
  const generic = [...category.name.toLowerCase().split(/[^a-z]+/), ...category.formats.join(" ").toLowerCase().split(/[^a-z]+/)].filter((w) => w.length > 3);
  const descriptive = [...new Set(norm(input.name).length ? generic.filter((w) => norm(input.name).includes(w)) : [])].map((w) => `"${w}" describes the product. Descriptive words are hard to register and easy for others to use.`);
  const risk: TrademarkOutput["risk"] = topScore >= 80 ? "high" : topScore >= 65 || descriptive.length ? "medium" : "low";
  const nextSteps = [
    `Search each registry below for "${input.name}" in class ${classes}. Also try one-letter changes and sound-alikes.`,
    "Search the marketplaces you'll sell on (Amazon, Flipkart, Nykaa) for the name in your category.",
    risk === "low" ? "If nothing close turns up, ask a trademark attorney for a full clearance search before you print packaging." : "Something close already exists. Pick another name, or get a trademark attorney's opinion before spending on packaging.",
  ];
  return { name: input.name, label: "Knockout search, not legal clearance", risk, topScore, matches, classes, registries: registries(input.name, input.country, classes), descriptive, nextSteps };
}
