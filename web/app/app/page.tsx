import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Header } from "@/components/header";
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
    db().kit.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50, select: { id: true, shareSlug: true, title: true, path: true, country: true, category: true, status: true, createdAt: true } }),
  ]);
  return (
    <>
      <Header />
      <main className="flex-1 container-x py-12 sm:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="eyebrow text-muted">The board room · {session?.user?.email} <SignOut /></div>
            <h1 className="display text-6xl mt-3">My brands</h1>
          </div>
          <Link href="/start" className="btn btn-saffron">New brand kit</Link>
        </div>
        <div className="mt-10 grid md:grid-cols-2 xl:grid-cols-3 gap-3">
          {brands.length === 0 && <div className="ledger p-6 text-muted md:col-span-2">No companies hired yet. Open a kit and press <b className="text-ink">Hire your company</b>.</div>}
          {brands.map((b) => (
            <Link key={b.id} href={`/app/brand/${b.id}`} className="rounded-2xl bg-ink text-paper p-6 hover:-translate-y-0.5 transition-transform">
              <div className="flex justify-between eyebrow text-muted-dark"><span>{countryByCode(b.country).flag} {categoryBySlug(b.category).name}</span><span className={b.status === "hired" ? "text-mint" : "text-saffron"}>{b.status}</span></div>
              <div className="display text-5xl mt-6">{b.name}</div>
              <div className="mt-4 font-mono text-xs text-muted-dark">{b._count.approvals} approvals waiting</div>
            </Link>
          ))}
        </div>
        <h2 className="display text-4xl mt-16">Brand kits</h2>
        <ul className="mt-5 divide-y divide-line border-y border-line">
          {kits.length === 0 && <li className="py-5 text-muted">No kits yet.</li>}
          {kits.map((k) => (
            <li key={k.id}>
              <Link href={`/kit/${k.shareSlug}`} className="py-4 flex flex-wrap items-center justify-between gap-2 hover:bg-paper-2 px-2 -mx-2 rounded-lg">
                <span className="font-medium">{k.title}</span>
                <span className="flex gap-1.5"><span className="chip">{k.path}</span><span className="chip">{countryByCode(k.country).flag} {categoryBySlug(k.category).name}</span><span className="chip">{k.createdAt.toISOString().slice(0, 10)}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
