import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ApprovalsInbox } from "@/components/approvals-inbox";
import { Shell } from "@/components/page-shell";
import { PixelField } from "@/components/pixels";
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
    <Shell>
      <section className="relative isolate overflow-hidden">
        <PixelField tone="light" seed={6} className="[mask-image:linear-gradient(to_bottom,#000_30%,transparent)]" />
        <div className="wrap pb-10 pt-12">
          <Link href="/app" className="label text-sm text-ink/50 hover:text-ink">← my brands</Link>
          <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="label text-sm text-ink/50">{country.flag} {country.name} · {categoryBySlug(brand.category).name} · {brand.currency}</p>
              <h1 className="display mt-3 text-[40px] sm:text-[56px] leading-none text-ink">{brand.name}</h1>
            </div>
            {brand.kit && <Link href={`/kit/${brand.kit.shareSlug}`} className="btn border border-line bg-white hover:border-ink">Open brand kit</Link>}
          </div>
        </div>
      </section>
      <div className="wrap pb-24">
        <section>
          <h2 className="display text-[28px] text-ink">Morning brief</h2>
          <div className="mt-5 grid grid-cols-2 border-l border-t border-line lg:grid-cols-4">
            {brief.map(([k, v]) => (
              <div key={k} className="border-b border-r border-line bg-white p-5">
                <div className="label text-xs uppercase text-ink/45">{k}</div>
                <div className="display mt-3 text-[26px] sm:text-[32px] leading-none text-ink">{v}</div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-ink/60">Live revenue, RTO, cash and stock cover appear here once Shopify, Razorpay and your shipping aggregator are connected in Paperclip.</p>
        </section>
        <div className="mt-14 grid items-start gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <section>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="display text-[28px] text-ink">Approval inbox</h2>
              <span className="label text-xs text-ink/50">{brand.paperclipCompanyId ? "mirrors Paperclip · 30 s" : "from your launch plan"}</span>
            </div>
            <div className="mt-5"><ApprovalsInbox brandId={brand.id} live={Boolean(brand.paperclipCompanyId)} /></div>
          </section>
          <aside className="min-w-0 lg:sticky lg:top-6">
            <HirePanel brandId={brand.id} brandName={brand.name} status={brand.status} companyId={brand.paperclipCompanyId} log={brand.status === "failed" ? brand.paperclipLog : null} paperclip={paperclipEnabled()} />
          </aside>
        </div>
      </div>
    </Shell>
  );
}
