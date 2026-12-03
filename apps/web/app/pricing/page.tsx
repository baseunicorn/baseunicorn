import type { Metadata } from "next";
import Link from "next/link";
import { Faq } from "@/components/faq";
import { Banner, PageHero, Shell } from "@/components/page-shell";
import { PricingTable } from "@/components/pricing-table";
import { TickerBand } from "@/components/ticker-band";
import { COUNTS } from "@/lib/site";

export const metadata: Metadata = {
  title: "Pricing",
  description: "BaseUnicorn is open source and free to run yourself. Cloud plans run it for you 24/7: Starter ₹999 / $19, Growth ₹4,999 / $79, Scale ₹14,999 / $249 a month.",
};

const FREE = [
  "The agent engine, all 12 departments and every skill and pack",
  "Connectors and this web app",
  "The desktop app in Local mode (coming soon)",
  "Self-hosting with Docker on your own server",
];

const CLOUD = [
  "Runs 24/7, even when your laptop is closed",
  "Connectors we manage: one-click sign-in, live updates",
  "Scheduled routines in the background, like the 8 am morning brief",
  "Backups and upgrades handled for you",
  "Team seats and more than one brand",
  "Playbook updates the day they ship",
];

const FAQ: [string, string][] = [
  ["Is BaseUnicorn really free?", `Yes. The engine, ${COUNTS.agents} agents, ${COUNTS.skills} skills, the packs, the connectors and this web app are MIT licensed. Run it on your own server today, or on your laptop once the desktop app is out, and pay only your AI provider.`],
  ["Then what am I paying for?", "Running it well. Cloud keeps your agents working around the clock, manages the store and ad connections, runs scheduled work in the background, backs up your data and upgrades it for you. Nothing in the open code is held back for paying customers."],
  ["Can I pay today?", "Not yet. Checkout opens with Cloud billing. Join the waitlist for a plan and we'll email you when it opens; nothing is charged until you pick a plan."],
  ["What counts as AI credit?", "The model usage of your agents in Cloud: Claude Haiku for bulk work, Sonnet for reasoning. Each plan includes a monthly cap, and Scale adds usage billing beyond it. On the desktop app or self-host you bring your own AI key, so there are no credits."],
  ["Can I switch between Cloud, desktop and self-host?", "Yes, it's the same code in all three. The desktop app is designed to export a brand as one bundle (data and files) that imports into Cloud, and the other way round, so you're never locked in."],
  ["Is the compliance output legal advice?", "No. Every finding cites its source and date, unverified rules are labelled, and a human expert signs off before you print or file."],
];

export default function PricingPage() {
  return (
    <Shell>
      <PageHero lead="Free To Own," hl="Paid To Run" sub="The code is open source and free. Cloud plans run it for you 24/7. Prices exclude GST." />
      <div className="wrap pb-6">
        <PricingTable />
        <p className="mt-4 text-xs text-ink/60">Rupee prices for India, US dollars elsewhere. Prices are early and may change before billing opens. Checkout is waitlist-only for now.</p>

        <section className="mt-16 grid gap-4 lg:mt-24 lg:grid-cols-2" aria-labelledby="open-core">
          <div className="lg:col-span-2">
            <h2 id="open-core" className="display text-[35px] sm:text-[48px] leading-none text-ink">Why The Code Is Free</h2>
            <p className="mt-6 max-w-2xl text-base leading-[1.6] text-ink/70">BaseUnicorn is open core: everything you need is in the open code under the MIT licence. You pay us only when you want us to run it for you.</p>
          </div>
          <div className="border border-line bg-white p-5 sm:p-8">
            <p className="label text-sm text-ink/40">FREE FOR EVERYONE · MIT</p>
            <ul className="mt-5 space-y-3 text-sm text-ink">
              {FREE.map((x) => <li key={x} className="flex gap-3"><span aria-hidden className="mt-[7px] size-1.5 shrink-0 bg-blue" />{x}</li>)}
            </ul>
            <Link href="/oss" className="btn mt-8 border border-line hover:border-ink">How to run it yourself</Link>
          </div>
          <div className="border border-ink bg-white p-5 shadow-[6px_6px_0_0_#010101] sm:p-8">
            <p className="label text-sm text-ink/40">WHAT CLOUD ADDS</p>
            <ul className="mt-5 space-y-3 text-sm text-ink">
              {CLOUD.map((x) => <li key={x} className="flex gap-3"><span aria-hidden className="mt-[7px] size-1.5 shrink-0 bg-ink" />{x}</li>)}
            </ul>
          </div>
        </section>

        <div className="mt-16">
          <Banner title="Running 5+ brands?" sub="Agencies and operators: multi-brand, partner network and custom packs." action={<Link href="mailto:hello@baseunicorn.com" className="btn btn-ink shrink-0 self-start sm:self-auto">Let&apos;s Talk</Link>} />
        </div>
      </div>
      <div className="mt-16"><TickerBand /></div>
      <section className="wrap py-20 lg:py-28">
        <Faq title={<>Frequently Asked<br />Questions</>} items={FAQ} />
      </section>
    </Shell>
  );
}
