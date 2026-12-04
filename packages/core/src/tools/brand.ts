/**
 * Supplier and brand-graph tools (ported from the old supplier-graph and brand-graph MCP servers).
 * The brand always comes from the run context (ctx.brandId), never from arguments, so an agent can only touch its own brand.
 * Money crosses this boundary in major units (2499 = ₹2,499) and is stored in minor units.
 */
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "../db";
import { localDay } from "../ops/time";
import { fromMinor, toMinor } from "../money";
import { SupplierNeed } from "../schemas";
import { loadSuppliers, searchSuppliers, validateGstin } from "../suppliers";
import { defineTool, ToolError } from "./define";

const Obj = z.record(z.string(), z.unknown());
const J = (v: unknown) => v as Prisma.InputJsonValue;
const SupplierStatus = z.enum(["prospect", "sampling", "approved", "rejected"]);

// ── suppliers

export const searchSuppliersTool = defineTool({
  name: "search_suppliers",
  description: "Rank suppliers from the verified seed directory for a need (cm, lab, packaging, raw_material). Always returns official verification registries and manual discovery links; never scrapes marketplaces.",
  input: z.object({ need: SupplierNeed, category: z.string(), location: z.string().optional(), country: z.string().default("IN"), capabilities: z.array(z.string()).optional() }),
  risk: "read",
  brandless: true,
  summarize: (i) => `Search ${i.need} suppliers for ${i.category}`,
  run: async (i) => searchSuppliers(i),
});

export const verifyGstinTool = defineTool({
  name: "verify_gstin",
  description: "Check a GSTIN's structure and check digit, and return the official portal link to confirm legal name and status.",
  input: z.object({ gstin: z.string() }),
  risk: "read",
  brandless: true,
  summarize: (i) => `Verify GSTIN ${i.gstin}`,
  run: async ({ gstin }) => ({ gstin: gstin.toUpperCase(), ...validateGstin(gstin), status: "format-checked", confirm_at: "https://services.gst.gov.in/services/searchtp", note: "Confirm legal name, status (Active) and filing frequency on the GST portal before paying an advance." }),
});

export const verifyLicenceTool = defineTool({
  name: "verify_licence",
  description: "Check a licence number's format and return the official portal deep link to confirm it.",
  input: z.object({ type: z.enum(["fssai", "bis", "cosmetics", "drug", "other"]), number: z.string() }),
  risk: "read",
  brandless: true,
  summarize: (i) => `Verify ${i.type} licence ${i.number}`,
  async run({ type, number }) {
    const n = number.replace(/\s/g, "");
    const portals = { fssai: "https://foscos.fssai.gov.in", bis: "https://www.manakonline.in", cosmetics: "https://cdscoonline.gov.in", drug: "https://cdscoonline.gov.in", other: null } as const;
    const format = type === "fssai" ? (/^\d{14}$/.test(n) ? "ok (14 digits)" : "invalid — FSSAI numbers are 14 digits") : "not checked";
    return { type, number: n, format, confirm_at: portals[type], result: "manual confirmation required" };
  },
});

export const draftRfqTool = defineTool({
  name: "draft_rfq",
  description: "Draft identical RFQ messages (email + WhatsApp) for each supplier and log the RFQ as awaiting_approval. Nothing is sent: sending to suppliers is a separate step that needs the founder's approval.",
  input: z.object({
    sku_id: z.string().optional(),
    supplier_ids: z.array(z.string()).min(1).describe("Seed ids (sup_001…) or names"),
    product: z.string(),
    spec: z.string().describe("Format, dosage/size, actives, pack size"),
    volumes: z.array(z.number()).min(1).max(3).describe("Up to 3 volume tiers in units"),
    target_cost: z.string().optional(),
    delivery_location: z.string().optional(),
    contact: z.string().default("[your name, phone]"),
  }),
  risk: "write",
  summarize: (i) => `Draft RFQ for ${i.product} to ${i.supplier_ids.length} supplier(s)`,
  async run(a, ctx) {
    const all = loadSuppliers();
    const fields = {
      product: a.product, spec: a.spec, volumes: a.volumes.map((v) => v.toLocaleString("en-IN")).join(" / "), target_cost: a.target_cost ?? "share your best price",
      asks: "price per unit at each tier, MOQ, lead time (first + repeat), payment terms (advance %), packaging supplied by whom, testing/COA per batch, stability data, formula ownership & tech-transfer, licence numbers & certifications",
      delivery: a.delivery_location ?? "to be confirmed",
    };
    const brandName = ctx.brand.name;
    const messages = a.supplier_ids.flatMap((id) => {
      const who = all.find((x) => x.id === id)?.name ?? id;
      return [
        { supplier_id: id, channel: "email" as const, body: `Subject: RFQ — ${a.product} (${brandName})\n\nHello ${who} team,\n\nWe are launching ${a.product} and would like a quotation.\n\nSpec: ${a.spec}\nVolumes: ${fields.volumes} units\nTarget landed cost: ${fields.target_cost}\nDelivery: ${fields.delivery}\n\nPlease include: ${fields.asks}.\n\nWe are comparing 3–6 manufacturers on the same brief and aim to decide within 2 weeks. Happy to sign an NDA.\n\nThanks,\n${a.contact}` },
        { supplier_id: id, channel: "whatsapp" as const, body: `Hi ${who}, ${brandName} here. RFQ for ${a.product} (${a.spec}), volumes ${fields.volumes}. Need price/unit per tier, MOQ, lead time, advance %, COA per batch, licence no. Can you quote by Friday? — ${a.contact}` },
      ];
    });
    const rfq = await db().rfq.create({ data: { brandId: ctx.brandId, skuId: a.sku_id, supplierIds: a.supplier_ids, status: "awaiting_approval", fields: J({ ...fields, messages }) } });
    return { rfq_id: rfq.id, status: rfq.status, messages, approval_request: `Send RFQ for ${a.product} to ${a.supplier_ids.length} manufacturer(s)? No money is committed by this step.` };
  },
});

// ── brand graph

async function brandRow(brandId: string) {
  return db().brand.findUniqueOrThrow({ where: { id: brandId } });
}

export const getBrandTool = defineTool({
  name: "get_brand",
  description: "Brand profile: name, country, category, currency, channels, positioning, approval threshold, timezone.",
  input: z.object({}),
  risk: "read",
  summarize: () => "Get brand profile",
  async run(_i, ctx) {
    const b = await brandRow(ctx.brandId);
    return { name: b.name, country: b.country, category: b.category, currency: b.currency, timezone: b.timezone, channels: b.channels, profile: b.profile, approval_threshold: fromMinor(b.approvalThresholdMinor, b.currency), status: b.status };
  },
});

export const updateBrandTool = defineTool({
  name: "update_brand",
  description: "Update the brand's channels or positioning. (Name, currency, thresholds and autonomy are set by the founder in Settings.)",
  input: z.object({ channels: z.array(z.string()).optional(), positioning: z.string().optional() }),
  risk: "write",
  summarize: (i) => `Update brand profile (${Object.keys(i).join(", ")})`,
  async run(i, ctx) {
    const b = await brandRow(ctx.brandId);
    const profile = i.positioning === undefined ? undefined : J({ ...((b.profile ?? {}) as object), positioning: i.positioning });
    await db().brand.update({ where: { id: ctx.brandId }, data: { channels: i.channels, profile } });
    return { updated: true };
  },
});

export const listSkusTool = defineTool({
  name: "list_skus",
  description: "All SKUs for the brand (money in minor units).",
  input: z.object({}),
  risk: "read",
  summarize: () => "List SKUs",
  run: async (_i, ctx) => ({ skus: await db().sku.findMany({ where: { brandId: ctx.brandId }, orderBy: { code: "asc" } }) }),
});

export const upsertSkuTool = defineTool({
  name: "upsert_sku",
  description: "Create or update a SKU by code: spec, BOM, MRP and unit cost (major units, brand currency), pack size, label version.",
  input: z.object({ code: z.string(), name: z.string(), spec: Obj.optional(), bom: z.array(Obj).optional(), mrp: z.number().optional(), unit_cost: z.number().optional(), pack_size: z.string().optional(), label_version: z.string().optional() }),
  risk: "write",
  summarize: (i) => `Save SKU ${i.code}`,
  async run(s, ctx) {
    const minor = (v?: number) => (v === undefined ? undefined : toMinor(v, ctx.brand.currency));
    const data = { name: s.name, spec: s.spec === undefined ? undefined : J(s.spec), bom: s.bom === undefined ? undefined : J(s.bom), mrpMinor: minor(s.mrp), unitCostMinor: minor(s.unit_cost), packSize: s.pack_size, labelVersion: s.label_version };
    return db().sku.upsert({ where: { brandId_code: { brandId: ctx.brandId, code: s.code } }, update: data, create: { brandId: ctx.brandId, code: s.code, ...data } });
  },
});

export const listBrandSuppliersTool = defineTool({
  name: "list_suppliers",
  description: "Suppliers tracked for this brand, optionally by status.",
  input: z.object({ status: SupplierStatus.optional() }),
  risk: "read",
  summarize: () => "List brand suppliers",
  run: async ({ status }, ctx) => ({ suppliers: await db().supplier.findMany({ where: { brandId: ctx.brandId, ...(status ? { status } : {}) } }) }),
});

export const upsertSupplierTool = defineTool({
  name: "upsert_supplier",
  description: "Create (no id) or update (with id) a supplier this brand tracks: type, licences, MOQ, lead time, rating, status.",
  input: z.object({ id: z.string().optional(), name: z.string(), type: z.string(), licences: z.array(z.string()).optional(), moq: z.string().optional(), lead_time: z.string().optional(), rating: z.number().min(0).max(5).optional(), status: SupplierStatus.optional(), notes: z.string().optional() }),
  risk: "write",
  summarize: (i) => `${i.id ? "Update" : "Add"} supplier ${i.name}`,
  async run(s, ctx) {
    const data = { name: s.name, type: s.type, licences: s.licences === undefined ? undefined : J(s.licences), moq: s.moq, leadTime: s.lead_time, rating: s.rating, status: s.status, notes: s.notes };
    if (!s.id) return db().supplier.create({ data: { brandId: ctx.brandId, ...data } });
    const r = await db().supplier.updateMany({ where: { id: s.id, brandId: ctx.brandId }, data });
    if (!r.count) throw new ToolError(`Supplier ${s.id} not found`);
    return db().supplier.findFirst({ where: { id: s.id, brandId: ctx.brandId } });
  },
});

export const updateRfqTool = defineTool({
  name: "update_rfq",
  description: "Record an RFQ's status or append quotes (e.g. extracted from supplier replies). Marking 'sent' only records that the founder-approved send happened.",
  input: z.object({ rfq_id: z.string(), status: z.enum(["draft", "awaiting_approval", "sent", "quoted", "closed"]).optional(), add_quotes: z.array(Obj).optional() }),
  risk: "write",
  summarize: (i) => `Update RFQ ${i.rfq_id}`,
  async run({ rfq_id, status, add_quotes }, ctx) {
    const r = await db().rfq.findFirst({ where: { id: rfq_id, brandId: ctx.brandId } });
    if (!r) throw new ToolError(`RFQ ${rfq_id} not found`);
    const quotes = add_quotes ? J([...((r.quotes as unknown[]) ?? []), ...add_quotes]) : undefined;
    return db().rfq.update({ where: { id: r.id }, data: { status, quotes } });
  },
});

export const recordDecisionTool = defineTool({
  name: "record_decision",
  description: "Append to the decision log. approved_by must name the human who approved (the founder).",
  input: z.object({ title: z.string(), decision: z.string(), rationale: z.string(), approved_by: z.string() }),
  risk: "write",
  summarize: (i) => `Record decision: ${i.title}`,
  run: async (a, ctx) => db().decision.create({ data: { brandId: ctx.brandId, title: a.title, decision: a.decision, rationale: a.rationale, approvedBy: a.approved_by } }),
});

export const addClaimTool = defineTool({
  name: "add_claim",
  description: "Add a claim to the claims ledger. Every claim needs a source URL and as-of date.",
  input: z.object({ claim: z.string(), value: z.string().default(""), source_url: z.string().url(), as_of: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }),
  risk: "write",
  summarize: (i) => `Add claim: ${i.claim}`,
  run: async (a, ctx) => db().claim.create({ data: { brandId: ctx.brandId, claim: a.claim, value: a.value, sourceUrl: a.source_url, asOf: a.as_of } }),
});

export const listClaimsTool = defineTool({
  name: "list_claims",
  description: "The brand's claims ledger.",
  input: z.object({}),
  risk: "read",
  summarize: () => "List claims",
  run: async (_i, ctx) => ({ claims: await db().claim.findMany({ where: { brandId: ctx.brandId }, orderBy: { createdAt: "desc" } }) }),
});

export const saveLabelCheckTool = defineTool({
  name: "save_label_check",
  description: "Store a check_label result against a SKU.",
  input: z.object({ sku_id: z.string(), findings: z.array(Obj), verdict: z.enum(["PASS", "FIX REQUIRED", "BLOCKED"]) }),
  risk: "write",
  summarize: (i) => `Save label check (${i.verdict})`,
  async run(a, ctx) {
    const sku = await db().sku.findFirst({ where: { id: a.sku_id, brandId: ctx.brandId } });
    if (!sku) throw new ToolError(`SKU ${a.sku_id} not found`);
    return db().labelCheck.create({ data: { brandId: ctx.brandId, skuId: sku.id, findings: J(a.findings), verdict: a.verdict } });
  },
});

const Kpis = z.object({ revenue: z.number(), orders: z.number(), aov: z.number(), cac: z.number(), roas: z.number(), rto_pct: z.number(), cm1: z.number(), cm2: z.number(), cash: z.number() }).partial();

export const recordKpisTool = defineTool({
  name: "record_kpis",
  description: "Add KPIs or notes to a period's snapshot (e.g. 2026-12, 2026-W49 or 2026-12-03). Numbers the ops engine computed from store data (revenue, orders, CM1–CM3, RTO…) are kept: your values only fill keys it doesn't have.",
  input: z.object({ period: z.string(), kpis: Kpis.extend({ notes: z.string().max(2000).optional(), stock_alerts: z.array(z.string()).max(20).optional() }) }),
  risk: "write",
  summarize: (i) => `Record KPIs for ${i.period}`,
  async run({ period, kpis }, ctx) {
    const existing = await db().kpiSnapshot.findUnique({ where: { brandId_period: { brandId: ctx.brandId, period } } });
    const prior = (existing?.data ?? {}) as Record<string, unknown>;
    const kept = Object.keys(kpis).filter((k) => prior.source === "ops" && k in prior && k !== "notes" && k !== "stock_alerts");
    const data = J({ ...kpis, ...(prior.source === "ops" ? prior : {}), ...(kpis.notes ? { notes: kpis.notes } : {}), ...(kpis.stock_alerts ? { stock_alerts: kpis.stock_alerts } : {}) });
    await db().kpiSnapshot.upsert({ where: { brandId_period: { brandId: ctx.brandId, period } }, update: { data }, create: { brandId: ctx.brandId, period, data } });
    return { period, saved: true, ...(kept.length ? { kept_from_store_data: kept } : {}) };
  },
});

export const getKpisTool = defineTool({
  name: "get_kpis",
  description: "KPI snapshot for a period: revenue (net), orders, AOV, CM1–CM3, ad spend, ROAS, RTO %, COD share. Daily periods are YYYY-MM-DD in the brand's timezone; default is yesterday. Money in minor units.",
  input: z.object({ period: z.string().optional() }),
  risk: "read",
  summarize: (i) => `Get KPIs${i.period ? ` for ${i.period}` : ""}`,
  async run({ period }, ctx) {
    const b = await db().brand.findUniqueOrThrow({ where: { id: ctx.brandId }, select: { timezone: true, currency: true } });
    const want = period ?? localDay(new Date(ctx.now.getTime() - 86_400_000), b.timezone);
    const snap = await db().kpiSnapshot.findUnique({ where: { brandId_period: { brandId: ctx.brandId, period: want } } });
    return snap ? { period: snap.period, currency: b.currency, ...(snap.data as object) } : { period: want, note: "No KPI snapshot for this period. It is written after each store sync; connect Shopify or check the last sync." };
  },
});

/**
 * Hand-off tool: no email/WhatsApp connector exists yet, so after the founder approves, the exact message is returned
 * for them to send. One call per supplier, so the founder approves each third-party message on its own (CLAUDE rule 10).
 */
export const sendSupplierMessageTool = defineTool({
  name: "send_supplier_message",
  description: "Send one supplier one message (email or WhatsApp), e.g. a drafted RFQ. One call per supplier. Needs the founder's approval every time until autonomy is raised. Until a messaging connector is connected, the approved text is handed to the founder to send.",
  input: z.object({
    supplier: z.string().min(1).describe("Supplier id (sup_001…) or name"),
    channel: z.enum(["email", "whatsapp"]),
    rfq_id: z.string().optional().describe("The RFQ this message belongs to (from draft_rfq)"),
    text: z.string().min(1).max(5000),
  }),
  risk: "write",
  external: true,
  group: "supplier_messages",
  summarize: (i) => `${i.channel} to supplier ${i.supplier}${i.rfq_id ? ` (RFQ ${i.rfq_id})` : ""}: "${i.text.slice(0, 140)}${i.text.length > 140 ? "…" : ""}"`,
  async run(i, ctx) {
    if (i.rfq_id && !(await db().rfq.findFirst({ where: { id: i.rfq_id, brandId: ctx.brandId }, select: { id: true } }))) throw new ToolError(`RFQ ${i.rfq_id} not found`);
    return { status: "handed_off", supplier: i.supplier, channel: i.channel, rfq_id: i.rfq_id ?? null, text: i.text, note: "No messaging connector is connected, so nothing was sent automatically. The founder sends this text." };
  },
});

export const SUPPLIER_TOOLS = [searchSuppliersTool, verifyGstinTool, verifyLicenceTool, draftRfqTool, sendSupplierMessageTool];
export const BRAND_TOOLS = [getBrandTool, updateBrandTool, listSkusTool, upsertSkuTool, listBrandSuppliersTool, upsertSupplierTool, updateRfqTool, recordDecisionTool, addClaimTool, listClaimsTool, saveLabelCheckTool, recordKpisTool, getKpisTool];
