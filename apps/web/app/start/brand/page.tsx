import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { BrandForm } from "@/components/brand-form";
import { EarlyAccess } from "@/components/kit/early-access";
import { PageHero, SectionHead, SiteShell } from "@/components/page-shell";
import { StatusTag } from "@/components/status";

export const metadata: Metadata = {
  title: "Already selling?",
  description: "Early access to the daily work between Shopify, Shiprocket, Razorpay, Zoho and Meta. Plus a free leak check and store audit, live today.",
};

const FREE = [
  { href: "/leak-check", title: "Leak check", line: "What cash-on-delivery returns and slow payouts cost you. Thirty seconds." },
  { href: "/audit", title: "Store audit", line: "Listings, margin, label rules and returns risk, with a fix for each." },
];

export default function BrandPage() {
  return (
    <SiteShell>
      <PageHero kicker="Already selling" title="Get early access." grey="Three taps, one email." sub="We're inviting live Shopify brands in small groups. Tell us which tools you use, so we invite you when they're ready." />
      <div className="wrap max-w-[760px] py-12 sm:py-16">
        <EarlyAccess source="start-brand" />
      </div>

      <section className="bg-canvas py-16 sm:py-20" aria-labelledby="free-now">
        <div className="wrap max-w-[960px]">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="free-now" className="display text-[30px] text-fg sm:text-[36px]">Free, today</h2>
            <StatusTag s="live" />
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {FREE.map((f) => (
              <Link key={f.href} href={f.href} className="ui-card card-link group block p-6">
                <p className="display flex items-center gap-2 text-[22px] text-fg">{f.title} <ArrowRight aria-hidden className="size-5 text-brand transition-transform group-hover:translate-x-0.5" /></p>
                <p className="mt-2 text-[15px] leading-relaxed text-fg-2">{f.line}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-24" aria-labelledby="kit">
        <div className="wrap max-w-[960px]">
          <SectionHead id="kit" title="A brand kit for what you already sell" sub="Paste your store link or a label photo. We check your label against the rules, work out your margins and build a kit around your product." />
          <div className="ui-card mt-8 p-5 sm:p-8"><BrandForm /></div>
        </div>
      </section>
    </SiteShell>
  );
}
