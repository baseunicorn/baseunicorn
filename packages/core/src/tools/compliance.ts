/** Compliance tools (ported from the old compliance-engine MCP server). Deterministic; never `pass` from judgement. */
import { z } from "zod";
import { checkClaims, checkLabel, DISCLAIMER, listPacks, requiredLicences, resolvePacks } from "../compliance";
import { LabelJson, ListingJson } from "../schemas";
import { defineTool } from "./define";

const PACK_FOR: Record<string, Record<string, string>> = {
  IN: { food: "in-food-supplements", "food-beverage": "in-food-supplements", supplements: "in-food-supplements", "wellness-ayurveda": "in-food-supplements" },
};

export const listPacksTool = defineTool({
  name: "list_packs",
  description: "List available country × category packs with version, as-of date and rule count.",
  input: z.object({ country: z.string().optional().describe("ISO-2 country code, e.g. IN"), category: z.string().optional() }),
  risk: "read",
  brandless: true,
  summarize: () => "List compliance packs",
  run: async ({ country, category }) => ({ packs: listPacks({ country, category }) }),
});

export const checkLabelTool = defineTool({
  name: "check_label",
  description: "Check structured label fields against packs. Returns cited findings (rule, status pass/fail/unknown, evidence, fix, source, as_of, verified) and a verdict PASS / FIX REQUIRED / BLOCKED. Unverified rules never block.",
  input: z.object({
    packs: z.array(z.string()).optional().describe("Pack slugs. Defaults to global-packaged-goods plus the pack for country/category."),
    country: z.string().optional(),
    category: z.string().optional(),
    label_json: LabelJson,
    listing: ListingJson.optional(),
  }),
  risk: "read",
  brandless: true,
  summarize: (i) => `Check label${i.label_json.product_name ? ` for ${i.label_json.product_name}` : ""}`,
  async run({ packs, country, category, label_json, listing }) {
    const resolved = packs?.length ? { packs, warnings: [] as string[] } : resolvePacks(country ?? "this country", PACK_FOR[(country ?? "").toUpperCase()]?.[category ?? ""]);
    const r = checkLabel(resolved.packs, label_json, { listing, category });
    return { ...r, warnings: [...resolved.warnings, ...r.warnings] };
  },
});

export const checkClaimsTool = defineTool({
  name: "check_claims",
  description: "Screen marketing claims for disease/medicinal and absolute language. Every claim still needs evidence in the claims ledger.",
  input: z.object({ claims: z.array(z.string()).min(1), packs: z.array(z.string()).optional() }),
  risk: "read",
  brandless: true,
  summarize: (i) => `Screen ${i.claims.length} claim(s)`,
  run: async ({ claims }) => ({ findings: checkClaims(claims), disclaimer: DISCLAIMER }),
});

export const requiredLicencesTool = defineTool({
  name: "required_licences",
  description: "Licences, registrations and filings for a country × category, each with source and as-of date.",
  input: z.object({ country: z.string(), category: z.string(), turnover: z.number().optional().describe("Annual turnover in local currency"), channels: z.array(z.string()).optional() }),
  risk: "read",
  brandless: true,
  summarize: (i) => `Licences for ${i.category} in ${i.country}`,
  async run({ country, category, turnover, channels }) {
    const { packs, warnings } = resolvePacks(country, PACK_FOR[country.toUpperCase()]?.[category]);
    const licences = requiredLicences(packs);
    const notes: string[] = [];
    if (country.toUpperCase() === "IN" && turnover !== undefined)
      notes.push(
        turnover < 1_200_000
          ? "Turnover below ₹12 lakh: FSSAI basic registration may apply — unless you sell across states or via e-commerce as an FBO (then check State/Central)."
          : turnover <= 200_000_000
            ? "Turnover ₹12 lakh–₹20 crore: FSSAI State licence typically applies; Central if multi-state or importing."
            : "Turnover above ₹20 crore: FSSAI Central licence.",
      );
    if (channels?.some((c) => /amazon|flipkart|marketplace|quick|blinkit|zepto|instamart/i.test(c))) notes.push("Selling through e-commerce operators: GST registration is mandatory regardless of turnover (check IN-GST-REG-001).");
    return { packs, warnings, licences, notes, disclaimer: DISCLAIMER };
  },
});

export const complianceCalendarTool = defineTool({
  name: "compliance_calendar",
  description: "Upcoming renewals and returns. Pass the licences you hold with their due dates.",
  input: z.object({ items: z.array(z.object({ name: z.string(), due: z.string().describe("YYYY-MM-DD"), source: z.string().optional() })).default([]) }),
  risk: "read",
  brandless: true,
  summarize: () => "Compliance calendar",
  async run({ items }, ctx) {
    const today = ctx.now.toISOString().slice(0, 10);
    const upcoming = items.map((i) => ({ ...i, days: Math.round((Date.parse(i.due) - Date.parse(today)) / 86_400_000) })).sort((a, b) => a.days - b.days);
    return { as_of: today, upcoming, overdue: upcoming.filter((u) => u.days < 0), next_30_days: upcoming.filter((u) => u.days >= 0 && u.days <= 30) };
  },
});

export const COMPLIANCE_TOOLS = [listPacksTool, checkLabelTool, checkClaimsTool, requiredLicencesTool, complianceCalendarTool];
