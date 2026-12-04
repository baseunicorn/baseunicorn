/**
 * Shopify webhooks: HMAC-verified against the raw body, then turned into a (coalesced) incremental sync.
 * Also receives the mandatory privacy topics (customers/data_request, customers/redact, shop/redact).
 */
import { handleShopifyWebhook, normaliseShop, verifyWebhookHmac } from "@baseunicorn/connectors";
import { requestSync } from "@baseunicorn/engine/sync";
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
  const topic = req.headers.get("x-shopify-topic") ?? "";
  let payload: unknown = null;
  try {
    payload = JSON.parse(raw.toString("utf8"));
  } catch {
    /* privacy topics always have JSON; others don't need the body */
  }
  const out = await handleShopifyWebhook({ topic, shop, payload }, { requestSync: (id) => requestSync(id) });
  kickEngine(); // the sync this webhook queued runs now
  // 200 even for an unknown shop, so Shopify doesn't retry a webhook we'll never act on.
  return json({ ok: true, status: out.status });
}
