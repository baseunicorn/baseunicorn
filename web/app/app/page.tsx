import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHero, Shell } from "@/components/page-shell";
import { SignOut } from "@/components/sign-out";
import { auth, currentUserId } from "@/lib/auth";
import { categoryBySlug, countryByCode } from "@/lib/catalog";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "My brands" };
export const dynamic = "force-dynamic";

export default async function AppHome() {
  const userId = await currentUserId();
  if (!userId) redirect("/login");
  const session = await auth();
  const [brands, kits] = await Promise.all([
    db().brand.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, include: { _count: { select: { approvals: { where: { status: "pending" } } } } } }),
    db().kit.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50, select: { id: true, shareSlug: true, title: true, path: true, country: true, category: true, createdAt: true } }),
  ]);
  return (
    <Shell>
      <PageHero lead="The" hl="Board Room" align="left" sub={<span className="flex flex-wrap items-center gap-3"><span className="label text-sm">{session?.user?.email}</span><SignOut /></span>}>
        <Link href="/start" className="btn btn-ink mt-8">New brand kit</Link>
      </PageHero>
      <div className="wrap pb-24">
        <h2 className="display text-[28px] text-ink">Companies</h2>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {brands.length === 0 && <li className="rounded-2xl border border-dashed border-line p-6 text-sm text-ink/60 sm:col-span-2">No companies hired yet. Open a kit and press <b className="text-ink">Hire your company</b>.</li>}
          {brands.map((b) => (
            <li key={b.id}>
              <Link href={`/app/brand/${b.id}`} className="glow-card flex h-[92px] items-center gap-4 px-5">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-gradient-to-b from-accent/25 to-accent-2/5 text-xl">{categoryBySlug(b.category).emoji}</span>
                <span className="flex min-w-0 flex-1 flex-col gap-2">
                  <span className="truncate text-[17px] font-semibold tracking-[-0.02em] text-ink">{b.name}</span>
                  <span className="label text-xs text-muted">{countryByCode(b.country).flag} {b.status} · <span className={b._count.approvals ? "text-accent-2" : ""}>{b._count.approvals} approvals waiting</span></span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <h2 className="display text-[28px] text-ink mt-16">Brand kits</h2>
        <div className="panel mt-5 overflow-hidden">
          {kits.length === 0 && <p className="p-5 text-sm text-ink/60">No kits yet.</p>}
          {kits.map((k) => (
            <Link key={k.id} href={`/kit/${k.shareSlug}`} className="flex h-[60px] items-center justify-between gap-3 border-b border-line px-5 last:border-b-0 transition-colors hover:bg-white/[0.04]">
              <span className="truncate text-[15px] font-medium text-ink">{k.title}</span>
              <span className="hidden label text-xs text-muted sm:block">{k.path} · {countryByCode(k.country).flag} {categoryBySlug(k.category).name} · {k.createdAt.toISOString().slice(0, 10)}</span>
            </Link>
          ))}
        </div>
      </div>
    </Shell>
  );
}
