import type { Metadata } from "next";
import { LeakForm } from "@/components/kit/leak-form";
import { PageHero, Shell } from "@/components/page-shell";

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
    <Shell>
      <PageHero eyebrow="Free · 30 seconds · nothing saved" lead="What Are You" hl="Leaking?" sub="Five numbers about your store. See what COD returns and slow COD payouts cost you." />
      <div className="wrap max-w-[960px] pb-20 pt-8">
        <LeakForm />
      </div>
      <section className="wrap max-w-[960px] pb-24">
        <h2 className="display mb-4 text-[26px] tracking-[-0.03em]">Questions</h2>
        <div className="border border-line bg-white">
          {FAQ.map((f) => (
            <details key={f.q} className="border-b border-line px-5 py-4 last:border-b-0">
              <summary className="cursor-pointer font-semibold">{f.q}</summary>
              <p className="mt-2 text-sm text-ink/70">{f.a}</p>
            </details>
          ))}
        </div>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }) }} />
      </section>
    </Shell>
  );
}
