import type { Metadata } from "next";
import Link from "next/link";
import { Faq } from "@/components/faq";
import { Banner, PageHero, SectionHead, SiteShell } from "@/components/page-shell";
import { PricingTable } from "@/components/pricing-table";
import { COUNTS } from "@/lib/site";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Free to run yourself. Cloud plans run the workflows for you: Starter ₹999 / $19, Growth ₹4,999 / $79, Scale ₹14,999 / $249 a month.",
};

const FREE = [
  "The workflow engine, every skill and pack",
  "The connectors and this web app",
  "Self-hosting with Docker on your own server",
];

const CLOUD = [
  "Runs around the clock on our servers",
  "Connections to your tools, managed for you",
  "Scheduled checks in the background, like the 8 am morning brief",
  "Backups and upgrades handled for you",
  "Team seats and more than one brand",
];

const FAQ: [string, string][] = [
  ["Do I have to leave Shopify, Zoho or Shiprocket?", "No. Your tools keep their jobs and their records. BaseUnicorn reads from them, does the work between them, and writes back only what you approve."],
  ["What can it change in my tools?", "Only what you approve: a re-attempt request, a dispute, a purchase order. After every change it reads the result back from the tool, so done means the tool confirms it."],
  ["Can I pay today?", "Not yet. Checkout opens with Cloud billing. Join the waitlist for a plan and we'll email you when it opens; nothing is charged until you pick a plan."],
  ["Is BaseUnicorn really free?", `Yes. The engine, ${COUNTS.skills} skills, the packs, the connectors and this web app are MIT licensed. Run it on your own server and pay only your AI provider. Cloud is for when you'd rather we run it.`],
  ["What counts as AI credit?", "The model usage in Cloud: Claude Haiku for bulk work, Sonnet for reasoning. Each plan includes a monthly cap, and Scale adds usage billing beyond it. Self-hosting uses your own AI key, so there are no credits."],
  ["Is the compliance output legal advice?", "No. Every finding cites its source and date, unverified rules are labelled, and a human expert signs off before you print or file."],
];

const Dot = ({ tone = "brand" }: { tone?: "brand" | "fg" }) => <span aria-hidden className={`mt-[8px] size-1.5 shrink-0 rounded-full ${tone === "brand" ? "bg-brand" : "bg-fg"}`} />;

export default function PricingPage() {
  return (
    <SiteShell>
      <PageHero kicker="Pricing" title="Free to own." grey="Pay only when we run it for you." sub="The code is open source and free. Cloud plans run it for you around the clock. Prices exclude GST." />
      <div className="wrap py-12 sm:py-16">
        <PricingTable />
        <p className="mt-6 text-[13px] text-fg-2">Rupee prices for India, US dollars elsewhere. Prices are early and may change before billing opens. Checkout is waitlist-only for now.</p>
      </div>

      <section className="bg-canvas py-16 sm:py-24" aria-labelledby="open-core">
        <div className="wrap">
          <SectionHead id="open-core" title="Why the code is free" sub="BaseUnicorn is open core: everything you need is in the open code under the MIT licence. You pay us only when you want us to run it for you." />
          <div className="mt-10 grid gap-4 lg:grid-cols-2">
            <div className="ui-card flex flex-col p-6 sm:p-8">
              <p className="kicker">Free for everyone · MIT</p>
              <ul className="mt-5 flex-1 space-y-3 text-[15px] text-fg">
                {FREE.map((x) => <li key={x} className="flex gap-3"><Dot />{x}</li>)}
              </ul>
              <Link href="/oss" className="btn btn-secondary mt-8 self-start">How to run it yourself</Link>
            </div>
            <div className="ui-card p-6 ring-1 ring-brand/30 sm:p-8">
              <p className="kicker text-brand">What Cloud adds</p>
              <ul className="mt-5 space-y-3 text-[15px] text-fg">
                {CLOUD.map((x) => <li key={x} className="flex gap-3"><Dot tone="fg" />{x}</li>)}
              </ul>
            </div>
          </div>
          <div className="mt-10">
            <Banner title="Running five or more brands?" sub="Agencies and operators: more than one brand, a partner network and custom packs." action={<a href="mailto:hello@baseunicorn.com" className="btn btn-lg btn-onbrand shrink-0 self-start lg:self-auto">Let&apos;s talk</a>} />
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-24">
        <div className="wrap"><Faq items={FAQ} /></div>
      </section>
    </SiteShell>
  );
}
