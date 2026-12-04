/**
 * Pure: Shopify Admin GraphQL nodes → normalised rows (ARCHITECTURE §7.3). Every row keeps the node as `raw`.
 * Tested against payloads in test/fixtures/shopify.
 */
import { z } from "zod";
import { minorExponent } from "@baseunicorn/core/money";

export const SOURCE = "shopify";

/** "1199.50" → 119950 for INR; exact decimal handling, no floating point. */
export function decToMinor(amount: string | number | null | undefined, currency: string): number {
  if (amount == null || amount === "") return 0;
  const s = String(amount).trim();
  const neg = s.startsWith("-");
  const [whole, frac = ""] = s.replace(/^[-+]/, "").split(".");
  const exp = minorExponent(currency);
  const f = (frac + "0".repeat(exp)).slice(0, exp);
  const roundUp = frac.length > exp && Number(frac[exp]) >= 5;
  const n = Number(whole || "0") * 10 ** exp + Number(f || "0") + (roundUp ? 1 : 0);
  return neg ? -n : n;
}

const Money = z.object({ shopMoney: z.object({ amount: z.string(), currencyCode: z.string().optional() }) }).nullish();
const amt = (m: z.infer<typeof Money>) => m?.shopMoney.amount ?? "0";

export const VariantNode = z.object({
  id: z.string(),
  sku: z.string().nullish(),
  title: z.string().nullish(),
  price: z.string(),
  product: z.object({ id: z.string(), title: z.string(), handle: z.string().nullish(), status: z.string().nullish(), vendor: z.string().nullish(), productType: z.string().nullish() }),
  inventoryItem: z.object({ id: z.string(), tracked: z.boolean().nullish(), unitCost: z.object({ amount: z.string() }).nullish() }).nullish(),
});

export function normaliseVariant(raw: unknown, currency: string) {
  const v = VariantNode.parse(raw);
  return {
    product: { source: SOURCE, externalId: v.product.id, title: v.product.title, handle: v.product.handle ?? "", status: (v.product.status ?? "ACTIVE").toLowerCase(), vendor: v.product.vendor ?? "", productType: v.product.productType ?? "", raw: v.product },
    variant: {
      source: SOURCE,
      externalId: v.id,
      sku: v.sku ?? "",
      title: v.title ?? "",
      priceMinor: decToMinor(v.price, currency),
      costMinor: v.inventoryItem?.unitCost ? decToMinor(v.inventoryItem.unitCost.amount, currency) : null,
      inventoryItemId: v.inventoryItem?.id ?? null,
      raw: raw as object,
    },
  };
}

export const InventoryItemNode = z.object({
  id: z.string(),
  tracked: z.boolean().nullish(),
  variant: z.object({ id: z.string() }).nullish(),
  inventoryLevels: z.object({ nodes: z.array(z.object({ id: z.string().nullish(), updatedAt: z.string().nullish(), location: z.object({ id: z.string(), name: z.string() }), quantities: z.array(z.object({ name: z.string(), quantity: z.number() })) })) }),
});

/** One row per tracked item × location. Untracked items have no stock to plan, so they're skipped. */
export function normaliseInventoryItem(raw: unknown, now: Date) {
  const it = InventoryItemNode.parse(raw);
  if (it.tracked === false || !it.variant) return [];
  return it.inventoryLevels.nodes.map((l) => ({
    variantExternalId: it.variant!.id,
    level: {
      source: SOURCE,
      externalId: `${it.id}:${l.location.id}`,
      location: l.location.name,
      available: l.quantities.find((q) => q.name === "available")?.quantity ?? 0,
      at: l.updatedAt ? new Date(l.updatedAt) : now,
      raw: l as object,
    },
  }));
}

export const CustomerNode = z.object({
  id: z.string(),
  createdAt: z.string(),
  numberOfOrders: z.union([z.string(), z.number()]).nullish(),
  amountSpent: z.object({ amount: z.string() }).nullish(),
  defaultAddress: z.object({ city: z.string().nullish(), provinceCode: z.string().nullish(), countryCodeV2: z.string().nullish(), zip: z.string().nullish() }).nullish(),
});

export function normaliseCustomer(raw: unknown, currency: string) {
  const c = CustomerNode.parse(raw);
  const a = c.defaultAddress;
  return {
    source: SOURCE,
    externalId: c.id,
    city: a?.city ?? "",
    region: a?.provinceCode ?? "",
    country: a?.countryCodeV2 ?? "",
    postcode: a?.zip ?? "",
    ordersCount: Number(c.numberOfOrders ?? 0),
    totalSpentMinor: decToMinor(c.amountSpent?.amount, currency),
    firstSeenAt: new Date(c.createdAt),
    // Only the fields above are requested; raw is the same small node.
    raw: c as object,
  };
}

export const OrderNode = z.object({
  id: z.string(),
  name: z.string(),
  createdAt: z.string(),
  closedAt: z.string().nullish(),
  cancelledAt: z.string().nullish(),
  displayFinancialStatus: z.string().nullish(),
  displayFulfillmentStatus: z.string().nullish(),
  paymentGatewayNames: z.array(z.string()).default([]),
  sourceName: z.string().nullish(),
  tags: z.array(z.string()).default([]),
  currencyCode: z.string(),
  totalPriceSet: Money,
  subtotalPriceSet: Money,
  totalDiscountsSet: Money,
  totalShippingPriceSet: Money,
  totalTaxSet: Money,
  totalRefundedSet: Money,
  customer: z.object({ id: z.string() }).nullish(),
  shippingAddress: z.object({ zip: z.string().nullish() }).nullish(),
  lineItems: z.object({
    pageInfo: z.object({ hasNextPage: z.boolean() }).optional(),
    nodes: z.array(z.object({ id: z.string(), sku: z.string().nullish(), name: z.string().nullish(), quantity: z.number(), variant: z.object({ id: z.string() }).nullish(), originalUnitPriceSet: Money, totalDiscountSet: Money })),
  }),
  fulfillments: z.array(z.object({ id: z.string(), status: z.string().nullish(), displayStatus: z.string().nullish(), createdAt: z.string().nullish(), deliveredAt: z.string().nullish(), inTransitAt: z.string().nullish(), trackingInfo: z.array(z.object({ company: z.string().nullish(), number: z.string().nullish() })).default([]) })).default([]),
  refunds: z.array(z.object({ id: z.string(), createdAt: z.string(), note: z.string().nullish(), totalRefundedSet: Money, refundLineItems: z.object({ nodes: z.array(z.object({ quantity: z.number(), restockType: z.string().nullish() })) }).nullish() })).default([]),
});

/** COD when a gateway name says so ("Cash on Delivery (COD)", "cash_on_delivery", Shiprocket/GoKwik COD apps). */
export const isCod = (gateways: string[]) => gateways.some((g) => /cash[\s_-]*on[\s_-]*delivery|\bcod\b/i.test(g));
/** RTO comes from the order's tags in v1 ("RTO", "rto-delivered", "Return to origin"), which Indian 3PL apps add. */
export const isRtoTagged = (tags: string[]) => tags.some((t) => /^rto\b|\brto$|return[\s_-]*to[\s_-]*origin/i.test(t.trim()));

const SHIPMENT_STATUS: Record<string, string> = {
  DELIVERED: "delivered",
  IN_TRANSIT: "in_transit",
  OUT_FOR_DELIVERY: "in_transit",
  CONFIRMED: "in_transit",
  READY_FOR_PICKUP: "in_transit",
  PICKED_UP: "in_transit",
  LABEL_PRINTED: "pending",
  LABEL_PURCHASED: "pending",
  MARKED_AS_FULFILLED: "in_transit",
  FULFILLED: "in_transit",
  ATTEMPTED_DELIVERY: "failed",
  DELIVERY_FAILED: "failed",
  FAILURE: "failed",
  CANCELED: "cancelled",
  NOT_DELIVERED: "failed",
};

const CHANNEL: Record<string, string> = { web: "online_store", pos: "pos", shopify_draft_order: "draft_order", iphone: "mobile", android: "mobile" };

export function normaliseOrder(raw: unknown) {
  const o = OrderNode.parse(raw);
  const cur = o.currencyCode;
  const m = (x: z.infer<typeof Money>) => decToMinor(amt(x), cur);
  const rto = isRtoTagged(o.tags);
  const status = o.cancelledAt ? "cancelled" : o.closedAt ? "closed" : "open";
  return {
    order: {
      source: SOURCE,
      externalId: o.id,
      number: o.name,
      status,
      financialStatus: (o.displayFinancialStatus ?? "").toLowerCase(),
      fulfillmentStatus: (o.displayFulfillmentStatus ?? "").toLowerCase(),
      paymentMethod: isCod(o.paymentGatewayNames) ? ("cod" as const) : ("prepaid" as const),
      currency: cur,
      subtotalMinor: m(o.subtotalPriceSet),
      totalMinor: m(o.totalPriceSet),
      discountMinor: m(o.totalDiscountsSet),
      shippingMinor: m(o.totalShippingPriceSet),
      taxMinor: m(o.totalTaxSet),
      refundedMinor: m(o.totalRefundedSet),
      channel: CHANNEL[(o.sourceName ?? "web").toLowerCase()] ?? (o.sourceName ?? "web").toLowerCase(),
      postcode: o.shippingAddress?.zip ?? "",
      tags: o.tags,
      placedAt: new Date(o.createdAt),
      cancelledAt: o.cancelledAt ? new Date(o.cancelledAt) : null,
      raw: raw as object,
    },
    customerExternalId: o.customer?.id ?? null,
    linesTruncated: Boolean(o.lineItems.pageInfo?.hasNextPage),
    lines: o.lineItems.nodes.map((l) => ({
      source: SOURCE,
      externalId: l.id,
      variantExternalId: l.variant?.id ?? null,
      sku: l.sku ?? "",
      title: l.name ?? "",
      quantity: l.quantity,
      priceMinor: m(l.originalUnitPriceSet),
      discountMinor: m(l.totalDiscountSet),
      raw: l as object,
    })),
    shipments: o.fulfillments.map((f) => {
      const display = (f.displayStatus ?? f.status ?? "").toUpperCase();
      const s = rto ? "rto" : (SHIPMENT_STATUS[display] ?? (f.status === "CANCELLED" ? "cancelled" : "in_transit"));
      return {
        source: SOURCE,
        externalId: f.id,
        courier: f.trackingInfo[0]?.company ?? "",
        awb: f.trackingInfo[0]?.number ?? "",
        status: s,
        ndrReason: display === "ATTEMPTED_DELIVERY" || display === "DELIVERY_FAILED" || display === "NOT_DELIVERED" ? display.toLowerCase() : null,
        rto,
        costMinor: null,
        shippedAt: f.inTransitAt ? new Date(f.inTransitAt) : f.createdAt ? new Date(f.createdAt) : null,
        deliveredAt: f.deliveredAt ? new Date(f.deliveredAt) : null,
        raw: f as object,
      };
    }),
    returns: o.refunds.map((r) => {
      const items = r.refundLineItems?.nodes ?? [];
      return {
        source: SOURCE,
        externalId: r.id,
        amountMinor: m(r.totalRefundedSet),
        quantity: items.reduce((s, i) => s + i.quantity, 0),
        restocked: items.filter((i) => i.restockType && i.restockType !== "NO_RESTOCK").reduce((s, i) => s + i.quantity, 0),
        reason: r.note ?? "",
        returnedAt: new Date(r.createdAt),
        raw: r as object,
      };
    }),
  };
}
export type NormalisedOrder = ReturnType<typeof normaliseOrder>;
