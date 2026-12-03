import type { Metadata } from "next";
import Link from "next/link";
import { Faq } from "@/components/faq";
import { Banner, PageHero, Shell } from "@/components/page-shell";
import { PricingTable } from "@/components/pricing-table";
import { TickerBand } from "@/components/ticker-band";

export const metadata: Metadata = { title: "Pricing", description: "Free to self-host. Hosted plans from ₹999/month." };

const FAQ: [string, string][] = [
  ["Is BaseUnicorn really free?", "Yes. The company package, all 106 skills, the packs, the MCP servers and this web app are MIT licensed. Self-host on your laptop or your own cloud and pay only for the AI model you use."],
  ["What do the hosted plans add?", "We run the agents 24/7, the database, the integrations and the autopilot routines for you, with backups and support. Billing opens soon; the waitlist locks in launch pricing."],
  ["What counts as AI credit?", "Model usage by your agents — Claude Haiku for bulk work, Sonnet for reasoning. Starter includes a monthly cap; Scale bills usage at cost plus a small margin."],
  ["Can I move from hosted to self-host?", "Yes. Your company, brand graph and decision log export as files. Nothing is locked in."],
  ["Is the compliance output legal advice?", "No. Every finding cites its source and date, unverified rules are labelled, and a human expert signs off before you print or file."],
];

export default function PricingPage() {
  return (
    <Shell>
      <PageHero lead="Free To Own," hl="Cheap To Rent" sub="Everything is open source. Hosted plans run it for you. Prices exclude GST." />
      <div className="wrap pb-6">
        <PricingTable />
        <div className="mt-10">
          <Banner title="Running 5+ brands?" sub="Agencies and operators: multi-brand, partner network and custom packs." action={<Link href="mailto:hello@baseunicorn.com" className="btn btn-ink shrink-0 self-start sm:self-auto">Let&apos;s Talk</Link>} />
        </div>
        <p className="mt-4 text-xs text-ink/60">Prices in rupees for India and US dollars elsewhere. Billing opens with hosted v1; join the waitlist to lock launch pricing.</p>
      </div>
      <div className="mt-16"><TickerBand /></div>
      <section className="wrap py-20 lg:py-28">
        <Faq title={<>Frequently Asked<br />Questions</>} items={FAQ} />
      </section>
    </Shell>
  );
}
