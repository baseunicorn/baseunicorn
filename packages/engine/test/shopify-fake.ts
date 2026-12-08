/** A fake Shopify Admin GraphQL endpoint serving the fixture store, with pagination and updated_at filtering. */
import { readFileSync } from "node:fs";

type Node = Record<string, unknown> & { id: string; updatedAt?: string };
export type FakeState = { variants: Node[]; inventory: Node[]; customers: Node[]; orders: Node[] };
const fixture = (f: string) => JSON.parse(readFileSync(new URL(`../../connectors/test/fixtures/shopify/${f}`, import.meta.url), "utf8"));

export const storeState = (): FakeState => {
  const s = fixture("store.json");
  return { variants: s.variants, inventory: s.inventory, customers: s.customers, orders: s.orders };
};

/** The later state: #1003 delivered, new order #1006, chocolate stock down to 1. */
export function applyUpdate(s: FakeState): FakeState {
  const u = fixture("update.json") as { orders: Node[]; inventory_changes: Record<string, number> };
  const orders = [...s.orders.filter((o) => !u.orders.some((x) => x.id === o.id)), ...u.orders];
  const inventory = s.inventory.map((it) => {
    const q = u.inventory_changes[it.id];
    if (q == null) return it;
    const levels = (it.inventoryLevels as { nodes: { quantities: { name: string; quantity: number }[] }[] }).nodes.map((l) => ({ ...l, quantities: [{ name: "available", quantity: q }] }));
    return { ...it, inventoryLevels: { nodes: levels } };
  });
  return { ...s, orders, inventory };
}

const KEY: Record<string, [keyof FakeState, string]> = { Variants: ["variants", "productVariants"], Inventory: ["inventory", "inventoryItems"], Customers: ["customers", "customers"], Orders: ["orders", "orders"] };

/** Writes are remembered so read-backs (VariantPrice, DiscountNode) return what was written; `opts.ignoreWrites` simulates a lost write. */
export function fakeShopify(get: () => FakeState, pageSize = 2, opts: { ignoreWrites?: boolean } = {}) {
  const calls: { op: string; variables: Record<string, unknown> }[] = [];
  const prices = new Map<string, string>();
  const discounts = new Map<string, string>();
  const f = async (_url: string | URL | Request, init?: RequestInit) => {
    const { query, variables = {} } = JSON.parse(String(init?.body));
    const op = /(?:query|mutation)\s+(\w+)/.exec(query)?.[1] ?? "";
    calls.push({ op, variables });
    if (op === "UpdatePrice") {
      const vs = variables.variants as { id: string; price: string }[];
      if (!opts.ignoreWrites) for (const v of vs) prices.set(v.id, v.price);
      return Response.json({ data: { productVariantsBulkUpdate: { productVariants: vs.map((v) => ({ id: v.id, price: v.price })), userErrors: [] } } });
    }
    if (op === "VariantPrice") return Response.json({ data: { productVariant: { id: variables.id, price: prices.get(String(variables.id)) ?? "0.00", compareAtPrice: null } } });
    if (op === "CreateDiscount") {
      const id = `gid://shopify/DiscountCodeNode/${discounts.size + 1}`;
      if (!opts.ignoreWrites) discounts.set(id, String((variables.discount as { code: string }).code));
      return Response.json({ data: { discountCodeBasicCreate: { codeDiscountNode: { id }, userErrors: [] } } });
    }
    if (op === "DiscountNode") {
      const code = discounts.get(String(variables.id));
      return Response.json({ data: { codeDiscountNode: code ? { id: variables.id, codeDiscount: { status: "ACTIVE", codes: { nodes: [{ code }] } } } : null } });
    }
    if (op === "Hook") return Response.json({ data: { webhookSubscriptionCreate: { webhookSubscription: { id: "w" }, userErrors: [] } } });
    const [stateKey, field] = KEY[op] ?? [];
    if (!stateKey) return Response.json({ errors: [{ message: `fake: unknown op ${op}` }] });
    const since = /updated_at:>='([^']+)'/.exec(String(variables.query ?? ""))?.[1];
    const all = get()[stateKey].filter((n) => !since || !n.updatedAt || n.updatedAt >= since);
    const start = Number(variables.cursor ?? 0);
    const nodes = all.slice(start, start + pageSize);
    const next = start + pageSize < all.length;
    return Response.json({ data: { [field]: { pageInfo: { hasNextPage: next, endCursor: next ? String(start + pageSize) : null }, nodes } } });
  };
  return { fetch: f as unknown as typeof fetch, calls };
}
