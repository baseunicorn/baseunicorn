/**
 * Shopify Admin GraphQL client: one POST per call, waits and retries when throttled (HTTP 429 or a THROTTLED error),
 * cursor pagination. API version from meta.apiVersion or SHOPIFY_API_VERSION (default 2026-10).
 */
import { UnknownOutcome } from "../contract";

export const DEFAULT_API_VERSION = "2026-10";
/** A write that hasn't answered by then is treated as an unknown outcome, never retried blind. */
export const WRITE_TIMEOUT_MS = 20_000;

export class ShopifyError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
  }
}

/** A shop domain we will talk to: only <name>.myshopify.com, so a crafted value can't point the token elsewhere. */
export const SHOP_RE = /^[a-z0-9][a-z0-9-]{0,60}\.myshopify\.com$/;
export function normaliseShop(raw: string) {
  const shop = raw.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  if (!SHOP_RE.test(shop)) throw new ShopifyError(`"${raw}" is not a <store>.myshopify.com domain`);
  return shop;
}

export type Gql = <T = Record<string, unknown>>(query: string, variables?: Record<string, unknown>) => Promise<T>;

/**
 * `write: true` is for mutations: a timeout, dropped connection or 5xx throws UnknownOutcome instead of retrying,
 * because the write may have been applied. 429 and THROTTLED are still retried (Shopify rejected those before acting).
 */
export function shopifyGql(opts: { shop: string; token: string; apiVersion?: string; fetch?: typeof fetch; sleep?: (ms: number) => Promise<void>; maxRetries?: number; write?: boolean; timeoutMs?: number }): Gql {
  const shop = normaliseShop(opts.shop);
  const url = `https://${shop}/admin/api/${opts.apiVersion ?? process.env.SHOPIFY_API_VERSION ?? DEFAULT_API_VERSION}/graphql.json`;
  const f = opts.fetch ?? fetch;
  const sleep = opts.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  const maxRetries = opts.maxRetries ?? 6;

  return async function gql<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      const init: RequestInit = { method: "POST", headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": opts.token }, body: JSON.stringify({ query, variables }) };
      let res: Response;
      if (opts.write) {
        try {
          res = await f(url, { ...init, signal: AbortSignal.timeout(opts.timeoutMs ?? WRITE_TIMEOUT_MS) });
        } catch (e) {
          throw new UnknownOutcome(`Shopify didn't answer (${e instanceof Error ? e.name : "error"}); the change may or may not have been made`);
        }
        if (res.status >= 500) throw new UnknownOutcome(`Shopify answered ${res.status}; the change may or may not have been made`);
      } else res = await f(url, init);
      if (res.status === 429 || res.status >= 500) {
        if (attempt >= maxRetries) throw new ShopifyError(`Shopify answered ${res.status} after ${attempt + 1} tries`, res.status);
        await sleep(Number(res.headers.get("retry-after") ?? 0) * 1000 || 1000 * 2 ** attempt);
        continue;
      }
      if (res.status === 401 || res.status === 403) throw new ShopifyError(`Shopify refused the token (${res.status}). Reconnect the store.`, res.status);
      if (!res.ok) throw new ShopifyError(`Shopify answered ${res.status}: ${(await res.text()).slice(0, 300)}`, res.status);
      const body = (await res.json()) as { data?: T; errors?: { message: string; extensions?: { code?: string } }[]; extensions?: { cost?: { throttleStatus?: { currentlyAvailable: number; restoreRate: number }; requestedQueryCost?: number } } };
      if (body.errors?.length) {
        if (body.errors.some((e) => e.extensions?.code === "THROTTLED") && attempt < maxRetries) {
          const c = body.extensions?.cost;
          const need = (c?.requestedQueryCost ?? 100) - (c?.throttleStatus?.currentlyAvailable ?? 0);
          await sleep(Math.max(1000, Math.ceil((need / (c?.throttleStatus?.restoreRate ?? 50)) * 1000)));
          continue;
        }
        throw new ShopifyError(body.errors.map((e) => e.message).join("; "));
      }
      return body.data as T;
    }
  };
}

type Page<N> = { pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: N[] };

/** Walks a connection page by page. `pick` returns the connection from a response. */
export async function* paginate<N>(gql: Gql, query: string, variables: Record<string, unknown>, pick: (data: Record<string, unknown>) => Page<N>) {
  let cursor: string | null = null;
  for (;;) {
    const page: Page<N> = pick(await gql(query, { ...variables, cursor }));
    yield page.nodes;
    if (!page.pageInfo.hasNextPage || !page.pageInfo.endCursor) return;
    cursor = page.pageInfo.endCursor;
  }
}

/** Shopify search syntax for "changed since". */
export const updatedSince = (since: Date | null) => (since ? `updated_at:>='${since.toISOString()}'` : null);
