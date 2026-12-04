/**
 * Shopify webhooks. A verified webhook does not write data itself: it asks for an incremental sync (coalesced by
 * the job's dedupe key). So webhooks and polling run the same sync and the same derived events (see DECISIONS).
 * The mandatory privacy topics are handled here too.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "@baseunicorn/core/db";
import type { Gql } from "./client";
import { SOURCE } from "./normalise";
import { WEBHOOK_CREATE_MUTATION } from "./queries";

export const SHOPIFY_WEBHOOK_TOPICS = ["ORDERS_CREATE", "ORDERS_UPDATED", "ORDERS_CANCELLED", "FULFILLMENTS_CREATE", "FULFILLMENTS_UPDATE", "REFUNDS_CREATE", "INVENTORY_LEVELS_UPDATE", "PRODUCTS_UPDATE", "APP_UNINSTALLED"];

/** X-Shopify-Hmac-Sha256 = base64 HMAC-SHA256 of the raw body with the app's client secret. */
export function verifyWebhookHmac(rawBody: string | Buffer, header: string | null | undefined, secret: string) {
  if (!header) return false;
  const want = createHmac("sha256", secret).update(rawBody).digest();
  const got = Buffer.from(header, "base64");
  return got.length === want.length && timingSafeEqual(got, want);
}

export async function registerWebhooks(gql: Gql, url: string) {
  const errors: string[] = [];
  for (const topic of SHOPIFY_WEBHOOK_TOPICS) {
    const r = await gql<{ webhookSubscriptionCreate: { userErrors: { message: string }[] } }>(WEBHOOK_CREATE_MUTATION, { topic, url });
    // "Address for this topic has already been taken" means it's already registered: fine.
    for (const e of r.webhookSubscriptionCreate.userErrors) if (!/already been taken/i.test(e.message)) errors.push(`${topic}: ${e.message}`);
  }
  return errors;
}

export type WebhookOutcome = { status: "synced" | "revoked" | "redacted" | "noted" | "unknown_shop"; integrationId?: string };

/**
 * Handles a webhook whose HMAC was already verified. `requestSync` queues an incremental sync for the integration.
 */
export async function handleShopifyWebhook(w: { topic: string; shop: string; payload: unknown }, deps: { requestSync: (integrationId: string) => Promise<unknown> }): Promise<WebhookOutcome> {
  const integrations = await db().integration.findMany({ where: { key: "shopify", meta: { path: ["shop"], equals: w.shop } } });
  if (!integrations.length) return { status: "unknown_shop" };
  const topic = w.topic.toLowerCase();
  const out: WebhookOutcome = { status: "noted" };

  for (const i of integrations) {
    out.integrationId = i.id;
    if (topic === "app/uninstalled") {
      await db().integration.update({ where: { id: i.id }, data: { status: "revoked", ciphertext: "" } });
      out.status = "revoked";
    } else if (topic === "shop/redact") {
      // 48 h after uninstall: delete everything this shop gave us for the brand.
      await deleteShopData(i.brandId);
      await db().integration.delete({ where: { id: i.id } });
      out.status = "redacted";
    } else if (topic === "customers/redact") {
      const id = (w.payload as { customer?: { id?: number | string } })?.customer?.id;
      if (id != null) await db().customer.deleteMany({ where: { brandId: i.brandId, source: SOURCE, externalId: `gid://shopify/Customer/${id}` } });
      out.status = "redacted";
    } else if (topic === "customers/data_request") {
      // We hold no names, emails or phone numbers; the store owner answers the request from Shopify.
      out.status = "noted";
    } else if (i.status === "connected") {
      await db().syncLog.create({ data: { brandId: i.brandId, integrationId: i.id, kind: "webhook", status: "ok", counts: { [topic]: 1 }, endedAt: new Date() } });
      await deps.requestSync(i.id);
      out.status = "synced";
    }
  }
  return out;
}

export async function deleteShopData(brandId: string) {
  const where = { brandId, source: SOURCE };
  // Children first where cascades don't reach across sources.
  await db().orderLine.deleteMany({ where });
  await db().shipment.deleteMany({ where });
  await db().return.deleteMany({ where });
  await db().order.deleteMany({ where });
  await db().customer.deleteMany({ where });
  await db().inventoryLevel.deleteMany({ where });
  await db().variant.deleteMany({ where });
  await db().product.deleteMany({ where });
}
