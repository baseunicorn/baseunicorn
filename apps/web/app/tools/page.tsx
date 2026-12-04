import type { Metadata } from "next";
import Link from "next/link";
import { PageHero, Shell } from "@/components/page-shell";
import { TOOLS } from "@/components/free/tool-page";

export const metadata: Metadata = {
  title: "Free tools for consumer brands",
  description: "Free brand name generator, domain checker, trademark knockout search, brand identity generator and a store audit for Shopify and Amazon sellers.",
  alternates: { canonical: "/tools" },
};

export default function ToolsIndex() {
  return (
    <Shell>
      <PageHero lead="Free Tools For" hl="Brand Builders" sub="Name it, check it, dress it, and audit your store. No login, results you can share." />
      <div className="wrap pb-24 pt-6">
        <div className="grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((t, i) => (
            <Link key={t.href} href={t.href} className="flex flex-col bg-white p-6 hover:bg-paper-2">
              <span className="label text-xs text-ink/40">{String(i + 1).padStart(2, "0")}</span>
              <span className="display mt-3 text-[22px] text-ink">{t.title}</span>
              <span className="mt-2 text-sm text-muted">{t.blurb}</span>
              <span className="mt-4 text-sm font-semibold">Open →</span>
            </Link>
          ))}
        </div>
      </div>
    </Shell>
  );
}
