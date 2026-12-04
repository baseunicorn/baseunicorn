import Link from "next/link";
import { Suspense } from "react";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { CockpitTabs, Flash } from "@/components/cockpit/nav";
import { Poll } from "@/components/cockpit/poll";
import { categoryBySlug, countryByCode } from "@baseunicorn/core/catalog";
import { db } from "@baseunicorn/core/db";
import { pageAccess } from "@/lib/cockpit";
import { kickEngine } from "@/lib/engine-kick";

export const dynamic = "force-dynamic";
/** Server actions and the after-response engine drain run in this segment's functions. */
export const maxDuration = 300;

/** The cockpit frame: emerald band with the brand and its tabs; every screen re-renders every 3 s while visible. */
export default async function CockpitLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { brand, role } = await pageAccess(id);
  kickEngine({ minGapMs: 60_000 }); // routines and events waiting for this brand start while the founder looks
  const pending = await db().approval.count({ where: { brandId: id, status: "pending" } });
  const kit = brand.kitId ? await db().kit.findUnique({ where: { id: brand.kitId }, select: { shareSlug: true } }) : null;
  const country = countryByCode(brand.country);
  return (
    <>
      <section className="bg-blue text-white">
        <Header tone="blue" />
        <div className="wrap pt-4">
          <div className="flex flex-wrap items-end justify-between gap-4" data-quiet>
            <div>
              <Link href="/app" className="label text-xs text-white/60 hover:text-white">← my brands</Link>
              <h1 className="display mt-2 text-[32px] leading-none sm:text-[40px]">{brand.name}</h1>
              <p className="label mt-2 text-xs text-white/60">
                {country.flag} {country.name} · {categoryBySlug(brand.category).name} · {brand.currency} · {brand.timezone} · you are {role}
              </p>
            </div>
            {kit && <Link href={`/kit/${kit.shareSlug}`} className="btn btn-glass btn-sm">Brand kit</Link>}
          </div>
          <div className="mt-6">
            <CockpitTabs brandId={id} badge={pending} />
          </div>
        </div>
      </section>
      <main className="wrap flex-1 pb-24 pt-8">
        <Suspense>
          <Flash />
        </Suspense>
        {children}
      </main>
      <Poll />
      <Footer />
    </>
  );
}
