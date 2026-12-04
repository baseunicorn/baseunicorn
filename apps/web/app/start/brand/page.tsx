import type { Metadata } from "next";
import Link from "next/link";
import { BrandForm } from "@/components/brand-form";
import { EarlyAccess } from "@/components/kit/early-access";
import { PageHero, Shell } from "@/components/page-shell";
import { StatusTag } from "@/components/status";

export const metadata: Metadata = {
  title: "Already selling?",
  description: "Early access to the daily work between Shopify, Shiprocket, Razorpay, Zoho and Meta. Plus a free leak check and store audit, live today.",
};

const FREE = [
  { href: "/leak-check", title: "Leak check", line: "What COD returns and slow COD payouts cost you. Thirty seconds." },
  { href: "/audit", title: "Store audit", line: "Listings, margin, label rules and returns risk, with a fix for each." },
];

export default function BrandPage() {
  return (
    <Shell>
      <PageHero lead="Already Selling?" hl="Start Here" sub="We're inviting live Shopify brands in small groups. Three taps tell us which tools you use, so we invite you when they're ready." />
      <div className="wrap max-w-[760px] pb-16 pt-8">
        <EarlyAccess source="start-brand" />
      </div>

      <section className="wrap max-w-[960px] pb-16" aria-labelledby="free-now">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="free-now" className="display text-[28px] tracking-[-0.03em] sm:text-[32px]">Free, today</h2>
          <StatusTag s="live" />
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {FREE.map((f) => (
            <Link key={f.href} href={f.href} className="hatch-card">
              <div className="hatch-face h-full border border-line bg-white p-6">
                <p className="display text-[24px] tracking-[-0.03em]">{f.title} →</p>
                <p className="mt-2 text-base text-ink/70">{f.line}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="wrap max-w-[960px] pb-24" aria-labelledby="kit">
        <h2 id="kit" className="display text-[28px] tracking-[-0.03em] sm:text-[32px]">A brand kit for what you already sell</h2>
        <p className="mt-3 max-w-2xl text-base leading-[1.6] text-ink/70">Paste your store link or a label photo. We check your label against the rules, work out your margins and build a kit around your product.</p>
        <div className="mt-6 border border-line bg-white p-5 sm:p-8"><BrandForm /></div>
      </section>
    </Shell>
  );
}
