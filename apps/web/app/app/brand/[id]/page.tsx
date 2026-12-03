import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { HeroFrame, Shell } from "@/components/page-shell";
import { currentUserId } from "@/lib/auth";
import { categoryBySlug, countryByCode, formatMoney } from "@baseunicorn/core/catalog";
import { brandForUser, launchApprovals } from "@baseunicorn/core/brand";
import type { CostModel } from "@baseunicorn/core/kit/costing";
import type { KitSection } from "@baseunicorn/core/schemas";

export const metadata: Metadata = { title: "Brand" };
export const dynamic = "force-dynamic";

export default async function BrandHome({ params }: { params: Promise<{ id: string }> }) {
  const userId = await currentUserId();
  if (!userId) redirect("/login");
  const { id } = await params;
  const brand = await brandForUser(id, userId);
  if (!brand) notFound();
  const country = countryByCode(brand.country);
  const sections = (brand.kit?.sections ?? []) as unknown as KitSection[];
  const cost = sections.find((s) => s.key === "costing")?.data as CostModel | undefined;
  const d2c = cost?.channels.find((c) => c.key === "d2c");
  const steps = launchApprovals({ sections });

  const brief = [
    ["Steps you approve", String(steps.length)],
    ["Modelled D2C CM2", d2c ? `${d2c.cm2Pct}% · ${formatMoney(d2c.cm2, country)}/unit` : "—"],
    ["Landed cost", cost ? formatMoney(cost.unit.landed, country) : "—"],
    ["First batch", cost ? `~${cost.firstBatch.units.toLocaleString()} units` : "—"],
  ];

  return (
    <Shell>
      <HeroFrame seed={6}>
        <div className="wrap pb-10 pt-10 sm:pt-14">
          <Link href="/app" className="label text-sm text-white/60 hover:text-white">← my brands</Link>
          <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
            <div data-quiet>
              <p className="label text-sm text-white/60">{country.flag} {country.name} · {categoryBySlug(brand.category).name} · {brand.currency}</p>
              <h1 className="display mt-3 text-[40px] sm:text-[56px] leading-none text-white">{brand.name}</h1>
            </div>
            {brand.kit && <Link href={`/kit/${brand.kit.shareSlug}`} className="btn btn-white">Open brand kit</Link>}
          </div>
        </div>
      </HeroFrame>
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
          <p className="mt-3 text-xs text-ink/60">Live revenue, RTO, cash and stock cover appear here once Shopify, Razorpay and your shipping aggregator are connected (Shopify first).</p>
        </section>
        <div className="mt-14 grid items-start gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <section>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="display text-[28px] text-ink">Steps that need your approval</h2>
              <span className="label text-xs text-ink/50">from your launch plan</span>
            </div>
            <ul className="mt-5 border border-line">
              {steps.length === 0 && <li className="p-5 text-sm text-ink/60">No approval steps in this kit&apos;s launch plan.</li>}
              {steps.map((st, i) => (
                <li key={i} className="flex items-start justify-between gap-4 border-b border-line bg-white p-5 last:border-b-0">
                  <span className="min-w-0"><span className="block text-ink">{st.task}</span><span className="label mt-1 block text-xs text-ink/50">Week {st.week} · {st.theme}</span></span>
                  <span className="chip shrink-0">{st.team}</span>
                </li>
              ))}
            </ul>
          </section>
          <aside className="min-w-0 border border-line bg-white p-6 lg:sticky lg:top-6">
            <p className="label text-xs uppercase text-ink/45">Your AI team</p>
            <h3 className="display mt-3 text-[24px] text-ink">Coming soon</h3>
            <p className="mt-3 text-sm text-ink/70">12 departments and 34 agents will run {brand.name} on our own engine. Anything irreversible (spending, messages to suppliers or customers, price changes) waits here for your approval.</p>
            <Link href="/pricing" className="btn btn-ink mt-5">Join the waitlist</Link>
          </aside>
        </div>
      </div>
    </Shell>
  );
}
