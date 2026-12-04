import type { Metadata } from "next";
import Link from "next/link";
import { BrandForm } from "@/components/brand-form";
import { PageHero, Shell } from "@/components/page-shell";
import { StatusTag } from "@/components/status";
import { WaitlistForm } from "@/components/waitlist";

export const metadata: Metadata = {
  title: "Already selling?",
  description: "A free store audit for live consumer brands, early access to the ops agents, and a free brand kit with a label check for the product you already sell.",
};

const AUDIT = [
  "Listing quality on your store or Amazon",
  "Pricing and margin after fees, shipping and returns",
  "Label rules for your product and country, where we have a pack",
  "Returns and failed-delivery (RTO) risk",
  "Growth gaps, and what to fix first",
];

const NEXT = [
  "Connect Shopify; agents keep a synced copy of your orders, stock and customers",
  "A morning brief every day at 8 and one inbox for every approval",
  "Agents for customer support, shipping and returns, stock, finance and ads",
];

export default function BrandPage() {
  return (
    <Shell>
      <PageHero lead="Already Selling?" hl="Start Here" sub="Start with a free audit of your store. The agents that run your daily operations are in early access." />
      <div className="wrap max-w-[960px] pb-24 pt-6">
        <section className="border border-ink bg-white p-5 shadow-[6px_6px_0_0_#010101] sm:p-8" aria-labelledby="audit">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="label text-sm text-ink/40">STORE AUDIT</p>
            <StatusTag s="live" />
          </div>
          <h2 id="audit" className="mt-3 display text-[28px] sm:text-[32px] leading-[1.15] tracking-[-0.03em] text-ink">Paste your store link, see what to fix</h2>
          <div className="mt-6 grid gap-8 md:grid-cols-2">
            <div>
              <p className="label text-xs text-ink/50">THE AUDIT CHECKS</p>
              <ul className="mt-3 space-y-2.5 text-sm text-ink">
                {AUDIT.map((x) => <li key={x} className="flex gap-3"><span aria-hidden className="mt-[7px] size-1.5 shrink-0 bg-blue" />{x}</li>)}
              </ul>
            </div>
            <div>
              <p className="label text-xs text-ink/50">THEN, IN EARLY ACCESS</p>
              <ul className="mt-3 space-y-2.5 text-sm text-ink">
                {NEXT.map((x) => <li key={x} className="flex gap-3"><span aria-hidden className="mt-[7px] size-1.5 shrink-0 bg-ink" />{x}</li>)}
              </ul>
              <p className="mt-3 text-xs text-ink/60">Anything that spends money, changes a price or messages a customer waits for your approval.</p>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/audit" className="btn btn-ink">Audit my store, free →</Link>
            <span className="text-xs text-ink/60">Shopify store link or a pasted Amazon listing. No login.</span>
          </div>
          <div className="mt-8 max-w-md border-t border-line pt-6">
            <p className="mb-3 text-sm text-ink/70">For the ops agents, we&apos;re inviting live brands in small groups. Leave your email and we&apos;ll invite you.</p>
            <WaitlistForm plan="starter" currency="INR" autoFocus={false} cta="Get early access" done="You're on the early-access list. We'll email you." source="start-brand" />
          </div>
        </section>

        <section className="mt-16" aria-labelledby="kit">
          <div className="flex flex-wrap items-center gap-3">
            <StatusTag s="live" />
            <p className="label text-sm text-ink/40">AVAILABLE NOW</p>
          </div>
          <h2 id="kit" className="mt-3 display text-[28px] sm:text-[32px] leading-[1.15] tracking-[-0.03em] text-ink">A free brand kit for what you already sell</h2>
          <p className="mt-3 max-w-2xl text-sm leading-[1.6] text-ink/70">Paste your store link or a label photo. We check your label against the rules, work out your margins and failed deliveries, and build a full brand kit around your product.</p>
          <div className="mt-6 border border-line bg-white p-5 sm:p-8"><BrandForm /></div>
        </section>
      </div>
    </Shell>
  );
}
