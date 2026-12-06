import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { PageHero, SiteShell } from "@/components/page-shell";
import { TOOLS } from "@/components/free/tool-page";

export const metadata: Metadata = {
  title: "Free tools for D2C brands",
  description: "Free leak check for COD returns and payouts, a store audit for Shopify and Amazon sellers, and brand name, domain, trademark and identity tools.",
  alternates: { canonical: "/tools" },
};

export default function ToolsIndex() {
  return (
    <SiteShell>
      <PageHero kicker="Free · No login" title="Free tools for brand builders." grey="Use them today." sub="Check what you're leaking, audit your store, or name and dress a new brand." />
      <div className="wrap py-12 sm:py-20">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((t, i) => (
            <Link key={t.href} href={t.href} className="ui-card card-link group flex flex-col p-6 sm:p-7">
              <span className="kicker text-brand">{String(i + 1).padStart(2, "0")}</span>
              <span className="display mt-4 text-[22px] text-fg">{t.title}</span>
              <span className="mt-2 flex-1 text-[15px] leading-relaxed text-fg-2">{t.blurb}</span>
              <span className="mt-6 inline-flex items-center gap-1.5 text-[14px] font-semibold text-brand">Open <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" /></span>
            </Link>
          ))}
        </div>
      </div>
    </SiteShell>
  );
}
