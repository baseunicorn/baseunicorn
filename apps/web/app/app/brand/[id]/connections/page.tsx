import type { Metadata } from "next";
import { db } from "@baseunicorn/core/db";
import { entitlements } from "@baseunicorn/core/plans";
import { caps } from "@baseunicorn/core/runtime";
import { ago, Empty, Section, Status, Table } from "@/components/cockpit/ui";
import { canManage, pageAccess } from "@/lib/cockpit";
import { shopifyApp } from "@/lib/oauth";
import { demoData, syncNow } from "../actions";

export const metadata: Metadata = { title: "Connections" };
export const dynamic = "force-dynamic";

const LATER = [
  ["Razorpay / Stripe", "Payouts for reconciliation"],
  ["Shiprocket / ShipStation", "Shipments, NDRs and RTO straight from the courier"],
  ["Meta Ads / Google Ads", "Daily spend and ROAS by campaign"],
  ["Amazon", "Marketplace orders and fees"],
];

export default async function Connections({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { brand, role, workspace } = await pageAccess(id);
  const manage = canManage(role);
  const [shopify, logs, demoOrders] = await Promise.all([
    db().integration.findUnique({ where: { brandId_key: { brandId: id, key: "shopify" } } }),
    db().syncLog.findMany({ where: { brandId: id }, orderBy: { startedAt: "desc" }, take: 10 }),
    db().order.count({ where: { brandId: id, source: "demo" } }),
  ]);
  const ent = entitlements(workspace, { billing: caps().billing });
  const meta = (shopify?.meta ?? {}) as { shop?: string; shopName?: string; auth?: string };
  const oauth = Boolean(shopifyApp());

  return (
    <div>
      <Section title="Shopify" aside={<span className="label text-xs text-ink/50">Connectors on your plan: {ent.connectors ?? "unlimited"}</span>}>
        <div className="border border-line bg-white p-6">
          {shopify && shopify.status !== "revoked" ? (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[17px] font-semibold text-ink">{meta.shopName ?? meta.shop}</p>
                <p className="label mt-1 text-xs text-ink/55">{meta.shop} · {meta.auth === "admin_token" ? "admin token" : "app install"} · last sync {shopify.lastSyncAt ? ago(shopify.lastSyncAt) : "never"}</p>
              </div>
              <div className="flex items-center gap-3">
                <Status s={shopify.status} />
                {manage && (
                  <form action={syncNow}>
                    <input type="hidden" name="brandId" value={id} />
                    <input type="hidden" name="integrationId" value={shopify.id} />
                    <button className="btn btn-ghost btn-sm">Sync now</button>
                  </form>
                )}
              </div>
            </div>
          ) : oauth && manage ? (
            <form action="/api/oauth/shopify/start" method="get" className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <input type="hidden" name="brandId" value={id} />
              <label className="flex-1">
                <span className="label-text">Your store&apos;s Shopify address</span>
                <input name="shop" required className="field" placeholder="yourstore.myshopify.com" pattern="[a-zA-Z0-9][a-zA-Z0-9-]*(\.myshopify\.com)?" />
              </label>
              <button className="btn btn-ink">Connect Shopify</button>
            </form>
          ) : (
            <div className="text-sm text-ink/70">
              <p>{oauth ? "Ask the brand's owner or an admin to connect the store." : "This server has no Shopify app set up yet (SHOPIFY_API_KEY / SHOPIFY_API_SECRET)."}</p>
              {!oauth && <p className="mt-2">For a dev store, run <code className="bg-paper-2 px-1">pnpm shopify:connect --brand {id}</code> with an Admin API token in <code className="bg-paper-2 px-1">.env</code>.</p>}
            </div>
          )}
          <p className="mt-4 text-xs text-ink/50">We read products, stock, orders, refunds and fulfilments. We don&apos;t download customer names, emails or phone numbers. Price changes and discount codes always wait for your approval.</p>
        </div>
      </Section>

      <Section title="Demo data">
        <div className="flex flex-wrap items-center justify-between gap-4 border border-line bg-white p-6">
          <p className="max-w-xl text-sm text-ink/70">
            {demoOrders ? `${demoOrders.toLocaleString()} demo orders loaded (90 days, a sports-nutrition brand in India).` : "Try everything without a store: 90 days of orders, stock, payouts, ads, reviews and tickets for a sports-nutrition brand in India."}
            {" "}Demo rows are kept apart from store data.
          </p>
          {manage && (
            <form action={demoData}>
              <input type="hidden" name="brandId" value={id} />
              <button className="btn btn-ghost btn-sm">{demoOrders ? "Reload demo data" : "Load demo data"}</button>
            </form>
          )}
        </div>
      </Section>

      <Section title="Sync log">
        {logs.length === 0 ? <Empty>No syncs yet.</Empty> : (
          <Table head={["When", "Kind", "Fetched", "Status"]}>
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="label whitespace-nowrap text-xs">{ago(l.startedAt)}</td>
                <td className="label text-xs">{l.kind}</td>
                <td className="label text-xs text-ink/60">{Object.entries(l.counts as Record<string, number>).map(([k, v]) => `${v} ${k}`).join(" · ") || "—"}{l.error ? ` · ${l.error.slice(0, 120)}` : ""}</td>
                <td><Status s={l.status} /></td>
              </tr>
            ))}
          </Table>
        )}
      </Section>

      <Section title="Coming next">
        <ul className="grid gap-px border border-line bg-line sm:grid-cols-2">
          {LATER.map(([n, d]) => (
            <li key={n} className="bg-white p-5">
              <p className="text-ink">{n}</p>
              <p className="mt-1 text-sm text-ink/60">{d}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-ink/50">{brand.name}&apos;s agents already know these exist; until they&apos;re connected, they hand you the exact message or change to apply yourself.</p>
      </Section>
    </div>
  );
}
