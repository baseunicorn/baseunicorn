import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Faq as Questions } from "../faq";
import { Banner, PageHero, SiteShell } from "../page-shell";
import { FunnelLink } from "./funnel";

export const TOOLS = [
  { href: "/leak-check", kind: "leak", title: "Leak check", blurb: "Five numbers. See what COD returns and slow COD payouts cost your store each month." },
  { href: "/tools/brand-name-generator", kind: "names", title: "Brand name generator", blurb: "12 original names for your product, screened for claim words, length and clashes with known brands." },
  { href: "/tools/domain-name-checker", kind: "domain", title: "Domain name checker", blurb: "Live .com, country and alternate domain checks from the registries' own data." },
  { href: "/tools/trademark-check-india", kind: "trademark", title: "Trademark check (India)", blurb: "Knockout search: similarity to known brands plus direct links to IP India, USPTO, EUIPO and WIPO." },
  { href: "/tools/brand-identity-generator", kind: "identity", title: "Brand identity generator", blurb: "Accessible colour palettes, free font pairs, a wordmark, monogram and a one-page brand sheet." },
  { href: "/audit", kind: "audit", title: "Store audit", blurb: "Paste your Shopify store or Amazon listing. Get listing, margin, label, returns and growth gaps in a minute." },
] as const;

export type Faq = { q: string; a: string };

/** SEO tool page: warm header, the form in a card, how it works, questions, other tools. */
export function ToolPage({ hero, form, how, faq, current, children }: { hero: { kicker: string; title: string; grey?: string; sub: string }; form: React.ReactNode; how: string[]; faq: Faq[]; current: string; children?: React.ReactNode }) {
  return (
    <SiteShell>
      <PageHero {...hero} />
      <div className="wrap grid gap-6 py-12 sm:py-16 lg:grid-cols-12 lg:gap-10">
        <div className="ui-card p-5 sm:p-8 lg:col-span-8">{form}</div>
        <aside className="self-start lg:sticky lg:top-24 lg:col-span-4">
          <p className="kicker">How it works</p>
          <ol className="mt-4 divide-y divide-hair border-y border-hair">
            {how.map((x, i) => (
              <li key={x} className="flex gap-4 py-4 text-[15px] leading-relaxed text-fg">
                <span className="kicker w-5 shrink-0 pt-0.5 text-brand">{String(i + 1).padStart(2, "0")}</span>
                <span>{x}</span>
              </li>
            ))}
          </ol>
        </aside>
      </div>
      {children}
      <section className="border-t border-hair py-16 sm:py-24">
        <div className="wrap">
          <Questions items={faq} />
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }) }} />
        </div>
      </section>
      <section className="bg-canvas py-16 sm:py-24">
        <div className="wrap">
          <h2 className="display text-[30px] text-fg sm:text-[40px]">More free tools</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TOOLS.filter((t) => t.href !== current).map((t) => (
              <Link key={t.href} href={t.href} className="ui-card card-link group flex flex-col p-6">
                <span className="display text-[20px] text-fg">{t.title}</span>
                <span className="mt-2 flex-1 text-[15px] leading-relaxed text-fg-2">{t.blurb}</span>
                <span className="mt-5 inline-flex items-center gap-1.5 text-[14px] font-semibold text-brand">Open <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </SiteShell>
  );
}

type Kind = "names" | "domain" | "trademark" | "identity" | "audit";

/** The funnel step after every result: save → kit → audit → connect store (ARCHITECTURE §1.3). */
export function NextStep({ kind, name }: { kind: Kind; name?: string }) {
  if (kind === "audit")
    return (
      <Banner
        title="Now see what COD returns cost you"
        sub="The audit read your public store. The leak check uses your own numbers. Thirty seconds, nothing saved."
        action={
          <div className="flex shrink-0 flex-col gap-2 sm:items-end">
            <FunnelLink from="audit" to="leak_check" href="/leak-check" className="btn btn-lg btn-onbrand">Check my leaks</FunnelLink>
            <FunnelLink from="audit" to="connect_store" href="/start/brand" className="text-sm text-white/90 underline">Get early access</FunnelLink>
          </div>
        }
      />
    );
  return (
    <Banner
      title={name ? `Turn ${name} into a full brand kit` : "Turn this into a full brand kit"}
      sub="Positioning, product spec, cost-to-price by channel, licences and label rules, manufacturers to call and a 30-day launch plan. Free, about two minutes."
      action={
        <div className="flex shrink-0 flex-col gap-2 sm:items-end">
          <FunnelLink from={kind} to="kit" href={`/start/idea${name ? `?name=${encodeURIComponent(name)}` : ""}`} className="btn btn-lg btn-onbrand">Get my free brand kit</FunnelLink>
          <FunnelLink from={kind} to="audit" href="/audit" className="text-sm text-white/90 underline">Already selling? Audit your store</FunnelLink>
        </div>
      }
    />
  );
}
