import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Nubs } from "@/components/highlight";
import { PageHero, Shell } from "@/components/page-shell";
import { SignOut } from "@/components/sign-out";
import { auth, currentUserId } from "@/lib/auth";
import { CATEGORIES, COUNTRIES, categoryBySlug, countryByCode } from "@baseunicorn/core/catalog";
import { newBrand } from "./actions";
import { brandsForUser } from "@baseunicorn/core/brand";
import { db } from "@baseunicorn/core/db";

export const metadata: Metadata = { title: "My brands" };
export const dynamic = "force-dynamic";

export default async function AppHome({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const userId = await currentUserId();
  if (!userId) redirect("/login");
  const session = await auth();
  const [brands, kits] = await Promise.all([
    brandsForUser(userId),
    db().kit.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50, select: { id: true, shareSlug: true, title: true, path: true, country: true, category: true, createdAt: true } }),
  ]);
  return (
    <Shell>
      <PageHero eyebrow="Founder · Board seat" lead="The" hl="Board Room" align="left" sub={<span className="flex flex-wrap items-center gap-3"><span className="label text-sm">{session?.user?.email}</span><SignOut /></span>}>
        <Link href="/start" className="btn btn-white mt-8">New brand kit</Link>
      </PageHero>
      <div className="wrap pb-24">
        {msg && <p role="status" className="mb-6 border border-line bg-paper-2 px-4 py-3 text-sm text-ink">{msg}</p>}
        <h2 className="display text-[28px] text-ink">Companies</h2>
        <form action={newBrand} className="mt-5 grid gap-3 border border-line bg-white p-5 sm:grid-cols-[1fr_200px_240px_auto] sm:items-end">
          <label><span className="label-text">New brand</span><input name="name" required minLength={2} maxLength={80} className="field" placeholder="Brand name" /></label>
          <select name="country" className="field" aria-label="Country" defaultValue="IN">{COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.flag} {c.name}</option>)}</select>
          <select name="category" className="field" aria-label="Category" defaultValue="supplements">{CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.emoji} {c.name}</option>)}</select>
          <button className="btn btn-ink">Create</button>
        </form>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {brands.length === 0 && <li className="border border-dashed border-line p-6 text-sm text-ink/60 sm:col-span-2">No brands yet. Create one above (you can load demo data to try it), or open a kit and press <b className="text-ink">Save as my brand</b>.</li>}
          {brands.map((b) => (
            <li key={b.id} className="hatch-card">
              <Link href={`/app/brand/${b.id}`} className="hatch-face flex h-[92px] items-center gap-4 border border-line bg-white px-5">
                <span className="relative flex size-[52px] shrink-0 items-center justify-center border border-ink/60 bg-white text-xl"><Nubs />{categoryBySlug(b.category).emoji}</span>
                <span className="flex min-w-0 flex-1 flex-col gap-2">
                  <span className="truncate display text-xl text-ink">{b.name}</span>
                  <span className="flex gap-1.5"><span className="chip">{countryByCode(b.country).flag} {b.status}</span></span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <h2 className="display text-[28px] text-ink mt-16">Brand kits</h2>
        <div className="mt-5 border border-line">
          {kits.length === 0 && <p className="p-5 text-sm text-ink/60">No kits yet.</p>}
          {kits.map((k) => (
            <Link key={k.id} href={`/kit/${k.shareSlug}`} className="flex h-[60px] items-center justify-between gap-3 border-b border-line px-5 last:border-b-0 hover:bg-paper-2">
              <span className="truncate display text-[17px] text-ink">{k.title}</span>
              <span className="hidden gap-1.5 sm:flex"><span className="chip">{k.path}</span><span className="chip">{countryByCode(k.country).flag} {categoryBySlug(k.category).name}</span><span className="chip">{k.createdAt.toISOString().slice(0, 10)}</span></span>
            </Link>
          ))}
        </div>
      </div>
    </Shell>
  );
}
