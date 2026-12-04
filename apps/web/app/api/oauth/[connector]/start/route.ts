/**
 * GET /api/oauth/shopify/start?shop=<store>.myshopify.com&brandId=<id>            → connect a brand (signed in, owner/admin)
 * GET /api/oauth/shopify/start?shop=<store>.myshopify.com&handoff=desktop          → token goes to the desktop app; nothing stored
 */
import { NextResponse } from "next/server";
import { authorizeUrl, newNonce, normaliseShop, signState } from "@baseunicorn/connectors";
import { brandForManager } from "@baseunicorn/core/brand";
import { currentUserId } from "@/lib/auth";
import { fail } from "@/lib/http";
import { NONCE_COOKIE, shopifyApp, siteOrigin, STATE_TTL_MS } from "@/lib/oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ connector: string }> }) {
  const { connector } = await params;
  if (connector !== "shopify") return fail("Unknown connector", 404);
  const app = shopifyApp();
  if (!app) return fail("Shopify isn't set up on this server (SHOPIFY_API_KEY and SHOPIFY_API_SECRET).", 503);

  const q = new URL(req.url).searchParams;
  let shop: string;
  try {
    shop = normaliseShop(q.get("shop") ?? "");
  } catch {
    return fail("Enter your store's .myshopify.com address", 400);
  }
  const handoff = q.get("handoff") === "desktop" ? "desktop" : "web";
  let brandId: string | undefined;
  if (handoff === "web") {
    const userId = await currentUserId();
    if (!userId) return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(`/api/oauth/shopify/start?${q}`)}`, req.url));
    brandId = q.get("brandId") ?? undefined;
    if (!brandId || !(await brandForManager(brandId, userId))) return fail("Only the brand's owner or an admin can connect a store", 403);
  }

  const nonce = newNonce();
  const state = signState({ shop, handoff, brandId, nonce, exp: Date.now() + STATE_TTL_MS }, app.secret);
  const res = NextResponse.redirect(authorizeUrl({ shop, clientId: app.clientId, redirectUri: `${siteOrigin(req)}/api/oauth/shopify/callback`, state }));
  res.cookies.set(NONCE_COOKIE, nonce, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/api/oauth", maxAge: STATE_TTL_MS / 1000 });
  return res;
}
