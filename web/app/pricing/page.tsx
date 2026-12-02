import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { PricingTable } from "@/components/pricing-table";

export const metadata: Metadata = { title: "Pricing", description: "Free to self-host. Hosted plans from ₹999/month." };

export default function PricingPage() {
  return (
    <>
      <Header />
      <main className="flex-1 container-x py-16 sm:py-24">
        <div className="eyebrow text-muted">Pricing</div>
        <h1 className="display mt-4 text-6xl sm:text-7xl max-w-3xl text-balance">Own it for free. <em>Rent it when you&apos;re busy.</em></h1>
        <p className="mt-5 text-muted text-lg max-w-2xl">Everything is open source. Hosted plans run it for you. Billing opens soon — join the waitlist and lock in launch pricing.</p>
        <div className="mt-12"><PricingTable /></div>
        <div className="mt-16 grid md:grid-cols-3 gap-3 text-sm">
          {[
            ["What counts as AI credit?", "Model usage by your agents (Claude Haiku for bulk work, Sonnet for reasoning). Starter includes a monthly cap; Scale bills usage at cost plus a small margin."],
            ["Can I move from hosted to self-host?", "Yes. Your company package, brand graph and decisions export as files. Nothing is locked in."],
            ["Is the compliance advice legal advice?", "No. Every finding cites its source and date, and unverified rules are flagged. A human expert signs off before you print or file."],
          ].map(([q, a]) => (
            <div key={q} className="ledger p-5">
              <div className="font-semibold">{q}</div>
              <p className="mt-2 text-muted">{a}</p>
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
