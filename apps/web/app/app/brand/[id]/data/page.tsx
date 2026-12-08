import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@baseunicorn/core/db";
import { dayRange, inventory, localDay, orders, pnl, sales } from "@baseunicorn/core/ops";
import { registry, type ToolCtx } from "@baseunicorn/core/tools";
import { Empty, money, Section, Status, Table, Tile, Tiles } from "@/components/cockpit/ui";
import { pageAccess } from "@/lib/cockpit";

export const metadata: Metadata = { title: "Data" };
export const dynamic = "force-dynamic";

type Group = { key: string; shipments: number; closed: number; rto: number; rtoPct: number | null };
type Campaign = { platform: string; campaign: string; spendMinor: number; revenueMinor: number; roas: number | null; purchases: number };

export default async function Data({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ days?: string }> }) {
  const { id } = await params;
  const days = [7, 30, 90].includes(Number((await searchParams).days)) ? Number((await searchParams).days) : 30;
  const { brand } = await pageAccess(id);
  if (!(await db().order.count({ where: { brandId: id } }))) return <Empty>No store data yet. Connect Shopify or load demo data (Connections).</Empty>;

  const now = new Date();
  const last = localDay(new Date(now.getTime() - 86_400_000), brand.timezone);
  const { from, to } = dayRange(last, days, brand.timezone);
  const ctx = { brandId: id, brand: { id, name: brand.name, currency: brand.currency, country: brand.country, category: brand.category }, content: {} as ToolCtx["content"], now };
  const [p, daily, bySku, stock, recent, ships, ads] = await Promise.all([
    pnl(id, from, to),
    sales(id, from, to, "day"),
    sales(id, from, to, "sku"),
    inventory(id, now),
    orders(id, { from, to: now, limit: 15 }),
    registry.get("query_shipments")!.run({ days }, ctx) as Promise<{ byCourier: Group[]; byPincode: Group[]; openNdrs: { order: string; courier: string; reason: string; pincode: string }[] }>,
    registry.get("query_ads")!.run({ days }, ctx) as Promise<{ campaigns: Campaign[] }>,
  ]);
  const cur = brand.currency;
  const pct = (a: number) => (p.netRevenueMinor ? `${Math.round((a / p.netRevenueMinor) * 100)}%` : "—");
  const max = Math.max(1, ...daily.rows.map((r) => r.revenueMinor));

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-3">
        <p className="label text-xs text-ink/60">{days} days to {last} · {brand.timezone}</p>
        <div className="flex gap-1">
          {[7, 30, 90].map((d) => (
            <Link key={d} href={`?days=${d}`} className={`label px-2 py-1 text-xs ${d === days ? "bg-ink text-white" : "text-ink/60 hover:text-ink"}`}>{d} days</Link>
          ))}
        </div>
      </div>

      <Section title="P&L">
        <Tiles>
          <Tile label="Net revenue" value={money(p.netRevenueMinor, cur)} hint={`${p.orders} orders · AOV ${money(p.aovMinor, cur)}`} />
          <Tile label="CM1" value={money(p.cm1Minor, cur)} hint={`${pct(p.cm1Minor)} after COGS`} />
          <Tile label="CM2" value={money(p.cm2Minor, cur)} hint={`${pct(p.cm2Minor)} after shipping, packing, fees`} />
          <Tile label="CM3" value={money(p.cm3Minor, cur)} hint={`${pct(p.cm3Minor)} after ${money(p.adSpendMinor, cur)} ads · ROAS ${p.roas ?? "—"}`} />
        </Tiles>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Table head={["Line", cur, "% of net revenue"]}>
            {[
              ["Gross sales (incl. tax)", p.grossSalesMinor],
              ["Net revenue (ex tax, after refunds, RTO = 0)", p.netRevenueMinor],
              ["− COGS", -p.cogsMinor],
              ["= CM1", p.cm1Minor],
              ["− Shipping (forward + RTO return)", -p.shippingMinor],
              ["− Packaging", -p.packagingMinor],
              ["− Payment and COD fees", -p.paymentFeesMinor],
              ["= CM2", p.cm2Minor],
              ["− Ad spend", -p.adSpendMinor],
              ["= CM3", p.cm3Minor],
            ].map(([k, v]) => (
              <tr key={k as string} className={(k as string).startsWith("=") ? "font-semibold" : ""}>
                <td>{k}</td>
                <td className="label whitespace-nowrap text-xs">{money(v as number, cur)}</td>
                <td className="label text-xs text-ink/60">{pct(Math.abs(v as number))}</td>
              </tr>
            ))}
          </Table>
          <div className="border border-line bg-white p-5">
            <p className="label text-xs uppercase text-ink/45">Net revenue by day</p>
            <div className="mt-4 flex h-40 items-end gap-[2px]" role="img" aria-label="Daily revenue">
              {daily.rows.map((r) => (
                <div key={String(r.day)} title={`${r.day}: ${money(r.revenueMinor, cur)} · ${r.orders} orders`} className="flex-1 bg-blue/80 hover:bg-blue" style={{ height: `${Math.max(2, (r.revenueMinor / max) * 100)}%` }} />
              ))}
            </div>
            <p className="mt-3 text-xs text-ink/55">RTO {p.rtoPct ?? "—"}% ({p.rtoOrders} orders) · COD {p.codSharePct ?? "—"}% of orders · {p.cancelled} cancelled</p>
            {p.notes.map((n) => <p key={n} className="mt-2 text-xs text-amber">{n}</p>)}
            {p.missingCostLines > 0 && <Link href={`/app/brand/${id}/costs`} className="label mt-1 inline-block text-xs text-ink/60 hover:text-ink">Add costs →</Link>}
          </div>
        </div>
      </Section>

      <Section title="Inventory">
        <Table head={["SKU", "On hand", `Sold (${stock.windowDays}d)`, "Per day", "Days of cover"]}>
          {stock.rows.map((r) => (
            <tr key={r.variantId}>
              <td><span className="text-ink">{r.sku}</span> <span className="text-xs text-ink/50">{r.name}</span></td>
              <td className="label text-xs">{r.available}</td>
              <td className="label text-xs">{r.unitsSold}</td>
              <td className="label text-xs">{r.velocityPerDay}</td>
              <td className={`label text-xs ${r.low ? "text-rose" : ""}`}>{r.daysOfCover ?? "∞"}{r.low ? " · reorder" : ""}</td>
            </tr>
          ))}
        </Table>
      </Section>

      <div className="grid gap-8 lg:grid-cols-2">
        <Section title="RTO by courier">
          <Table head={["Courier", "Shipments", "RTO", "RTO %"]}>
            {ships.byCourier.map((g) => (
              <tr key={g.key}><td>{g.key}</td><td className="label text-xs">{g.shipments}</td><td className="label text-xs">{g.rto}</td><td className="label text-xs">{g.rtoPct ?? "—"}%</td></tr>
            ))}
          </Table>
        </Section>
        <Section title="RTO by pincode (top)">
          <Table head={["Pincode", "Shipments", "RTO", "RTO %"]}>
            {ships.byPincode.slice(0, 8).map((g) => (
              <tr key={g.key}><td>{g.key}</td><td className="label text-xs">{g.shipments}</td><td className="label text-xs">{g.rto}</td><td className="label text-xs">{g.rtoPct ?? "—"}%</td></tr>
            ))}
          </Table>
        </Section>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <Section title="Top SKUs">
          <Table head={["SKU", "Units", "Revenue"]}>
            {bySku.rows.slice(0, 8).map((r) => (
              <tr key={String(r.sku)}><td>{r.sku}</td><td className="label text-xs">{r.units}</td><td className="label text-xs">{money(r.revenueMinor, cur)}</td></tr>
            ))}
          </Table>
        </Section>
        <Section title="Ads by campaign">
          {ads.campaigns.length === 0 ? <Empty>No ad data. Ads connectors come after v1.</Empty> : (
            <Table head={["Campaign", "Spend", "Revenue", "ROAS"]}>
              {ads.campaigns.map((c) => (
                <tr key={c.platform + c.campaign}><td>{c.campaign} <span className="label text-xs text-ink/45">{c.platform}</span></td><td className="label text-xs">{money(c.spendMinor, cur)}</td><td className="label text-xs">{money(c.revenueMinor, cur)}</td><td className="label text-xs">{c.roas ?? "—"}</td></tr>
              ))}
            </Table>
          )}
        </Section>
      </div>

      <Section title={`Recent orders (${recent.total} in period)`}>
        <Table head={["Order", "Placed", "Items", "Payment", "Total", "CM2", "Status"]}>
          {recent.orders.map((o) => (
            <tr key={o.number}>
              <td className="label text-xs">{o.number}</td>
              <td className="label whitespace-nowrap text-xs text-ink/60">{new Date(o.placedAt).toLocaleString("en-IN", { timeZone: brand.timezone, dateStyle: "short", timeStyle: "short" })}</td>
              <td className="max-w-[240px] text-xs">{o.items}</td>
              <td className="label text-xs">{o.paymentMethod}</td>
              <td className="label text-xs">{money(o.totalMinor, cur)}</td>
              <td className={`label text-xs ${o.cm2Minor < 0 ? "text-rose" : ""}`}>{money(o.cm2Minor, cur)}</td>
              <td>{o.rto ? <Status s="failed" /> : <Status s={o.status === "cancelled" ? "cancelled" : o.fulfillmentStatus === "fulfilled" ? "done" : "todo"} />}{o.rto && <span className="label ml-1 text-xs text-rose">RTO</span>}</td>
            </tr>
          ))}
        </Table>
      </Section>
    </div>
  );
}
