import type { Metadata } from "next";
import { Faq } from "@/components/faq";
import { LeakForm } from "@/components/kit/leak-form";
import { PageHero, SiteShell } from "@/components/page-shell";

export const metadata: Metadata = {
  title: "Free leak check: what COD returns and slow COD payouts cost you",
  description: "Five numbers, thirty seconds. See what COD returns (RTO) cost your D2C brand each month, what each point of RTO is worth, and how much cash waits in COD payouts. Free, no login, nothing saved.",
  alternates: { canonical: "/leak-check" },
};

const FAQ: { q: string; a: string }[] = [
  { q: "How is this worked out?", a: "Plain arithmetic on your numbers, shown under each result. A COD return costs shipping out and shipping back. Cash waiting is what's been delivered but not yet paid out by the courier. No AI is involved." },
  { q: "Where do the 'Not sure?' figures come from?", a: "The RTO figure is ClickPost's FY26 average for COD orders on its network; the payout days are the typical 7–15 day cycle. They're industry figures, not yours. Use your own when you have them." },
  { q: "Why are courier overcharges and payout gaps 'unknown'?", a: "Because we'd be guessing. They depend on your courier invoices and gateway settlements, which we can only read once those tools are connected." },
  { q: "Do you store what I type?", a: "No. It's worked out in your browser and nothing is sent to us." },
];

export default function LeakCheckPage() {
  return (
    <SiteShell>
      <PageHero kicker="Free · 30 seconds · Nothing saved" title="What is your store leaking?" grey="Find out in five numbers." sub="See what cash-on-delivery returns and slow courier payouts cost you each month." />
      <div className="wrap max-w-[960px] py-12 sm:py-16">
        <LeakForm />
      </div>
      <section className="border-t border-hair py-16 sm:py-24">
        <div className="wrap">
          <Faq items={FAQ} />
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }) }} />
        </div>
      </section>
    </SiteShell>
  );
}
