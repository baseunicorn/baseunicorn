/**
 * Reads a public store politely (CLAUDE.md rule 11): marketplaces are never fetched, robots.txt is obeyed for every
 * path, we identify ourselves, and we make at most five requests (robots.txt, /products.json, the home page and, on Shopify, the two standard policy pages).
 */
import { publicFetch } from "../net";
import { REPO_URL } from "../repo";
import type { HomeSignals, Snapshot, SnapshotProduct } from "./schemas";

export const USER_AGENT = `BaseUnicorn-StoreAudit/0.1 (+${REPO_URL})`;
const UA_TOKEN = "baseunicorn-storeaudit";

/** Marketplaces whose terms forbid automated access. The founder pastes the listing instead. */
export const MARKETPLACE = /(^|\.)(amazon|amzn|flipkart|myntra|nykaa|meesho|blinkit|zeptonow|swiggy|bigbasket|jiomart|ajio|tatacliq|walmart|ebay|etsy|noon|target|bestbuy|lazada|shopee|zalando|otto)\.[a-z.]+$/i;

export class AuditUrlError extends Error {
  constructor(message: string, readonly marketplace = false) {
    super(message);
  }
}

export function normaliseStoreUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    throw new AuditUrlError("That doesn't look like a web address. Try yourbrand.com");
  }
  if (!/^https?:$/.test(url.protocol)) throw new AuditUrlError("Only http and https addresses can be audited");
  const h = url.hostname.toLowerCase();
  if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.|\[)/.test(h) || !h.includes("."))
    throw new AuditUrlError("That address can't be audited");
  if (MARKETPLACE.test(h))
    throw new AuditUrlError("We don't read marketplace pages automatically: their terms don't allow it. Paste your listing details instead.", true);
  return url;
}

/** robots.txt check for one path. Uses our own group if present, else `*`. Longest matching rule wins; Allow wins ties. */
export function robotsAllows(robots: string, path: string): boolean {
  type Rule = { allow: boolean; pattern: string };
  const groups: { agents: string[]; rules: Rule[] }[] = [];
  let current: { agents: string[]; rules: Rule[] } | null = null;
  let lastWasAgent = false;
  for (const line of robots.split(/\r?\n/)) {
    const m = line.replace(/#.*/, "").trim().match(/^([a-z-]+)\s*:\s*(.*)$/i);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const value = m[2].trim();
    if (key === "user-agent") {
      if (!current || !lastWasAgent) groups.push((current = { agents: [], rules: [] }));
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else if ((key === "allow" || key === "disallow") && current) {
      if (value) current.rules.push({ allow: key === "allow", pattern: value });
      lastWasAgent = false;
    } else lastWasAgent = false;
  }
  const ours = groups.filter((g) => g.agents.some((a) => a !== "*" && UA_TOKEN.startsWith(a)));
  const rules = (ours.length ? ours : groups.filter((g) => g.agents.includes("*"))).flatMap((g) => g.rules);
  let best: Rule | null = null;
  for (const r of rules) {
    const re = new RegExp(`^${r.pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$")}`);
    if (!re.test(path)) continue;
    if (!best || r.pattern.length > best.pattern.length || (r.pattern.length === best.pattern.length && r.allow)) best = r;
  }
  return best ? best.allow : true;
}

export const decodeEntities = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&#39;|&rsquo;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));

export const stripHtml = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&rsquo;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&#?\w+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

type ShopifyProduct = {
  title?: string;
  handle?: string;
  body_html?: string | null;
  product_type?: string;
  tags?: string[] | string;
  images?: unknown[];
  variants?: { price?: string | number; compare_at_price?: string | number | null; sku?: string | null; available?: boolean }[];
};

export function parseShopifyProducts(body: unknown): SnapshotProduct[] {
  const list = ((body ?? {}) as { products?: ShopifyProduct[] }).products;
  if (!Array.isArray(list)) return [];
  return list.map((p) => {
    const variants = p.variants ?? [];
    const prices = variants.map((v) => Number(v.price ?? 0)).filter((n) => n > 0);
    const price = prices.length ? Math.min(...prices) : 0;
    const v0 = variants.find((v) => Number(v.price ?? 0) === price) ?? variants[0];
    const cmp = Number(v0?.compare_at_price ?? 0);
    return {
      title: (p.title ?? "").trim(),
      handle: p.handle ?? "",
      text: stripHtml(p.body_html ?? ""),
      price,
      compareAt: cmp > price ? cmp : null,
      images: p.images?.length ?? 0,
      variants: variants.length,
      variantsWithoutSku: variants.filter((v) => !v.sku?.trim()).length,
      available: variants.some((v) => v.available !== false),
      productType: p.product_type ?? "",
      tags: Array.isArray(p.tags) ? p.tags : typeof p.tags === "string" ? p.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
    };
  });
}

const has = (html: string, re: RegExp) => re.test(html);
export function parseHome(html: string): HomeSignals {
  const meta = (p: string) => html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${p}["'][^>]*content=["']([^"']*)`, "i"))?.[1] ?? html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["']${p}["']`, "i"))?.[1] ?? "";
  const text = stripHtml(html).toLowerCase();
  const reviews = html.match(/(judge\.me|judgeme|yotpo|loox|stamped\.io|okendo|reviews\.io|trustpilot|junip|fera\.ai|ali-reviews|growave)/i)?.[1] ?? null;
  const links = html.match(/<a\s[^>]*href=/gi)?.length ?? 0;
  const appPixels = html.match(/webPixelsConfigList:\s*\[([\s\S]{0,20000}?)\]\s*,/)?.[1].match(/"type":"APP"/g)?.length ?? 0;
  return {
    title: decodeEntities((html.match(/<title[^>]*>([^<]*)/i)?.[1] ?? "").trim()),
    siteName: decodeEntities(meta("og:site_name").trim()),
    linksReadable: links >= 15,
    appPixels,
    metaDescription: meta("description").trim(),
    ogImage: Boolean(meta("og:image")),
    shopify: has(html, /cdn\.shopify\.com|Shopify\.theme|myshopify\.com/i),
    pixels: { meta: has(html, /connect\.facebook\.net|fbq\(|facebook-pixel|"facebook_pixel_id"/i), google: has(html, /googletagmanager\.com|gtag\(|google-analytics\.com|GTM-[A-Z0-9]+|G-[A-Z0-9]{6,}/), tiktok: has(html, /analytics\.tiktok\.com|ttq\.load/i) },
    reviewsApp: reviews ? reviews.toLowerCase() : null,
    emailCapture: has(html, /klaviyo|omnisend|mailchimp|privy|wisepops|contact\[email\]|newsletter|type=["']email["']/i),
    whatsapp: has(html, /wa\.me\/|api\.whatsapp\.com|whatsapp/i),
    cod: /cash on delivery|\bcod\b/.test(text),
    prepaidNudge: /prepaid (discount|offer|orders?)|(off|discount|cashback) on prepaid|pay online and save/.test(text),
    returnsPolicy: has(html, /\/policies\/refund|refund[- ]policy|return[s]?[- ]policy|returns? (and|&) (refunds?|exchanges?)|easy returns/i),
    shippingPolicy: has(html, /\/policies\/shipping|shipping[- ]policy|delivery[- ]policy/i),
    tracking: has(html, /track[- ]?(your[- ])?order|order[- ]tracking|\/apps\/track|shiprocket\.co\/tracking|aftership/i),
    sizeChart: /size (chart|guide)|find your size/.test(text),
    freeShippingThreshold: /free (shipping|delivery) (on|above|over)/.test(text),
  };
}

export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

async function get(fetcher: Fetcher, url: string, ms: number): Promise<Response | null> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetcher(url, { signal: ctrl.signal, redirect: "follow", headers: { "user-agent": USER_AGENT, accept: "application/json, text/html;q=0.9" } });
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

const MAX_HTML = 900_000;

/** Fetch the public snapshot of a store. Never throws for network problems: they become notes. */
export async function fetchSnapshot(rawUrl: string, fetcher: Fetcher = publicFetch()): Promise<Snapshot> {
  const url = normaliseStoreUrl(rawUrl);
  const origin = url.origin;
  const notes: string[] = [];
  const robotsRes = await get(fetcher, `${origin}/robots.txt`, 5000);
  const robots = robotsRes?.ok ? (await robotsRes.text()).slice(0, 200_000) : "";
  const allowed = (path: string) => robotsAllows(robots, path);

  const homePath = url.pathname && url.pathname !== "/" ? url.pathname : "/";
  const [productsRes, homeRes] = await Promise.all([
    allowed("/products.json") ? get(fetcher, `${origin}/products.json?limit=250`, 10_000) : Promise.resolve(null),
    allowed(homePath) ? get(fetcher, `${origin}${homePath}`, 10_000) : Promise.resolve(null),
  ]);
  if (!allowed("/products.json")) notes.push("The store's robots.txt asks bots not to read /products.json, so we didn't.");
  if (!allowed(homePath)) notes.push("The store's robots.txt asks bots not to read this page, so we didn't.");

  let products: SnapshotProduct[] = [];
  if (productsRes?.ok && (productsRes.headers.get("content-type") ?? "").includes("json")) products = parseShopifyProducts(await productsRes.json().catch(() => null));
  else if (allowed("/products.json")) notes.push("No public product feed (not a Shopify store, or the feed is turned off). Listing checks use the home page only.");

  let home: HomeSignals | null = null;
  if (homeRes?.ok) home = parseHome((await homeRes.text()).slice(0, MAX_HTML));
  else if (allowed(homePath)) notes.push(`The page didn't load${homeRes ? ` (status ${homeRes.status})` : ""}.`);

  if (!products.length && !home) throw new AuditUrlError("We couldn't read anything from that store. Check the address, or try your Shopify store's .myshopify.com address.");

  // Shopify serves its legal pages at fixed paths: check them directly instead of guessing from the page's links.
  const shopify = products.length > 0 || Boolean(home?.shopify);
  if (shopify && home) {
    const policy = async (path: string) => (allowed(path) ? ((await get(fetcher, `${origin}${path}`, 6000))?.status === 200 ? true : null) : null);
    const [refund, shipping] = await Promise.all([policy("/policies/refund-policy"), policy("/policies/shipping-policy")]);
    if (refund) home.returnsPolicy = true;
    if (shipping) home.shippingPolicy = true;
  }
  if (home && !home.linksReadable) notes.push("This page builds its menus with JavaScript, so link-based checks (tracking, WhatsApp, signup form) were skipped rather than guessed.");
  if (home && home.appPixels && !(home.pixels.meta && home.pixels.google)) notes.push(`The store loads ${home.appPixels} tracking pixel${home.appPixels === 1 ? "" : "s"} through Shopify apps; we can't see which networks, so pixel checks were skipped.`);
  const storeName = home?.siteName || home?.title.split(/[|–—:-]/)[0].trim() || url.hostname.replace(/^www\./, "");
  return { platform: shopify ? "shopify" : "website", url: origin, storeName, products, truncated: products.length >= 250, home, notes };
}

/** Pasted Amazon listing → snapshot. No network. */
export function amazonSnapshot(l: { asin?: string; title: string; bullets: string[]; description: string; price: number; mrp?: number; rating?: number; reviewCount?: number; imageCount?: number }): Snapshot {
  return {
    platform: "amazon",
    url: l.asin ? `https://www.amazon.in/dp/${encodeURIComponent(l.asin)}` : "amazon listing (pasted)",
    storeName: l.title.split(/[|,–-]/)[0].trim().slice(0, 60),
    products: [
      {
        title: l.title,
        handle: l.asin ?? "",
        text: [...l.bullets, l.description].join(" ").trim(),
        price: l.price,
        compareAt: l.mrp && l.mrp > l.price ? l.mrp : null,
        images: l.imageCount ?? 0,
        variants: 1,
        variantsWithoutSku: 0,
        available: true,
        productType: "",
        tags: [],
        bullets: l.bullets.filter((b) => b.trim()).length,
        rating: l.rating,
        reviewCount: l.reviewCount,
      },
    ],
    truncated: false,
    home: null,
    notes: ["Amazon pages are never fetched automatically; this audit uses only the details you pasted."],
  };
}
