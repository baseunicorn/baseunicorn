/**
 * Shopify webhooks (CLAUDE.md rule 13): HMAC-verified against the raw body → stored in the webhook inbox and queued
 * in one transaction → 200. The queue (process_webhook) does the work, including the mandatory privacy topics
 * (customers/data_request, customers/redact, shop/redact). A re-delivery with the same X-Shopify-Webhook-Id is a no-op.
 */
import { normaliseShop, verifyWebhookHmac } from "@baseunicorn/connectors";
import { receiveWebhook } from "@baseunicorn/engine/inbox";
import { fail, json } from "@/lib/http";
import { shopifyApp } from "@/lib/oauth";
import { kickEngine } from "@/lib/engine-kick";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300; // the after-response engine drain

export async function POST(req: Request) {
  const app = shopifyApp();
  if (!app) return fail("Shopify isn't set up on this server", 503);
  const raw = Buffer.from(await req.arrayBuffer());
  if (!verifyWebhookHmac(raw, req.headers.get("x-shopify-hmac-sha256"), app.secret)) return fail("Invalid signature", 401);

  let shop: string;
  try {
    shop = normaliseShop(req.headers.get("x-shopify-shop-domain") ?? "");
  } catch {
    return fail("Missing shop", 400);
  }
  const triggered = req.headers.get("x-shopify-triggered-at");
  const at = triggered ? new Date(triggered) : null;
  const r = await receiveWebhook({
    provider: "shopify",
    deliveryId: req.headers.get("x-shopify-webhook-id") ?? req.headers.get("x-shopify-event-id"),
    topic: req.headers.get("x-shopify-topic") ?? "",
    account: shop,
    rawBody: raw,
    triggeredAt: at && !Number.isNaN(at.getTime()) ? at : null,
  });
  if (!r.duplicate) kickEngine(); // the queued receipt is processed now, after the response
  // 200 even for an unknown shop: the receipt is ignored when processed, and Shopify mustn't retry it.
  return json({ ok: true, duplicate: r.duplicate });
}
