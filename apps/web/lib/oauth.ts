/** Shared bits of the connector OAuth broker (ARCHITECTURE §10.3: the desktop app gets its token through it). */
export const NONCE_COOKIE = "bu_oauth_nonce";
export const STATE_TTL_MS = 10 * 60_000;

export function shopifyApp() {
  const clientId = process.env.SHOPIFY_API_KEY;
  const secret = process.env.SHOPIFY_API_SECRET;
  return clientId && secret ? { clientId, secret } : null;
}

/** Public origin of this app (OAuth redirect and webhook URLs must match what the Shopify app is configured with). */
export const siteOrigin = (req: Request) => (process.env.NEXT_PUBLIC_SITE_URL ?? new URL(req.url).origin).replace(/\/$/, "");
