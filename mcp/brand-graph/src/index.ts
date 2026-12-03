#!/usr/bin/env -S npx tsx
/** brand-graph MCP — single source of truth for brand facts: profile, SKUs, suppliers, RFQs, decisions, claims, label checks, KPIs. */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { json, serve } from "@baseunicorn/shared";
import { PrismaClient } from "./generated/client";

process.env.BRAND_GRAPH_DATABASE_URL ??= "file:./brand-graph.db";
export const prisma = new PrismaClient();

const j = (s: string) => {
  try {
    return JSON.parse(s);
  } catch {
    return s;
  }
};
/** Turn JSON-in-string columns back into objects for agents. */
function out<T extends Record<string, unknown>>(row: T | null) {
  if (!row) return null;
  return Object.fromEntries(Object.entries(row).map(([k, v]) => [k, typeof v === "string" && /^[[{]/.test(v) ? j(v) : v]));
}
const enc = (v: unknown) => (v === undefined ? undefined : JSON.stringify(v));
const notFound = (what: string, id: string) => json({ error: `${what} ${id} not found` });

export function makeServer() {
  const server = new McpServer({ name: "baseunicorn-brand-graph", version: "0.1.0" });

  server.registerTool("create_brand", {
    title: "Create brand", description: "Create the brand profile (usually once, from the brand kit).",
    inputSchema: { name: z.string(), country: z.string(), category: z.string(), currency: z.string(), channels: z.array(z.string()).default([]), positioning: z.string().default(""), approval_threshold: z.number().default(0) },
  }, async (a) => json(out(await prisma.brand.create({ data: { name: a.name, country: a.country, category: a.category, currency: a.currency, channels: enc(a.channels)!, positioning: a.positioning, approvalThreshold: a.approval_threshold } }))));

  server.registerTool("get_brand", {
    title: "Get brand", description: "Brand profile: name, country, category, currency, channels, positioning, approval_threshold.",
    inputSchema: { brand_id: z.string() }, annotations: { readOnlyHint: true },
  }, async ({ brand_id }) => {
    const b = await prisma.brand.findUnique({ where: { id: brand_id } });
    return b ? json(out(b)) : notFound("brand", brand_id);
  });

  server.registerTool("update_brand", {
    title: "Update brand", description: "Patch the brand profile.",
    inputSchema: { brand_id: z.string(), patch: z.object({ name: z.string(), channels: z.array(z.string()), positioning: z.string(), approval_threshold: z.number(), currency: z.string() }).partial() },
  }, async ({ brand_id, patch }) => json(out(await prisma.brand.update({ where: { id: brand_id }, data: { name: patch.name, channels: enc(patch.channels), positioning: patch.positioning, approvalThreshold: patch.approval_threshold, currency: patch.currency } }))));

  server.registerTool("list_skus", { title: "List SKUs", description: "All SKUs for a brand.", inputSchema: { brand_id: z.string() }, annotations: { readOnlyHint: true } },
    async ({ brand_id }) => json({ skus: (await prisma.sku.findMany({ where: { brandId: brand_id }, orderBy: { code: "asc" } })).map(out) }));

  server.registerTool("upsert_sku", {
    title: "Upsert SKU", description: "Create or update a SKU by code: spec, BOM, MRP, unit cost, pack size, label version.",
    inputSchema: { brand_id: z.string(), sku: z.object({ code: z.string(), name: z.string(), spec: z.record(z.string(), z.unknown()).optional(), bom: z.array(z.record(z.string(), z.unknown())).optional(), mrp: z.number().optional(), unit_cost: z.number().optional(), pack_size: z.string().optional(), label_version: z.string().optional() }) },
  }, async ({ brand_id, sku }) => {
    const data = { name: sku.name, spec: enc(sku.spec), bom: enc(sku.bom), mrp: sku.mrp, unitCost: sku.unit_cost, packSize: sku.pack_size, labelVersion: sku.label_version };
    return json(out(await prisma.sku.upsert({ where: { brandId_code: { brandId: brand_id, code: sku.code } }, update: data, create: { brandId: brand_id, code: sku.code, ...data, name: sku.name } })));
  });

  server.registerTool("list_suppliers", { title: "List suppliers", description: "Suppliers tracked for this brand with status.", inputSchema: { brand_id: z.string(), status: z.string().optional() }, annotations: { readOnlyHint: true } },
    async ({ brand_id, status }) => json({ suppliers: (await prisma.supplier.findMany({ where: { brandId: brand_id, ...(status ? { status } : {}) } })).map(out) }));

  server.registerTool("upsert_supplier", {
    title: "Upsert supplier", description: "Create (no id) or update (with id) a supplier: type, licences, MOQ, lead time, rating, status.",
    inputSchema: { brand_id: z.string(), supplier: z.object({ id: z.string().optional(), name: z.string(), type: z.string(), licences: z.array(z.string()).optional(), moq: z.string().optional(), lead_time: z.string().optional(), rating: z.number().min(0).max(5).optional(), status: z.enum(["prospect", "sampling", "approved", "rejected"]).optional(), notes: z.string().optional() }) },
  }, async ({ brand_id, supplier: s }) => {
    const data = { name: s.name, type: s.type, licences: enc(s.licences), moq: s.moq, leadTime: s.lead_time, rating: s.rating, status: s.status, notes: s.notes };
    return json(out(s.id ? await prisma.supplier.update({ where: { id: s.id }, data }) : await prisma.supplier.create({ data: { brandId: brand_id, ...data, name: s.name, type: s.type } })));
  });

  server.registerTool("create_rfq", {
    title: "Create RFQ", description: "Log an RFQ (from supplier-graph.draft_rfq). Status starts awaiting_approval.",
    inputSchema: { brand_id: z.string(), sku_id: z.string().optional(), supplier_ids: z.array(z.string()), fields: z.record(z.string(), z.unknown()).default({}) },
  }, async (a) => json(out(await prisma.rfq.create({ data: { brandId: a.brand_id, skuId: a.sku_id, supplierIds: enc(a.supplier_ids)!, fields: enc(a.fields)!, status: "awaiting_approval" } }))));

  server.registerTool("update_rfq", {
    title: "Update RFQ", description: "Update RFQ status or append quotes (from Haiku quote extraction).",
    inputSchema: { rfq_id: z.string(), status: z.enum(["draft", "awaiting_approval", "sent", "quoted", "closed"]).optional(), add_quotes: z.array(z.record(z.string(), z.unknown())).optional() },
  }, async ({ rfq_id, status, add_quotes }) => {
    const r = await prisma.rfq.findUnique({ where: { id: rfq_id } });
    if (!r) return notFound("rfq", rfq_id);
    const quotes = add_quotes ? [...(j(r.quotes) as unknown[]), ...add_quotes] : undefined;
    return json(out(await prisma.rfq.update({ where: { id: rfq_id }, data: { status, quotes: enc(quotes) } })));
  });

  server.registerTool("record_decision", {
    title: "Record decision", description: "Append to the decision log. approved_by must name the human who approved (the board).",
    inputSchema: { brand_id: z.string(), title: z.string(), decision: z.string(), rationale: z.string(), approved_by: z.string() },
  }, async (a) => json(out(await prisma.decision.create({ data: { brandId: a.brand_id, title: a.title, decision: a.decision, rationale: a.rationale, approvedBy: a.approved_by } }))));

  server.registerTool("add_claim", {
    title: "Add claim", description: "Add a claim to the claims ledger. Every claim needs a source URL and as-of date.",
    inputSchema: { brand_id: z.string(), claim: z.string(), value: z.string().default(""), source_url: z.string().url(), as_of: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) },
  }, async (a) => json(out(await prisma.claim.create({ data: { brandId: a.brand_id, claim: a.claim, value: a.value, sourceUrl: a.source_url, asOf: a.as_of } }))));

  server.registerTool("list_claims", { title: "List claims", description: "The brand's claims ledger.", inputSchema: { brand_id: z.string() }, annotations: { readOnlyHint: true } },
    async ({ brand_id }) => json({ claims: await prisma.claim.findMany({ where: { brandId: brand_id }, orderBy: { createdAt: "desc" } }) }));

  server.registerTool("save_label_check", {
    title: "Save label check", description: "Store a compliance-engine.check_label result against a SKU.",
    inputSchema: { sku_id: z.string(), findings: z.array(z.record(z.string(), z.unknown())), verdict: z.enum(["PASS", "FIX REQUIRED", "BLOCKED"]) },
  }, async (a) => json(out(await prisma.labelCheck.create({ data: { skuId: a.sku_id, findings: enc(a.findings)!, verdict: a.verdict } }))));

  server.registerTool("record_kpis", {
    title: "Record KPIs", description: "Store a KPI snapshot for a period (written by data-analyst from Shopify/Razorpay/ads/shipping data).",
    inputSchema: { brand_id: z.string(), period: z.string(), kpis: z.object({ revenue: z.number(), orders: z.number(), aov: z.number(), cac: z.number(), roas: z.number(), rto_pct: z.number(), cm1: z.number(), cm2: z.number(), cash: z.number() }).partial() },
  }, async ({ brand_id, period, kpis }) => json(out(await prisma.kpiSnapshot.upsert({ where: { brandId_period: { brandId: brand_id, period } }, update: { data: enc(kpis)! }, create: { brandId: brand_id, period, data: enc(kpis)! } }))));

  server.registerTool("get_kpis", {
    title: "Get KPIs", description: "revenue, orders, AOV, CAC, ROAS, RTO %, CM1/CM2, cash for a period (latest if period omitted).",
    inputSchema: { brand_id: z.string(), period: z.string().optional() }, annotations: { readOnlyHint: true },
  }, async ({ brand_id, period }) => {
    const snap = await prisma.kpiSnapshot.findFirst({ where: { brandId: brand_id, ...(period ? { period } : {}) }, orderBy: { createdAt: "desc" } });
    return json(snap ? { period: snap.period, ...j(snap.data) } : { period: period ?? null, note: "No KPI snapshot yet. Connect Shopify/Razorpay/ads and have data-analyst run kpi-dashboard." });
  });

  return server;
}

if (process.env.VITEST === undefined) serve(makeServer, { name: "brand-graph", defaultPort: 7303 });
