import { extractStoreFacts, hasAI } from "@baseunicorn/core/kit/ai";
import { assertPublicUrl, BlockedUrlError, publicFetch } from "@baseunicorn/core/net";
import { REPO_URL } from "@baseunicorn/core/repo";
import { rateGate } from "@/lib/free";
import { fail, json } from "@/lib/http";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 45;

const Body = z.object({ url: z.string().trim().url() });
const safeFetch = publicFetch();
const BLOCKED = /(^|\.)(amazon|flipkart|myntra|nykaa|meesho|blinkit|zeptonow|swiggy|bigbasket|walmart|ebay|etsy|noon)\./i;

const strip = (html: string) =>
  html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;|&amp;|&#\d+;/g, " ").replace(/\s+/g, " ").trim();

/** Reads the founder's own store. Marketplaces are never fetched (their terms forbid automated access). */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Paste a full URL, e.g. https://yourbrand.com/products/your-product");
  const url = new URL(parsed.data.url);
  try {
    await assertPublicUrl(url);
  } catch (e) {
    if (e instanceof BlockedUrlError) return fail("That URL can't be read");
    throw e;
  }
  if (BLOCKED.test(url.hostname))
    return fail("We don't read marketplace pages automatically (their terms don't allow it). Fill in the product details below instead.", 422, { marketplace: true });
  const limited = await rateGate("extract", req, "read store pages");
  if (limited) return fail(limited.message, 429, { retryAfter: limited.retryAfter });

  const get = async (u: string) => {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    try {
      return await safeFetch(u, { signal: ctrl.signal, headers: { "user-agent": `BaseUnicorn-BrandAudit/0.1 (+${REPO_URL})` } });
    } finally {
      clearTimeout(t);
    }
  };

  try {
    // Shopify product URLs expose <url>.js / .json publicly.
    const m = url.pathname.match(/\/products\/([^/?#]+)/);
    if (m) {
      const r = await get(`${url.origin}/products/${m[1]}.json`);
      if (r.ok) {
        const { product } = (await r.json()) as { product: { title: string; vendor: string; body_html: string; variants: { price: string; title: string }[] } };
        return json({
          source: "shopify",
          facts: {
            brandName: product.vendor ?? "",
            productName: product.title ?? "",
            description: strip(product.body_html ?? "").slice(0, 2000),
            price: Number(product.variants?.[0]?.price ?? 0) || 0,
            netQuantity: product.variants?.[0]?.title && product.variants[0].title !== "Default Title" ? product.variants[0].title : "",
            claims: [],
          },
        });
      }
    }
    const r = await get(url.toString());
    if (!r.ok) return fail(`The page answered ${r.status}. Fill in the details below instead.`, 422);
    const html = (await r.text()).slice(0, 400_000);
    const meta = (p: string) => html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${p}["'][^>]+content=["']([^"']+)`, "i"))?.[1] ?? "";
    const title = meta("og:title") || html.match(/<title>([^<]+)/i)?.[1] || "";
    const text = strip(html);
    if (hasAI()) {
      const facts = await extractStoreFacts(`URL: ${url}\nTitle: ${title}\n${text}`);
      if (facts) return json({ source: "page+ai", facts });
    }
    return json({ source: "page", facts: { brandName: meta("og:site_name"), productName: title.trim(), description: (meta("og:description") || meta("description")).slice(0, 2000), price: 0, netQuantity: "", claims: [] } });
  } catch {
    return fail("Couldn't reach that page. Fill in the details below instead.", 422);
  }
}
