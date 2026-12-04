import Link from "next/link";
import { Banner, PageHero, Shell } from "../page-shell";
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

/** SEO tool page: emerald hero, the form, how it works, FAQ, other tools. */
export function ToolPage({ hero, form, how, faq, current, children }: { hero: { lead?: string; hl: string; tail?: string; sub: string; eyebrow: string }; form: React.ReactNode; how: string[]; faq: Faq[]; current: string; children?: React.ReactNode }) {
  return (
    <Shell>
      <PageHero {...hero} />
      <div className="wrap grid gap-8 pb-16 pt-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="border border-line bg-white p-5 sm:p-8">{form}</div>
        <aside className="self-start border border-line bg-paper-2 lg:sticky lg:top-6">
          <div className="border-b border-line bg-ink px-5 py-3 label text-sm text-white">How it works</div>
          <ol>
            {how.map((x, i) => (
              <li key={x} className="flex gap-3 border-b border-line px-5 py-3 text-sm last:border-b-0">
                <span className="label w-5 shrink-0 text-xs text-ink/60">{String(i + 1).padStart(2, "0")}</span>
                <span>{x}</span>
              </li>
            ))}
          </ol>
        </aside>
      </div>
      {children}
      <section className="wrap pb-16">
        <h2 className="display mb-4 text-[26px] text-ink">Questions</h2>
        <div className="border border-line bg-white">
          {faq.map((f) => (
            <details key={f.q} className="border-b border-line px-5 py-4 last:border-b-0">
              <summary className="cursor-pointer font-semibold">{f.q}</summary>
              <p className="mt-2 text-sm text-muted">{f.a}</p>
            </details>
          ))}
        </div>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }) }} />
      </section>
      <section className="wrap pb-24">
        <h2 className="display mb-4 text-[26px] text-ink">More free tools</h2>
        <div className="grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {TOOLS.filter((t) => t.href !== current).map((t) => (
            <Link key={t.href} href={t.href} className="bg-white p-5 hover:bg-paper-2">
              <span className="display text-[18px] text-ink">{t.title}</span>
              <span className="mt-2 block text-sm text-muted">{t.blurb}</span>
            </Link>
          ))}
        </div>
      </section>
    </Shell>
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
            <FunnelLink from="audit" to="leak_check" href="/leak-check" className="btn btn-lg btn-white">Check my leaks</FunnelLink>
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
          <FunnelLink from={kind} to="kit" href={`/start/idea${name ? `?name=${encodeURIComponent(name)}` : ""}`} className="btn btn-lg btn-white">Get my free brand kit</FunnelLink>
          <FunnelLink from={kind} to="audit" href="/audit" className="text-sm text-white/90 underline">Already selling? Audit your store</FunnelLink>
        </div>
      }
    />
  );
}
