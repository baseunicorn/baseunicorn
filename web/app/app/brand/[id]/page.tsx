import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ApprovalsInbox } from "@/components/approvals-inbox";
import { Header } from "@/components/header";
import { HirePanel } from "@/components/hire-panel";
import { currentUserId } from "@/lib/auth";
import { categoryBySlug, countryByCode, formatMoney } from "@/lib/catalog";
import { db } from "@/lib/db";
import type { CostModel } from "@/lib/kit/costing";
import { paperclipEnabled } from "@/lib/paperclip";
import type { KitSection } from "@/lib/schemas";

export const metadata: Metadata = { title: "Brand" };
export const dynamic = "force-dynamic";

export default async function BrandHome({ params }: { params: Promise<{ id: string }> }) {
  const userId = await currentUserId();
  if (!userId) redirect("/login");
  const { id } = await params;
  const brand = await db().brand.findUnique({ where: { id }, include: { kit: true } });
  if (!brand || brand.userId !== userId) notFound();
  const country = countryByCode(brand.country);
  const sections = (brand.kit?.sections ?? []) as unknown as KitSection[];
  const cost = sections.find((s) => s.key === "costing")?.data as CostModel | undefined;
  const d2c = cost?.channels.find((c) => c.key === "d2c");
  const pending = await db().approval.count({ where: { brandId: id, status: "pending" } });

  const brief = [
    ["Approvals waiting", String(pending)],
    ["Modelled D2C CM2", d2c ? `${d2c.cm2Pct}% · ${formatMoney(d2c.cm2, country)}/unit` : "—"],
    ["Landed cost", cost ? formatMoney(cost.unit.landed, country) : "—"],
    ["First batch", cost ? `~${cost.firstBatch.units.toLocaleString()} units` : "—"],
  ];

  return (
    <>
      <Header />
      <main className="flex-1 container-x py-12 sm:py-16">
        <Link href="/app" className="font-mono text-xs text-muted hover:text-ink">← my brands</Link>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="eyebrow text-muted">{country.flag} {country.name} · {categoryBySlug(brand.category).name} · {brand.currency}</div>
            <h1 className="display text-6xl sm:text-7xl mt-3">{brand.name}</h1>
          </div>
          {brand.kit && <Link href={`/kit/${brand.kit.shareSlug}`} className="btn btn-ghost">Open brand kit</Link>}
        </div>

        <section className="mt-10">
          <div className="eyebrow text-muted mb-3">Morning brief</div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {brief.map(([k, v]) => (
              <div key={k} className="ledger p-5"><div className="font-mono text-[0.65rem] uppercase tracking-wider text-muted">{k}</div><div className="display text-3xl mt-2">{v}</div></div>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">Live revenue, RTO, cash and stock cover appear here once Shopify, Razorpay and your shipping aggregator are connected in Paperclip.</p>
        </section>

        <div className="mt-12 grid lg:grid-cols-[1.5fr_1fr] gap-8 items-start">
          <section>
            <div className="flex items-baseline justify-between">
              <h2 className="display text-4xl">Approval inbox</h2>
              <span className="font-mono text-xs text-muted">{brand.paperclipCompanyId ? "mirrors Paperclip · 30 s" : "from your launch plan"}</span>
            </div>
            <div className="mt-5"><ApprovalsInbox brandId={brand.id} live={Boolean(brand.paperclipCompanyId)} /></div>
          </section>
          <aside className="lg:sticky lg:top-24">
            <HirePanel brandId={brand.id} brandName={brand.name} status={brand.status} companyId={brand.paperclipCompanyId} log={brand.status === "failed" ? brand.paperclipLog : null} paperclip={paperclipEnabled()} />
          </aside>
        </div>
      </main>
    </>
  );
}
