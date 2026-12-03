/** Supplier directory (public seed in packages/core/data/suppliers.csv, compiled to generated/suppliers.json) and GSTIN checks. */
import seed from "../../generated/suppliers.json";
import { Supplier, type SupplierNeed } from "../schemas";
import { z } from "zod";

export const loadSuppliers = (): Supplier[] => z.array(Supplier).parse(seed);

const GST_CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
/** GSTIN structure + check-digit validation (15 chars: state code, PAN, entity no., 'Z', checksum). */
export function validateGstin(raw: string) {
  const g = raw.trim().toUpperCase();
  if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(g)) return { valid: false, reason: "Format must be 2-digit state code + 10-char PAN + entity number + Z + check digit" };
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const p = GST_CHARS.indexOf(g[i]) * (i % 2 === 0 ? 1 : 2);
    sum += Math.floor(p / 36) + (p % 36);
  }
  const check = GST_CHARS[(36 - (sum % 36)) % 36];
  if (check !== g[14]) return { valid: false, reason: `Check digit should be ${check}` };
  const state = Number(g.slice(0, 2));
  if (state < 1 || state > 38) return { valid: false, reason: "Unknown state code" };
  return { valid: true, state_code: g.slice(0, 2), pan: g.slice(2, 12) };
}

/** Manual discovery links only — marketplaces are never scraped (CLAUDE.md rule 11). */
export const discoveryLinks = (q: string, country: string) =>
  country === "IN"
    ? [
        { name: "IndiaMART search (manual — verify every result)", url: `https://dir.indiamart.com/search.mp?ss=${encodeURIComponent(q)}` },
        { name: "TradeIndia search (manual)", url: `https://www.tradeindia.com/search.html?keyword=${encodeURIComponent(q)}` },
        { name: "Web search", url: `https://www.google.com/search?q=${encodeURIComponent(q + " manufacturer India FSSAI")}` },
      ]
    : [
        { name: "ThomasNet search (manual)", url: `https://www.thomasnet.com/search.html?what=${encodeURIComponent(q)}` },
        { name: "Web search", url: `https://www.google.com/search?q=${encodeURIComponent(q + " contract manufacturer")}` },
      ];

export function searchSuppliers(a: { need: SupplierNeed; category: string; location?: string; country: string; capabilities?: string[] }) {
  const order = { verified: 0, "official-directory": 1, community: 2, unverified: 3 } as const;
  const score = (s: Supplier) =>
    (s.type === a.need ? 10 : s.type === "directory" ? 3 : 0) +
    (s.categories.includes(a.category) ? 5 : s.categories.includes("all") ? 2 : 0) +
    (a.location && [s.city, s.state].some((x) => x?.toLowerCase().includes(a.location!.toLowerCase())) ? 3 : 0) +
    (a.capabilities?.some((c) => s.moq_note?.toLowerCase().includes(c.toLowerCase())) ? 1 : 0) -
    order[s.verified];
  const country = a.country.toUpperCase();
  const results = loadSuppliers()
    .filter((s) => s.country === country && (s.type === a.need || s.type === "directory" || a.need === "directory") && (s.categories.includes(a.category) || s.categories.includes("all")))
    .sort((x, y) => score(y) - score(x))
    .map((s) => ({ ...s, badge: s.verified === "verified" ? "✅ verified" : s.verified === "official-directory" ? "🏛 official registry" : s.verified === "community" ? "👥 community (unverified)" : "⚠️ unverified" }));
  const query = `${a.need === "cm" ? "contract manufacturer" : a.need === "raw_material" ? "raw material supplier" : a.need} ${a.category}${a.location ? ` ${a.location}` : ""}`;
  return {
    query, results,
    verified_count: results.filter((r) => r.verified === "verified").length,
    discovery_links: discoveryLinks(query, country),
    next_step: "Verify licence (verify_licence) and GSTIN (verify_gstin) before requesting samples. Draft RFQs with draft_rfq; sending needs founder approval.",
  };
}
