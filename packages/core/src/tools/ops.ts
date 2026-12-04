/**
 * Ops tools over the normalised operating data (core/ops). Read tools return aggregates or single orders, never
 * customer lists (ARCHITECTURE §13). Money in and out is in minor units with the brand's currency alongside.
 * Shopify actions are defined here (one registry) and executed by packages/connectors through ctx.connector.
 */
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "../db";
import { formatMinor, toMinor } from "../money";
import { dayRange, inventory, localDay, orders, payoutGaps, pnl, sales } from "../ops";
import { defineTool, ToolError, type ToolCtx } from "./define";

const Period = {
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe("First day, YYYY-MM-DD in the brand's timezone"),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe("Last day (inclusive), YYYY-MM-DD"),
  days: z.number().int().min(1).max(400).optional().describe("Instead of from/to: the last N days ending yesterday (default 7)"),
};
type PeriodIn = { from?: string; to?: string; days?: number };

async function period(p: PeriodIn, ctx: ToolCtx) {
  const b = await db().brand.findUniqueOrThrow({ where: { id: ctx.brandId }, select: { timezone: true } });
  const yesterday = localDay(new Date(ctx.now.getTime() - 86_400_000), b.timezone);
  const last = p.to ?? yesterday;
  if (p.from) {
    const n = Math.round((Date.parse(last) - Date.parse(p.from)) / 86_400_000) + 1;
    if (n < 1 || n > 400) throw new ToolError("from must be on or before to, and the period at most 400 days");
    return { ...dayRange(last, n, b.timezone), label: `${p.from} to ${last}` };
  }
  const days = p.days ?? 7;
  return { ...dayRange(last, days, b.timezone), label: `${days} day(s) to ${last}` };
}

export const querySalesTool = defineTool({
  name: "query_sales",
  description: "Revenue, units and orders for a period, grouped by day, SKU or channel. Cancelled orders excluded. Money in minor units.",
  input: z.object({ ...Period, group_by: z.enum(["day", "sku", "channel"]).default("day") }),
  risk: "read",
  summarize: (i) => `Sales by ${i.group_by}`,
  async run(i, ctx) {
    const p = await period(i, ctx);
    return { period: p.label, ...(await sales(ctx.brandId, p.from, p.to, i.group_by)) };
  },
});

export const queryOrdersTool = defineTool({
  name: "query_orders",
  description: "Orders for a period with status, payment method (prepaid/COD), RTO and CM1–CM3 per order (latest first, at most 50). Look one up by number, e.g. #1042. No customer details.",
  input: z.object({ ...Period, number: z.string().optional(), status: z.enum(["open", "closed", "cancelled"]).optional(), payment_method: z.enum(["prepaid", "cod"]).optional(), rto: z.boolean().optional(), limit: z.number().int().min(1).max(50).default(20) }),
  risk: "read",
  summarize: (i) => (i.number ? `Look up order ${i.number}` : "List orders"),
  async run(i, ctx) {
    const p = i.number && !i.from && !i.days ? { from: new Date(0), to: ctx.now, label: "all time" } : await period(i, ctx);
    return { period: p.label, ...(await orders(ctx.brandId, { from: p.from, to: p.to, number: i.number, status: i.status, paymentMethod: i.payment_method, rto: i.rto, limit: i.limit })) };
  },
});

export const queryInventoryTool = defineTool({
  name: "query_inventory",
  description: "Stock on hand, sales velocity (units/day over the brand's window, default 28 days) and days of cover per variant, lowest cover first.",
  input: z.object({ low_only: z.boolean().default(false), sku: z.string().optional() }),
  risk: "read",
  summarize: (i) => (i.low_only ? "Low-cover inventory" : "Inventory and days of cover"),
  run: async (i, ctx) => inventory(ctx.brandId, ctx.now, { lowOnly: i.low_only, sku: i.sku }),
});

export const queryPnlTool = defineTool({
  name: "query_pnl",
  description: "P&L for a period: gross sales, net revenue, COGS, CM1, shipping, packaging, payment fees, CM2, ad spend, CM3, ROAS, AOV, COD share and RTO %. Money in minor units.",
  input: z.object(Period),
  risk: "read",
  summarize: () => "P&L for a period",
  async run(i, ctx) {
    const p = await period(i, ctx);
    return { period: p.label, ...(await pnl(ctx.brandId, p.from, p.to)) };
  },
});

export const queryPayoutsTool = defineTool({
  name: "query_payouts",
  description: "Payouts settled in a period with fees, the amount expected from the orders they settle, and the gap (positive = paid less than expected). Empty until a payments connector (or Shopify Payments) is synced.",
  input: z.object(Period),
  risk: "read",
  summarize: () => "Payouts and gaps",
  async run(i, ctx) {
    const p = await period(i, ctx);
    const rows = await payoutGaps(ctx.brandId, p.from, p.to);
    return { period: p.label, currency: ctx.brand.currency, payouts: rows, totalGapMinor: rows.reduce((s, r) => s + r.gapMinor, 0) };
  },
});

const PoLine = z.object({ sku: z.string().describe("Variant SKU"), quantity: z.number().int().positive(), unit_cost: z.number().nonnegative().optional().describe("Major units, e.g. 245.5; defaults to the variant's cost") });

export const draftPoTool = defineTool({
  name: "draft_po",
  description: "Draft a purchase order (supplier, SKUs, quantities, unit costs) and return its cash impact. A draft commits no money; sending it to the supplier is a separate step the founder approves. Asks first when the total is above the brand's approval threshold.",
  input: z.object({ supplier: z.string().min(1), supplier_id: z.string().optional(), lines: z.array(PoLine).min(1).max(50), expected_by: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), note: z.string().max(2000).default("") }),
  risk: "write",
  group: "purchase_orders",
  moneyOrLegal: true,
  amountMinor: (i, ctx) => i.lines.reduce((s, l) => s + (l.unit_cost != null ? toMinor(l.unit_cost, ctx.brand.currency) * l.quantity : 0), 0) || undefined,
  summarize: (i) => `Draft PO to ${i.supplier}: ${i.lines.map((l) => `${l.quantity} × ${l.sku}`).join(", ")}`,
  async run(i, ctx) {
    const cur = ctx.brand.currency;
    const variants = await db().variant.findMany({ where: { brandId: ctx.brandId, sku: { in: i.lines.map((l) => l.sku) } }, select: { id: true, sku: true, costMinor: true } });
    const bySku = new Map(variants.map((v) => [v.sku, v]));
    const lines = i.lines.map((l) => {
      const v = bySku.get(l.sku);
      const unit = l.unit_cost != null ? toMinor(l.unit_cost, cur) : v?.costMinor;
      if (unit == null) throw new ToolError(`No unit cost for ${l.sku}: pass unit_cost`);
      return { variantId: v?.id ?? null, sku: l.sku, quantity: l.quantity, unitCostMinor: unit, lineTotalMinor: unit * l.quantity };
    });
    const total = lines.reduce((s, l) => s + l.lineTotalMinor, 0);
    const po = await db().purchaseOrder.create({
      data: { brandId: ctx.brandId, supplierName: i.supplier, supplierId: i.supplier_id, lines: lines as unknown as Prisma.InputJsonValue, totalMinor: total, expectedAt: i.expected_by ? new Date(i.expected_by) : null, note: i.note, createdBy: ctx.agent ? `agent:${ctx.agent.slug}` : "founder", taskId: ctx.taskId },
    });
    return { purchase_order_id: po.id, status: po.status, currency: cur, total_minor: total, total: formatMinor(total, cur), lines, next: "Draft saved. Sending it to the supplier needs the founder's approval." };
  },
});

// ── Shopify actions (irreversible: they change the live store)

export const ShopifyUpdatePriceInput = z.object({
  variant: z.string().describe("SKU, our variant id, or the Shopify variant id"),
  price: z.number().positive().describe("New price in major units, e.g. 1299"),
  compare_at_price: z.number().positive().nullable().optional().describe("Strike-through price; null removes it"),
});
export type ShopifyUpdatePriceInput = z.infer<typeof ShopifyUpdatePriceInput>;

export const ShopifyCreateDiscountInput = z
  .object({
    code: z.string().regex(/^[A-Za-z0-9_-]{3,40}$/, "3–40 letters, digits, _ or -"),
    title: z.string().max(120).optional(),
    percent: z.number().gt(0).max(90).optional().describe("Percentage off, e.g. 10"),
    amount: z.number().positive().optional().describe("Fixed amount off the order, major units"),
    starts_at: z.string().datetime({ offset: true }).optional(),
    ends_at: z.string().datetime({ offset: true }).optional(),
    usage_limit: z.number().int().positive().optional(),
    once_per_customer: z.boolean().default(true),
    minimum_subtotal: z.number().positive().optional().describe("Minimum order subtotal, major units"),
  })
  .refine((d) => (d.percent == null) !== (d.amount == null), "Give exactly one of percent or amount");
export type ShopifyCreateDiscountInput = z.infer<typeof ShopifyCreateDiscountInput>;

const shopify = async (ctx: ToolCtx) => {
  if (!ctx.connector) throw new ToolError("Shopify actions are not available here");
  return ctx.connector("shopify");
};

export const shopifyUpdatePriceTool = defineTool({
  name: "shopify_update_price",
  description: "Change a variant's live price on Shopify. Irreversible (customers see it at once): always goes to the founder for approval first.",
  input: ShopifyUpdatePriceInput,
  risk: "irreversible",
  external: true,
  moneyOrLegal: true,
  group: "pricing",
  mcp: false,
  summarize: (i) => `Change the Shopify price of ${i.variant} to ${i.price}${i.compare_at_price ? ` (compare at ${i.compare_at_price})` : ""}`,
  run: async (i, ctx) => (await shopify(ctx)).act("update_price", i),
});

export const shopifyCreateDiscountTool = defineTool({
  name: "shopify_create_discount",
  description: "Create a live discount code on Shopify. Irreversible (customers can use it at once): always goes to the founder for approval first.",
  input: ShopifyCreateDiscountInput,
  risk: "irreversible",
  external: true,
  moneyOrLegal: true,
  group: "pricing",
  mcp: false,
  summarize: (i) => `Create Shopify discount ${i.code}: ${i.percent != null ? `${i.percent}% off` : `${i.amount} off`}${i.ends_at ? ` until ${i.ends_at.slice(0, 10)}` : ""}`,
  run: async (i, ctx) => (await shopify(ctx)).act("create_discount", i),
});

export const OPS_TOOLS = [querySalesTool, queryPayoutsTool, queryOrdersTool, queryInventoryTool, queryPnlTool, draftPoTool, shopifyUpdatePriceTool, shopifyCreateDiscountTool];
