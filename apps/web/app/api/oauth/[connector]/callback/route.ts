/**
 * Shopify redirects here after the merchant approves. Checks: Shopify's HMAC, our signed state (expiry), the
 * browser's nonce cookie, and that the shop matches. Then either:
 *   desktop → redirect to baseunicorn://connected?… with the token (nothing is stored here), or
 *   web     → store the token encrypted, register webhooks (when this runtime receives them), queue a full sync.
 */
import { NextResponse } from "next/server";
import { desktopHandoffUrl, exchangeCode, normaliseShop, registerWebhooks, saveIntegration, SHOP_QUERY, shopifyGql, verifyCallbackHmac, verifyState } from "@baseunicorn/connectors";
import { brandForManager } from "@baseunicorn/core/brand";
import { caps } from "@baseunicorn/core/runtime";
import { enqueue } from "@baseunicorn/engine/queue";
import { syncJob } from "@baseunicorn/engine/sync";
import { currentUserId } from "@/lib/auth";
import { fail } from "@/lib/http";
import { NONCE_COOKIE, shopifyApp, siteOrigin } from "@/lib/oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ connector: string }> }) {
  const { connector } = await params;
  if (connector !== "shopify") return fail("Unknown connector", 404);
  const app = shopifyApp();
  if (!app) return fail("Shopify isn't set up on this server", 503);

  const q = new URL(req.url).searchParams;
  const state = verifyState(q.get("state") ?? "", app.secret);
  const cookieNonce = req.headers.get("cookie")?.match(new RegExp(`(?:^|; )${NONCE_COOKIE}=([^;]+)`))?.[1];
  let shop = "";
  try {
    shop = normaliseShop(q.get("shop") ?? "");
  } catch {
    /* falls through to the check below */
  }
  if (!verifyCallbackHmac(q, app.secret) || !state || !cookieNonce || state.nonce !== cookieNonce || state.shop !== shop || !q.get("code"))
    return fail("This connection link is invalid or expired. Start again from BaseUnicorn.", 400);

  const { token, scopes } = await exchangeCode({ shop, code: q.get("code")!, clientId: app.clientId, clientSecret: app.secret });
  const clear = (res: NextResponse) => (res.cookies.delete({ name: NONCE_COOKIE, path: "/api/oauth" }), res);

  if (state.handoff === "desktop") return clear(NextResponse.redirect(desktopHandoffUrl({ shop, token, scopes })));

  const userId = await currentUserId();
  if (!userId || !state.brandId || !(await brandForManager(state.brandId, userId))) return fail("Sign in as the brand's owner or an admin to finish connecting", 403);

  const gql = shopifyGql({ shop, token });
  const info = await gql<{ shop: { currencyCode: string; ianaTimezone: string; name: string } }>(SHOP_QUERY);
  const integration = await saveIntegration({ brandId: state.brandId, key: "shopify", token, scopes, meta: { shop, auth: "oauth", currency: info.shop.currencyCode, timezone: info.shop.ianaTimezone, shopName: info.shop.name } });
  const origin = siteOrigin(req);
  const webhookErrors = caps().webhooks && origin.startsWith("https://") ? await registerWebhooks(gql, `${origin}/api/webhooks/shopify`) : [];
  if (webhookErrors.length) console.error("[shopify] webhook registration:", webhookErrors.join("; "));
  await enqueue(syncJob(integration.id, "full"));
  return clear(NextResponse.redirect(new URL(`/app/brand/${state.brandId}?connected=shopify`, origin)));
}
