/**
 * Shopify OAuth (authorization code grant) and the signed `state` our broker route carries.
 * The callback is trusted only if Shopify's query HMAC checks out, the state signature and expiry check out,
 * and the state's nonce matches the browser's cookie (so a link can't be replayed in someone else's browser).
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { normaliseShop } from "./client";

export const SHOPIFY_SCOPES = ["read_products", "write_products", "read_inventory", "read_locations", "read_orders", "read_customers", "read_fulfillments", "read_discounts", "write_discounts"];

export function authorizeUrl(o: { shop: string; clientId: string; scopes?: string[]; redirectUri: string; state: string }) {
  const u = new URL(`https://${normaliseShop(o.shop)}/admin/oauth/authorize`);
  u.searchParams.set("client_id", o.clientId);
  u.searchParams.set("scope", (o.scopes ?? SHOPIFY_SCOPES).join(","));
  u.searchParams.set("redirect_uri", o.redirectUri);
  u.searchParams.set("state", o.state);
  return u.toString();
}

const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** Shopify signs the callback query: HMAC-SHA256 (hex) over the other params, sorted, joined as k=v&k=v. */
export function verifyCallbackHmac(params: URLSearchParams, secret: string) {
  const hmac = params.get("hmac");
  if (!hmac) return false;
  const msg = [...params.entries()]
    .filter(([k]) => k !== "hmac" && k !== "signature")
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
  return safeEqual(createHmac("sha256", secret).update(msg).digest("hex"), hmac);
}

export async function exchangeCode(o: { shop: string; code: string; clientId: string; clientSecret: string; fetch?: typeof fetch }) {
  const res = await (o.fetch ?? fetch)(`https://${normaliseShop(o.shop)}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ client_id: o.clientId, client_secret: o.clientSecret, code: o.code }),
  });
  if (!res.ok) throw new Error(`Shopify token exchange failed (${res.status})`);
  const body = z.object({ access_token: z.string().min(1), scope: z.string().default("") }).parse(await res.json());
  return { token: body.access_token, scopes: body.scope.split(",").filter(Boolean) };
}

export const OAuthState = z.object({
  shop: z.string(),
  /** web: store the token for this brand. desktop: hand the token to the desktop app and store nothing. */
  handoff: z.enum(["web", "desktop"]),
  brandId: z.string().optional(),
  nonce: z.string(),
  exp: z.number(),
});
export type OAuthState = z.infer<typeof OAuthState>;

export const newNonce = () => randomBytes(16).toString("base64url");

export function signState(s: OAuthState, secret: string) {
  const body = Buffer.from(JSON.stringify(OAuthState.parse(s))).toString("base64url");
  return `${body}.${createHmac("sha256", secret).update(body).digest("base64url")}`;
}

export function verifyState(token: string, secret: string, now = Date.now()): OAuthState | null {
  const [body, sig] = token.split(".");
  if (!body || !sig || !safeEqual(createHmac("sha256", secret).update(body).digest("base64url"), sig)) return null;
  try {
    const s = OAuthState.parse(JSON.parse(Buffer.from(body, "base64url").toString("utf8")));
    return s.exp > now ? s : null;
  } catch {
    return null;
  }
}

/** Desktop hand-off link: the desktop app stores the token in its own database. Nothing is kept on our side. */
export function desktopHandoffUrl(o: { shop: string; token: string; scopes: string[] }) {
  const u = new URL("baseunicorn://connected");
  u.searchParams.set("connector", "shopify");
  u.searchParams.set("shop", o.shop);
  u.searchParams.set("token", o.token);
  u.searchParams.set("scopes", o.scopes.join(","));
  return u.toString();
}
