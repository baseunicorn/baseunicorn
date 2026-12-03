#!/usr/bin/env -S npx tsx
/**
 * supplier-graph MCP — find and verify suppliers, draft RFQs.
 * Seed directory: mcp/supplier-graph/seed/suppliers.csv. Marketplaces (IndiaMART, TradeIndia…) appear only as
 * discovery deep links — never scraped. RFQs are drafted with status "awaiting_approval" and are never sent here.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { json, serve, Supplier, SupplierNeed, type Rfq } from "@baseunicorn/shared";

const SEED = process.env.SUPPLIER_SEED ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../seed/suppliers.csv");
const COLS = ["name", "type", "categories", "city", "state", "country", "gstin", "licence_type", "licence_no", "moq_note", "contact_url", "verified", "source"] as const;

function parseLine(line: string) {
  const out: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch;
    } else if (ch === '"') q = true; else if (ch === ",") { out.push(cur); cur = ""; } else cur += ch;
  }
  out.push(cur);
  return out;
}
const csvCell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export function loadSuppliers(file = SEED): Supplier[] {
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/).filter((l) => l.trim());
  const header = parseLine(lines.shift() ?? "");
  return lines.map((l, i) => {
    const row = Object.fromEntries(header.map((h, j) => [h, (parseLine(l)[j] ?? "").trim()]));
    return Supplier.parse({
      id: `sup_${String(i + 1).padStart(3, "0")}`, name: row.name, type: row.type, categories: row.categories ? row.categories.split("|") : [],
      city: row.city || undefined, state: row.state || undefined, country: row.country || "IN", gstin: row.gstin || undefined,
      licence_type: row.licence_type || undefined, licence_no: row.licence_no || undefined, moq_note: row.moq_note || undefined,
      contact_url: row.contact_url || undefined, verified: row.verified || "unverified", source: row.source || undefined,
    });
  });
}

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

const discovery = (q: string, country: string) =>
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

export function makeServer() {
  const server = new McpServer({ name: "baseunicorn-supplier-graph", version: "0.1.0" });

  server.registerTool(
    "search_suppliers",
    {
      title: "Search suppliers",
      description: "Rank suppliers from the verified seed directory for a need (cm, lab, packaging, raw_material). Always returns official verification registries and manual discovery links; never scrapes marketplaces.",
      inputSchema: { need: SupplierNeed, category: z.string(), location: z.string().optional(), country: z.string().default("IN"), capabilities: z.array(z.string()).optional() },
      annotations: { readOnlyHint: true },
    },
    async ({ need, category, location, country, capabilities }) => {
      const all = loadSuppliers();
      const order = { verified: 0, "official-directory": 1, community: 2, unverified: 3 } as const;
      const score = (s: Supplier) =>
        (s.type === need ? 10 : s.type === "directory" ? 3 : 0) +
        (s.categories.includes(category) ? 5 : s.categories.includes("all") ? 2 : 0) +
        (location && [s.city, s.state].some((x) => x?.toLowerCase().includes(location.toLowerCase())) ? 3 : 0) +
        (capabilities?.some((c) => s.moq_note?.toLowerCase().includes(c.toLowerCase())) ? 1 : 0) -
        order[s.verified];
      const ranked = all
        .filter((s) => s.country === country.toUpperCase() && (s.type === need || s.type === "directory" || need === "directory") && (s.categories.includes(category) || s.categories.includes("all")))
        .sort((a, b) => score(b) - score(a))
        .map((s) => ({ ...s, badge: s.verified === "verified" ? "✅ verified" : s.verified === "official-directory" ? "🏛 official registry" : s.verified === "community" ? "👥 community (unverified)" : "⚠️ unverified" }));
      const q = `${need === "cm" ? "contract manufacturer" : need === "raw_material" ? "raw material supplier" : need} ${category}${location ? ` ${location}` : ""}`;
      return json({
        query: q, results: ranked,
        verified_count: ranked.filter((r) => r.verified === "verified").length,
        discovery_links: discovery(q, country.toUpperCase()),
        next_step: "Verify licence (verify_licence) and GSTIN (verify_gstin) before requesting samples. Draft RFQs with draft_rfq; sending needs board approval.",
      });
    },
  );

  server.registerTool(
    "verify_gstin",
    { title: "Verify GSTIN", description: "Check a GSTIN's structure and check digit, and return the official portal link to confirm legal name and status (v0.1: no paid GST API).", inputSchema: { gstin: z.string() }, annotations: { readOnlyHint: true } },
    async ({ gstin }) => json({ gstin: gstin.toUpperCase(), ...validateGstin(gstin), status: "format-checked", confirm_at: "https://services.gst.gov.in/services/searchtp", note: "Confirm legal name, status (Active) and filing frequency on the GST portal before paying an advance." }),
  );

  server.registerTool(
    "verify_licence",
    {
      title: "Verify a licence",
      description: "Check a licence number's format and return the official portal deep link to confirm it.",
      inputSchema: { type: z.enum(["fssai", "bis", "cosmetics", "drug", "other"]), number: z.string() },
      annotations: { readOnlyHint: true },
    },
    async ({ type, number }) => {
      const n = number.replace(/\s/g, "");
      const portals = { fssai: "https://foscos.fssai.gov.in", bis: "https://www.manakonline.in", cosmetics: "https://cdscoonline.gov.in", drug: "https://cdscoonline.gov.in", other: null } as const;
      const format = type === "fssai" ? (/^\d{14}$/.test(n) ? "ok (14 digits)" : "invalid — FSSAI numbers are 14 digits") : "not checked";
      return json({ type, number: n, format, confirm_at: portals[type], result: "manual confirmation required in v0.1" });
    },
  );

  server.registerTool(
    "draft_rfq",
    {
      title: "Draft an RFQ",
      description: "Draft identical RFQ messages (email + WhatsApp) for each supplier. Status is awaiting_approval — nothing is sent. Request board approval, then send through the approved channel.",
      inputSchema: {
        sku_id: z.string(),
        supplier_ids: z.array(z.string()).min(1),
        product: z.string(),
        spec: z.string().describe("Format, dosage/size, actives, pack size"),
        volumes: z.array(z.number()).min(1).max(3).describe("Up to 3 volume tiers in units"),
        target_cost: z.string().optional(),
        delivery_location: z.string().optional(),
        brand_name: z.string().default("our brand"),
        contact: z.string().default("[your name, phone]"),
      },
    },
    async (a) => {
      const all = loadSuppliers();
      const fields = {
        product: a.product, spec: a.spec, volumes: a.volumes.map((v) => v.toLocaleString("en-IN")).join(" / "), target_cost: a.target_cost ?? "share your best price",
        asks: "price per unit at each tier, MOQ, lead time (first + repeat), payment terms (advance %), packaging supplied by whom, testing/COA per batch, stability data, formula ownership & tech-transfer, licence numbers & certifications",
        delivery: a.delivery_location ?? "to be confirmed",
      };
      const messages = a.supplier_ids.flatMap((id) => {
        const s = all.find((x) => x.id === id);
        const who = s?.name ?? id;
        return [
          { supplier_id: id, channel: "email" as const, body: `Subject: RFQ — ${a.product} (${a.brand_name})\n\nHello ${who} team,\n\nWe are launching ${a.product} and would like a quotation.\n\nSpec: ${a.spec}\nVolumes: ${fields.volumes} units\nTarget landed cost: ${fields.target_cost}\nDelivery: ${fields.delivery}\n\nPlease include: ${fields.asks}.\n\nWe are comparing 3–6 manufacturers on the same brief and aim to decide within 2 weeks. Happy to sign an NDA.\n\nThanks,\n${a.contact}` },
          { supplier_id: id, channel: "whatsapp" as const, body: `Hi ${who}, ${a.brand_name} here. RFQ for ${a.product} (${a.spec}), volumes ${fields.volumes}. Need price/unit per tier, MOQ, lead time, advance %, COA per batch, licence no. Can you quote by Friday? — ${a.contact}` },
        ];
      });
      const rfq: Rfq = { id: `rfq_${Date.now().toString(36)}`, sku: a.sku_id, supplier_ids: a.supplier_ids, status: "awaiting_approval", fields, messages, quotes: [] };
      return json({ rfq, approval_request: `Send RFQ for ${a.product} to ${a.supplier_ids.length} manufacturer(s)? No money is committed by this step.` });
    },
  );

  server.registerTool(
    "add_supplier",
    {
      title: "Add a supplier",
      description: "Add a supplier to the community seed directory (marked community/unverified until a maintainer verifies it).",
      inputSchema: {
        name: z.string().min(2), type: SupplierNeed, categories: z.array(z.string()).min(1), city: z.string().optional(), state: z.string().optional(), country: z.string().default("IN"),
        gstin: z.string().optional(), licence_type: z.string().optional(), licence_no: z.string().optional(), moq_note: z.string().optional(), contact_url: z.string().url().optional(), source: z.string().optional(),
      },
    },
    async (s) => {
      if (s.gstin && !validateGstin(s.gstin).valid) return json({ added: false, reason: `GSTIN invalid: ${validateGstin(s.gstin).reason}` });
      const row: Record<(typeof COLS)[number], string> = {
        name: s.name, type: s.type, categories: s.categories.join("|"), city: s.city ?? "", state: s.state ?? "", country: s.country, gstin: s.gstin ?? "",
        licence_type: s.licence_type ?? "", licence_no: s.licence_no ?? "", moq_note: s.moq_note ?? "", contact_url: s.contact_url ?? "", verified: "community", source: s.source ?? "community submission",
      };
      fs.appendFileSync(SEED, COLS.map((c) => csvCell(row[c])).join(",") + "\n");
      return json({ added: true, verified: "community", note: "Open a PR with this row so a maintainer can verify it." });
    },
  );
  return server;
}

if (process.env.VITEST === undefined) serve(makeServer, { name: "supplier-graph", defaultPort: 7302 });
