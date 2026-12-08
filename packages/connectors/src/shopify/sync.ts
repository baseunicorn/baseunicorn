/**
 * Shopify sync: products/variants → inventory → customers → orders (with lines, fulfillments, refunds).
 * Every write is an upsert on (brandId, source, externalId), so running a sync twice changes nothing.
 * Incremental = everything updated since `since` (the runner passes the last sync start minus an overlap);
 * inventory is always read in full because level changes don't move an item's updated_at.
 */
import type { Prisma } from "@prisma/client";
import { db } from "@baseunicorn/core/db";
import type { SyncCtx } from "../contract";
import { paginate, shopifyGql, updatedSince, type Gql } from "./client";
import { normaliseCustomer, normaliseInventoryItem, normaliseOrder, normaliseVariant, SOURCE } from "./normalise";
import { CUSTOMERS_QUERY, INVENTORY_QUERY, ORDERS_QUERY, VARIANTS_QUERY } from "./queries";

const J = (v: object) => v as Prisma.InputJsonValue;
type Conn<N> = { pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: N[] };
const conn = <N>(key: string) => (d: Record<string, unknown>) => d[key] as Conn<N>;

export function gqlFor(ctx: Pick<SyncCtx, "meta" | "token" | "fetch">, opts: { write?: boolean } = {}): Gql {
  return shopifyGql({ shop: String(ctx.meta.shop), token: ctx.token, apiVersion: ctx.meta.apiVersion as string | undefined, fetch: ctx.fetch, write: opts.write });
}

const key = (brandId: string, externalId: string) => ({ brandId_source_externalId: { brandId, source: SOURCE, externalId } });

export async function syncShopify(ctx: SyncCtx, since: Date | null, gql: Gql = gqlFor(ctx)) {
  const brand = await db().brand.findUniqueOrThrow({ where: { id: ctx.brandId }, select: { currency: true } });
  const currency = String(ctx.meta.currency ?? brand.currency);
  const q = updatedSince(since);

  // Products and variants
  for await (const nodes of paginate(gql, VARIANTS_QUERY, { query: q }, conn("productVariants"))) {
    for (const node of nodes) {
      const { product, variant } = normaliseVariant(node, currency);
      const p = await db().product.upsert({ where: key(ctx.brandId, product.externalId), create: { ...product, brandId: ctx.brandId, raw: J(product.raw) }, update: { ...product, raw: J(product.raw) } });
      await db().variant.upsert({ where: key(ctx.brandId, variant.externalId), create: { ...variant, brandId: ctx.brandId, productId: p.id, raw: J(variant.raw) }, update: { ...variant, productId: p.id, raw: J(variant.raw) } });
      ctx.count("variants");
    }
  }
  const variantIds = new Map((await db().variant.findMany({ where: { brandId: ctx.brandId, source: SOURCE }, select: { id: true, externalId: true } })).map((v) => [v.externalId, v.id]));

  // Inventory (full every time)
  for await (const nodes of paginate(gql, INVENTORY_QUERY, {}, conn("inventoryItems"))) {
    for (const node of nodes)
      for (const { variantExternalId, level } of normaliseInventoryItem(node, ctx.now)) {
        const variantId = variantIds.get(variantExternalId);
        if (!variantId) continue;
        await db().inventoryLevel.upsert({ where: key(ctx.brandId, level.externalId), create: { ...level, brandId: ctx.brandId, variantId, raw: J(level.raw) }, update: { ...level, variantId, raw: J(level.raw) } });
        ctx.count("inventoryLevels");
      }
  }

  // Customers (location and history only)
  for await (const nodes of paginate(gql, CUSTOMERS_QUERY, { query: q }, conn("customers"))) {
    for (const node of nodes) {
      const c = normaliseCustomer(node, currency);
      await db().customer.upsert({ where: key(ctx.brandId, c.externalId), create: { ...c, brandId: ctx.brandId, raw: J(c.raw) }, update: { ...c, raw: J(c.raw) } });
      ctx.count("customers");
    }
  }
  const customerIds = new Map((await db().customer.findMany({ where: { brandId: ctx.brandId, source: SOURCE }, select: { id: true, externalId: true } })).map((c) => [c.externalId, c.id]));

  // Orders with lines, fulfillments and refunds
  for await (const nodes of paginate(gql, ORDERS_QUERY, { query: q }, conn("orders"))) {
    for (const node of nodes) {
      await writeOrder(ctx.brandId, normaliseOrder(node), variantIds, customerIds);
      ctx.count("orders");
      if ((node as { lineItems?: { pageInfo?: { hasNextPage?: boolean } } }).lineItems?.pageInfo?.hasNextPage) ctx.count("ordersWithTruncatedLines");
    }
  }
}

export async function writeOrder(brandId: string, n: ReturnType<typeof normaliseOrder>, variantIds: Map<string, string>, customerIds: Map<string, string>) {
  const customerId = n.customerExternalId ? (customerIds.get(n.customerExternalId) ?? null) : null;
  const data = { ...n.order, customerId, raw: J(n.order.raw) };
  const order = await db().order.upsert({ where: key(brandId, n.order.externalId), create: { ...data, brandId }, update: data });
  for (const l of n.lines) {
    const { variantExternalId, ...line } = l;
    const row = { ...line, orderId: order.id, variantId: variantExternalId ? (variantIds.get(variantExternalId) ?? null) : null, raw: J(line.raw) };
    await db().orderLine.upsert({ where: key(brandId, l.externalId), create: { ...row, brandId }, update: row });
  }
  for (const s of n.shipments) {
    const row = { ...s, orderId: order.id, raw: J(s.raw) };
    // A courier cost set by another source (e.g. a shipping connector) is kept: Shopify doesn't know it.
    const { costMinor: _ignored, ...update } = row;
    void _ignored;
    await db().shipment.upsert({ where: key(brandId, s.externalId), create: { ...row, brandId }, update });
  }
  for (const r of n.returns) {
    const row = { ...r, orderId: order.id, raw: J(r.raw) };
    await db().return.upsert({ where: key(brandId, r.externalId), create: { ...row, brandId }, update: row });
  }
  return order;
}
