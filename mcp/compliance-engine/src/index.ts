#!/usr/bin/env -S npx tsx
/**
 * compliance-engine MCP — cited label, claims and licence checks from company/packs.
 * Deterministic: evaluates field-presence rules; anything it can't evaluate is `unknown` for the agent to explain.
 * It never marks a rule `pass` from model judgement.
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  checkClaims, checkLabel, DISCLAIMER, json, LabelJson, ListingJson, listPacks, loadPacksFromDisk, requiredLicences, resolvePacks, serve, setPacks,
} from "@baseunicorn/shared";

// Read packs live from YAML so edits apply on restart without rebuilding the web app.
try {
  setPacks(loadPacksFromDisk());
} catch (e) {
  console.error("[compliance-engine] using bundled packs:", e instanceof Error ? e.message : e);
}

const PACK_FOR: Record<string, Record<string, string>> = {
  IN: { food: "in-food-supplements", "food-beverage": "in-food-supplements", supplements: "in-food-supplements", "wellness-ayurveda": "in-food-supplements" },
};

export function makeServer() {
  const server = new McpServer({ name: "baseunicorn-compliance-engine", version: "0.1.0" });

  server.registerTool(
    "list_packs",
    { title: "List compliance packs", description: "List available country × category packs with version, as-of date and rule count.", inputSchema: { country: z.string().optional().describe("ISO-2 country code, e.g. IN"), category: z.string().optional() } },
    async ({ country, category }) => json({ packs: listPacks({ country, category }) }),
  );

  server.registerTool(
    "check_label",
    {
      title: "Check a label",
      description: "Check structured label fields against packs. Returns cited findings (rule, status pass/fail/unknown, evidence, fix, source, as_of, verified) and a verdict PASS / FIX REQUIRED / BLOCKED. Unverified rules never block.",
      inputSchema: {
        packs: z.array(z.string()).optional().describe("Pack slugs. Defaults to global-packaged-goods plus the pack for country/category."),
        country: z.string().optional(),
        category: z.string().optional(),
        label_json: LabelJson,
        listing: ListingJson.optional(),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ packs, country, category, label_json, listing }) => {
      const resolved = packs?.length ? { packs, warnings: [] as string[] } : resolvePacks(country ?? "this country", PACK_FOR[(country ?? "").toUpperCase()]?.[category ?? ""]);
      const r = checkLabel(resolved.packs, label_json, { listing, category });
      return json({ ...r, warnings: [...resolved.warnings, ...r.warnings] });
    },
  );

  server.registerTool(
    "check_claims",
    { title: "Screen marketing claims", description: "Screen claims for disease/medicinal and absolute language. Every claim still needs evidence in the brand-graph claims ledger.", inputSchema: { claims: z.array(z.string()).min(1), packs: z.array(z.string()).optional() }, annotations: { readOnlyHint: true } },
    async ({ claims }) => json({ findings: checkClaims(claims), disclaimer: DISCLAIMER }),
  );

  server.registerTool(
    "required_licences",
    {
      title: "Required licences",
      description: "Licences, registrations and filings for a country × category, each with source and as-of date.",
      inputSchema: { country: z.string(), category: z.string(), turnover: z.number().optional().describe("Annual turnover in local currency"), channels: z.array(z.string()).optional() },
      annotations: { readOnlyHint: true },
    },
    async ({ country, category, turnover, channels }) => {
      const { packs, warnings } = resolvePacks(country, PACK_FOR[country.toUpperCase()]?.[category]);
      const licences = requiredLicences(packs);
      const notes: string[] = [];
      if (country.toUpperCase() === "IN" && turnover !== undefined)
        notes.push(turnover < 1_200_000 ? "Turnover below ₹12 lakh: FSSAI basic registration may apply — unless you sell across states or via e-commerce as an FBO (then check State/Central)." : turnover <= 200_000_000 ? "Turnover ₹12 lakh–₹20 crore: FSSAI State licence typically applies; Central if multi-state or importing." : "Turnover above ₹20 crore: FSSAI Central licence.");
      if (channels?.some((c) => /amazon|flipkart|marketplace|quick|blinkit|zepto|instamart/i.test(c))) notes.push("Selling through e-commerce operators: GST registration is mandatory regardless of turnover (check IN-GST-REG-001).");
      return json({ packs, warnings, licences, notes, disclaimer: DISCLAIMER });
    },
  );

  server.registerTool(
    "compliance_calendar",
    {
      title: "Compliance calendar",
      description: "Upcoming renewals and returns for a brand. Pass the licences you hold with their dates (from brand-graph).",
      inputSchema: { brand_id: z.string(), items: z.array(z.object({ name: z.string(), due: z.string().describe("YYYY-MM-DD"), source: z.string().optional() })).default([]) },
      annotations: { readOnlyHint: true },
    },
    async ({ brand_id, items }) => {
      const today = new Date().toISOString().slice(0, 10);
      const upcoming = items.map((i) => ({ ...i, days: Math.round((Date.parse(i.due) - Date.parse(today)) / 86_400_000) })).sort((a, b) => a.days - b.days);
      return json({ brand_id, as_of: today, upcoming, overdue: upcoming.filter((u) => u.days < 0), next_30_days: upcoming.filter((u) => u.days >= 0 && u.days <= 30) });
    },
  );
  return server;
}

if (process.env.VITEST === undefined) serve(makeServer, { name: "compliance-engine", defaultPort: 7301 });
