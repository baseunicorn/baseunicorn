/**
 * pnpm shopify:connect [--brand <brandId>] [--email you@example.com]
 * Connects a Shopify store with an Admin API token (a custom app made in the store's admin), runs a full sync
 * twice to show it is idempotent, and prints the last 30 days' P&L so you can compare with Shopify's reports.
 * Needs SHOPIFY_STORE_DOMAIN, SHOPIFY_ADMIN_TOKEN and ENGINE_SECRET_KEY. Without --brand it creates a "dev" brand.
 */
import { normaliseShop, saveIntegration, SHOP_QUERY, shopifyGql } from "@baseunicorn/connectors";
import { db } from "@baseunicorn/core/db";
import { formatMinor } from "@baseunicorn/core/money";
import { dayRange, localDay, pnl } from "@baseunicorn/core/ops";
import { syncConnector } from "../src/sync";

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const need = (k: string) => process.env[k] || (console.error(`Set ${k} in .env`), process.exit(1));
const shop = normaliseShop(need("SHOPIFY_STORE_DOMAIN"));
const token = need("SHOPIFY_ADMIN_TOKEN");
need("ENGINE_SECRET_KEY");
need("DATABASE_URL");

const info = (await shopifyGql({ shop, token })<{ shop: { name: string; currencyCode: string; ianaTimezone: string; billingAddress: { countryCodeV2: string } | null } }>(SHOP_QUERY)).shop;
console.log(`Connected to ${info.name} (${shop}) · ${info.currencyCode} · ${info.ianaTimezone}`);

let brandId = arg("brand");
if (!brandId) {
  const ws = await db().workspace.upsert({ where: { id: "dev_workspace" }, create: { id: "dev_workspace", name: "Dev workspace", plan: "starter" }, update: {} });
  const email = arg("email");
  if (email) {
    const user = await db().user.upsert({ where: { email: email.toLowerCase() }, create: { email: email.toLowerCase() }, update: {} });
    await db().membership.upsert({ where: { workspaceId_userId: { workspaceId: ws.id, userId: user.id } }, create: { workspaceId: ws.id, userId: user.id, role: "owner" }, update: {} });
  }
  const id = `dev_${shop.replace(".myshopify.com", "").replace(/[^a-z0-9]/g, "_")}`;
  brandId = (await db().brand.upsert({ where: { id }, create: { id, workspaceId: ws.id, name: info.name, country: info.billingAddress?.countryCodeV2 ?? "IN", category: "supplements", currency: info.currencyCode, timezone: info.ianaTimezone, status: "active" }, update: {} })).id;
}

const integration = await saveIntegration({ brandId, key: "shopify", token, scopes: [], meta: { shop, auth: "admin_token", currency: info.currencyCode, timezone: info.ianaTimezone, shopName: info.name } });
const count = async () => Promise.all([db().order.count({ where: { brandId } }), db().variant.count({ where: { brandId } }), db().customer.count({ where: { brandId } })]);
for (const run of [1, 2]) {
  const r = await syncConnector(integration.id, "full");
  const [o, v, c] = await count();
  console.log(`Sync ${run}: ${(r.ms / 1000).toFixed(1)} s · fetched ${JSON.stringify(r.counts)} · stored ${o} orders, ${v} variants, ${c} customers · new events: ${r.events.join(", ") || "none"}`);
}
const brand = await db().brand.findUniqueOrThrow({ where: { id: brandId } });
const range = dayRange(localDay(new Date(Date.now() - 86_400_000), brand.timezone), 30, brand.timezone);
const p = await pnl(brandId, range.from, range.to);
const f = (m: number) => formatMinor(m, brand.currency);
console.log(`Last 30 days to yesterday: ${p.orders} orders (+${p.cancelled} cancelled) · gross sales ${f(p.grossSalesMinor)} · net revenue ${f(p.netRevenueMinor)} · CM1 ${f(p.cm1Minor)} · CM2 ${f(p.cm2Minor)} · RTO ${p.rtoPct ?? "—"}%`);
for (const n of p.notes) console.log(`Note: ${n}`);
console.log(`Brand id: ${brandId}`);
process.exit(0);
