import type { Metadata } from "next";
import Link from "next/link";
import { BrandForm } from "@/components/brand-form";
import { Header } from "@/components/header";

export const metadata: Metadata = { title: "Audit your brand" };

export default function BrandPage() {
  return (
    <>
      <Header />
      <main className="flex-1 container-x py-12 sm:py-16 max-w-4xl">
        <Link href="/start" className="font-mono text-xs text-muted hover:text-ink">← back</Link>
        <div className="eyebrow text-muted mt-6">Door B · Existing brand</div>
        <h1 className="display mt-3 text-5xl sm:text-6xl">Audit your brand in a minute.</h1>
        <p className="mt-3 text-muted max-w-xl">Label compliance, pricing and margin, RTO risk, listing quality and growth gaps — then the same brand kit, built around what you already sell.</p>
        <div className="mt-10"><BrandForm /></div>
      </main>
    </>
  );
}
