/**
 * brand-graph MCP — brand facts every agent reads and writes: profile, SKUs, suppliers, RFQs, decisions, claims,
 * label checks, KPIs. Backed by the one Postgres schema in packages/core (Phase 0). In Phase 1 these become core tools
 * whose brandId comes from the run context instead of the arguments.
 * Money crosses this boundary in major units (e.g. 2499 = ₹2,499) and is stored in minor units.
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { db } from "@baseunicorn/core/db";
import { fromMinor, toMinor } from "@baseunicorn/core/money";
import { json } from "../serve";

const notFound = (what: string, id: string) => json({ error: `${what} ${id} not found` });
const Obj = z.record(z.string(), z.unknown());
type Json = object;

async function brandOf(brandId: string) {
  return db().brand.findUnique({ where: { id: brandId } });
}

function brandOut(b: NonNullable<Awaited<ReturnType<typeof brandOf>>>) {
  const profile = (b.profile ?? {}) as { positioning?: string };
  return {
    id: b.id, name: b.name, country: b.country, category: b.category, currency: b.currency, channels: b.channels,
    positioning: profile.positioning ?? "", approval_threshold: fromMinor(b.approvalThresholdMinor, b.currency), status: b.status,
  };
}

export function makeServer() {
  const server = new McpServer({ name: "baseunicorn-brand-graph", version: "0.2.0" });

  server.registerTool("create_brand", {
    title: "Create brand", description: "Create the brand profile (usually once, from the brand kit). Creates a workspace for it if none is given.",
    inputSchema: { name: z.string(), country: z.string(), category: z.string(), currency: z.string(), channels: z.array(z.string()).default([]), positioning: z.string().default(""), approval_threshold: z.number().default(0), workspace_id: z.string().optional() },
  }, async (a) => {
    const workspaceId = a.workspace_id ?? (await db().workspace.create({ data: { name: `${a.name} workspace` } })).id;
    const b = await db().brand.create({
      data: { workspaceId, name: a.name, country: a.country, category: a.category, currency: a.currency, channels: a.channels, profile: { positioning: a.positioning }, approvalThresholdMinor: toMinor(a.approval_threshold, a.currency) },
    });
    return json(brandOut(b));
  });

  server.registerTool("get_brand", {
    title: "Get brand", description: "Brand profile: name, country, category, currency, channels, positioning, approval_threshold.",
    inputSchema: { brand_id: z.string() }, annotations: { readOnlyHint: true },
  }, async ({ brand_id }) => {
    const b = await brandOf(brand_id);
    return b ? json(brandOut(b)) : notFound("brand", brand_id);
  });

  server.registerTool("update_brand", {
    title: "Update brand", description: "Patch the brand profile.",
    inputSchema: { brand_id: z.string(), patch: z.object({ name: z.string(), channels: z.array(z.string()), positioning: z.string(), approval_threshold: z.number(), currency: z.string() }).partial() },
  }, async ({ brand_id, patch }) => {
    const b = await brandOf(brand_id);
    if (!b) return notFound("brand", brand_id);
    const currency = patch.currency ?? b.currency;
    const profile = patch.positioning === undefined ? undefined : { ...((b.profile ?? {}) as object), positioning: patch.positioning };
    const u = await db().brand.update({
      where: { id: brand_id },
      data: { name: patch.name, channels: patch.channels, currency: patch.currency, profile, approvalThresholdMinor: patch.approval_threshold === undefined ? undefined : toMinor(patch.approval_threshold, currency) },
    });
    return json(brandOut(u));
  });

  server.registerTool("list_skus", { title: "List SKUs", description: "All SKUs for a brand.", inputSchema: { brand_id: z.string() }, annotations: { readOnlyHint: true } },
    async ({ brand_id }) => json({ skus: await db().sku.findMany({ where: { brandId: brand_id }, orderBy: { code: "asc" } }) }));

  server.registerTool("upsert_sku", {
    title: "Upsert SKU", description: "Create or update a SKU by code: spec, BOM, MRP, unit cost (major units, brand currency), pack size, label version.",
    inputSchema: { brand_id: z.string(), sku: z.object({ code: z.string(), name: z.string(), spec: Obj.optional(), bom: z.array(Obj).optional(), mrp: z.number().optional(), unit_cost: z.number().optional(), pack_size: z.string().optional(), label_version: z.string().optional() }) },
  }, async ({ brand_id, sku }) => {
    const b = await brandOf(brand_id);
    if (!b) return notFound("brand", brand_id);
    const minor = (v?: number) => (v === undefined ? undefined : toMinor(v, b.currency));
    const data = { name: sku.name, spec: sku.spec as Json, bom: sku.bom as Json, mrpMinor: minor(sku.mrp), unitCostMinor: minor(sku.unit_cost), packSize: sku.pack_size, labelVersion: sku.label_version };
    return json(await db().sku.upsert({ where: { brandId_code: { brandId: brand_id, code: sku.code } }, update: data, create: { brandId: brand_id, code: sku.code, ...data } }));
  });

  server.registerTool("list_suppliers", { title: "List suppliers", description: "Suppliers tracked for this brand with status.", inputSchema: { brand_id: z.string(), status: z.enum(["prospect", "sampling", "approved", "rejected"]).optional() }, annotations: { readOnlyHint: true } },
    async ({ brand_id, status }) => json({ suppliers: await db().supplier.findMany({ where: { brandId: brand_id, ...(status ? { status } : {}) } }) }));

  server.registerTool("upsert_supplier", {
    title: "Upsert supplier", description: "Create (no id) or update (with id) a supplier: type, licences, MOQ, lead time, rating, status.",
    inputSchema: { brand_id: z.string(), supplier: z.object({ id: z.string().optional(), name: z.string(), type: z.string(), licences: z.array(z.string()).optional(), moq: z.string().optional(), lead_time: z.string().optional(), rating: z.number().min(0).max(5).optional(), status: z.enum(["prospect", "sampling", "approved", "rejected"]).optional(), notes: z.string().optional() }) },
  }, async ({ brand_id, supplier: s }) => {
    const data = { name: s.name, type: s.type, licences: s.licences, moq: s.moq, leadTime: s.lead_time, rating: s.rating, status: s.status, notes: s.notes };
    if (!s.id) return json(await db().supplier.create({ data: { brandId: brand_id, ...data } }));
    const r = await db().supplier.updateMany({ where: { id: s.id, brandId: brand_id }, data });
    return r.count ? json(await db().supplier.findFirst({ where: { id: s.id, brandId: brand_id } })) : notFound("supplier", s.id);
  });

  server.registerTool("create_rfq", {
    title: "Create RFQ", description: "Log an RFQ (from supplier-graph.draft_rfq). Status starts awaiting_approval.",
    inputSchema: { brand_id: z.string(), sku_id: z.string().optional(), supplier_ids: z.array(z.string()), fields: Obj.default({}) },
  }, async (a) => json(await db().rfq.create({ data: { brandId: a.brand_id, skuId: a.sku_id, supplierIds: a.supplier_ids, fields: a.fields as Json, status: "awaiting_approval" } })));

  server.registerTool("update_rfq", {
    title: "Update RFQ", description: "Update RFQ status or append quotes (from Haiku quote extraction).",
    inputSchema: { brand_id: z.string(), rfq_id: z.string(), status: z.enum(["draft", "awaiting_approval", "sent", "quoted", "closed"]).optional(), add_quotes: z.array(Obj).optional() },
  }, async ({ brand_id, rfq_id, status, add_quotes }) => {
    const r = await db().rfq.findFirst({ where: { id: rfq_id, brandId: brand_id } });
    if (!r) return notFound("rfq", rfq_id);
    const quotes = add_quotes ? [...((r.quotes as unknown[]) ?? []), ...add_quotes] : undefined;
    return json(await db().rfq.update({ where: { id: r.id }, data: { status, quotes: quotes as Json } }));
  });

  server.registerTool("record_decision", {
    title: "Record decision", description: "Append to the decision log. approved_by must name the human who approved (the founder).",
    inputSchema: { brand_id: z.string(), title: z.string(), decision: z.string(), rationale: z.string(), approved_by: z.string() },
  }, async (a) => json(await db().decision.create({ data: { brandId: a.brand_id, title: a.title, decision: a.decision, rationale: a.rationale, approvedBy: a.approved_by } })));

  server.registerTool("add_claim", {
    title: "Add claim", description: "Add a claim to the claims ledger. Every claim needs a source URL and as-of date.",
    inputSchema: { brand_id: z.string(), claim: z.string(), value: z.string().default(""), source_url: z.string().url(), as_of: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) },
  }, async (a) => json(await db().claim.create({ data: { brandId: a.brand_id, claim: a.claim, value: a.value, sourceUrl: a.source_url, asOf: a.as_of } })));

  server.registerTool("list_claims", { title: "List claims", description: "The brand's claims ledger.", inputSchema: { brand_id: z.string() }, annotations: { readOnlyHint: true } },
    async ({ brand_id }) => json({ claims: await db().claim.findMany({ where: { brandId: brand_id }, orderBy: { createdAt: "desc" } }) }));

  server.registerTool("save_label_check", {
    title: "Save label check", description: "Store a compliance-engine.check_label result against a SKU.",
    inputSchema: { brand_id: z.string(), sku_id: z.string(), findings: z.array(Obj), verdict: z.enum(["PASS", "FIX REQUIRED", "BLOCKED"]) },
  }, async (a) => {
    const sku = await db().sku.findFirst({ where: { id: a.sku_id, brandId: a.brand_id } });
    if (!sku) return notFound("sku", a.sku_id);
    return json(await db().labelCheck.create({ data: { brandId: a.brand_id, skuId: sku.id, findings: a.findings as Json, verdict: a.verdict } }));
  });

  server.registerTool("record_kpis", {
    title: "Record KPIs", description: "Store a KPI snapshot for a period (written by data-analyst from Shopify/Razorpay/ads/shipping data).",
    inputSchema: { brand_id: z.string(), period: z.string(), kpis: z.object({ revenue: z.number(), orders: z.number(), aov: z.number(), cac: z.number(), roas: z.number(), rto_pct: z.number(), cm1: z.number(), cm2: z.number(), cash: z.number() }).partial() },
  }, async ({ brand_id, period, kpis }) =>
    json(await db().kpiSnapshot.upsert({ where: { brandId_period: { brandId: brand_id, period } }, update: { data: kpis }, create: { brandId: brand_id, period, data: kpis } })));

  server.registerTool("get_kpis", {
    title: "Get KPIs", description: "revenue, orders, AOV, CAC, ROAS, RTO %, CM1/CM2, cash for a period (latest if period omitted).",
    inputSchema: { brand_id: z.string(), period: z.string().optional() }, annotations: { readOnlyHint: true },
  }, async ({ brand_id, period }) => {
    const snap = await db().kpiSnapshot.findFirst({ where: { brandId: brand_id, ...(period ? { period } : {}) }, orderBy: { createdAt: "desc" } });
    return json(snap ? { period: snap.period, ...(snap.data as object) } : { period: period ?? null, note: "No KPI snapshot yet. Connect Shopify/Razorpay/ads and have data-analyst run kpi-dashboard." });
  });

  return server;
}
