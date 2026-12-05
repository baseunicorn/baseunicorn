import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandIcon } from "@/components/brand-logo";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { BeforeAfter } from "@/components/home/before-after";
import { EstimateDemo } from "@/components/home/estimate-demo";
import { FaqDark as Faq } from "@/components/home/faq-dark";
import { WorkflowGrid, type CardData } from "@/components/home/workflow-grid";
import { Reveal } from "@/components/motion/reveal";
import { AppWindow } from "@/components/site/app-window";
import { PayoutsCard, ReturnsCard, StockCard, Thread } from "@/components/site/feature-cards";
import { HeroEmail } from "@/components/site/hero-email";
import { Tilt } from "@/components/site/tilt";
import { traceOf, workflowAvailability } from "@/lib/availability";
import { BRAND_ICONS, type BrandSlug } from "@/lib/brand-icons";
import { STATS } from "@/lib/stats";
import { WORKFLOWS } from "@/lib/workflow-copy";

/**
 * Home (docs/launch/DESIGN.md + the YC lesson): warm paper, editorial restraint, one signature moment
 * (the product, settling into place), and footnoted sources for every number, because showing where a
 * number comes from is the product.
 */
/** Official marks (Simple Icons, CC0) shown only to say we work with these tools; Shiprocket has no public mark there, so it is a wordmark. */
const TOOLS: { name: string; slug?: BrandSlug }[] = [
  { name: "Shopify", slug: "shopify" },
  { name: "Shiprocket" },
  { name: "Razorpay", slug: "razorpay" },
  { name: "Zoho Books", slug: "zoho" },
  { name: "Meta", slug: "meta" },
  { name: "WhatsApp", slug: "whatsapp" },
];

const FOOTNOTES = [STATS.codRto, STATS.remit, STATS.manual];
const PROOF: { big: string; text: string; n: number }[] = [
  { big: "37.5%", text: "of cash-on-delivery orders come back, against 5.3% of prepaid ones.", n: 1 },
  { big: "7–15 days", text: "until your courier pays you for cash-on-delivery orders, sometimes short.", n: 2 },
  { big: "37%", text: "of operators say copying data between tools by hand is their biggest problem.", n: 3 },
];

const FAQ = [
  { q: "Do I have to change my tools?", a: "No. Shopify, Shiprocket, Razorpay, Zoho and Meta stay exactly as they are. BaseUnicorn works in between them." },
  { q: "Will it do things without asking me?", a: "Not for anything that matters. Spending money, changing a price, ordering stock or messaging a customer always waits for your yes. Routine checks run on their own." },
  { q: "Is it ready today?", a: <>The <Link href="/leak-check" className="font-medium text-brand underline underline-offset-4">leak check</Link> and <Link href="/audit" className="font-medium text-brand underline underline-offset-4">store audit</Link> are free and work today. The daily jobs are in early access: we&apos;re building them with our first brands and inviting more in small groups.</> },
  { q: "Who is it for?", a: "Indian brands selling online on Shopify, from about ₹50 lakh to ₹20 crore a year, with a small team and a founder who's still doing the busywork." },
  { q: "Is my data safe?", a: <>Your access keys are encrypted, each brand&apos;s data is kept apart, and you can run it on your own server if you prefer. <Link href="/trust" className="font-medium text-brand underline underline-offset-4">What we read, and what we never do</Link>.</> },
  { q: "What does it cost?", a: <>Free to start. Paid plans from ₹999 a month open when billing does. <Link href="/pricing" className="font-medium text-brand underline underline-offset-4">See plans</Link>.</> },
];

const Sup = ({ n }: { n: number }) => <a href={`#fn-${n}`} aria-label={`Source ${n}`} className="ml-1 align-super text-[0.36em] font-medium text-fg-2 hover:text-brand">[{n}]</a>;

/** A numbered chapter: small mono number + name, a single-tone headline, one paragraph, the product. */
function Chapter({ n, name, title, line, children, flip = false }: { n: string; name: string; title: string; line: string; children: React.ReactNode; flip?: boolean }) {
  return (
    <div className="grid items-center gap-10 border-t border-hair pt-14 lg:grid-cols-12 lg:gap-12 lg:pt-20">
      <Reveal className={`lg:col-span-5 ${flip ? "lg:order-2 lg:col-start-8" : ""}`}>
        <p className="font-mono text-[13px] text-fg-2"><span className="text-brand">{n}</span>&nbsp;&nbsp;{name}</p>
        <h3 className="display mt-5 text-[32px] text-fg sm:text-[42px]">{title}</h3>
        <p className="mt-5 max-w-[440px] text-[17px] leading-relaxed text-fg-2">{line}</p>
      </Reveal>
      <Reveal delay={120} className={`lg:col-span-7 ${flip ? "lg:order-1 lg:col-start-1" : "lg:col-start-6"}`}>{children}</Reveal>
    </div>
  );
}

export default function Home() {
  const cards: CardData[] = WORKFLOWS.map((w) => {
    const a = workflowAvailability(w.def);
    return { key: w.key, slug: w.slug, title: w.title, line: w.line, when: w.when, group: w.group, status: a.status, needs: a.needs.map((n) => ({ name: n.name, label: n.label })), rows: traceOf(w.def.steps, w.steps) };
  });

  return (
    <div className="bg-white text-fg">
      <Header tone="light" floating />
      <main className="flex-1">
        {/* Hero: warm paper, left-aligned, the product settling into place */}
        <section className="bg-paper-warm pt-36 sm:pt-44">
          <div className="wrap">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
              <div className="animate-rise lg:col-span-8">
                <h1 className="display text-[46px] leading-[1] text-fg sm:text-[76px] lg:text-[92px]">
                  Your back office,<br />on autopilot.
                </h1>
              </div>
              <div className="animate-rise lg:col-span-4 lg:pb-3" style={{ animationDelay: "120ms" }}>
                <p className="text-[18px] leading-relaxed text-fg-2">
                  BaseUnicorn does the daily work between Shopify, your courier, your payments and your books. You approve anything that matters.
                </p>
              </div>
            </div>
            <div className="animate-rise mt-10 max-w-[560px]" style={{ animationDelay: "200ms" }}>
              <HeroEmail source="home-hero" align="left" />
              <p className="mt-4 text-[14px] text-fg-2">
                In early access for Shopify brands in India · <Link href="/leak-check" className="font-medium text-fg underline underline-offset-4 hover:text-brand">See what you&apos;re losing, free</Link>
              </p>
            </div>
          </div>
          <div className="wrap mt-16 max-w-[1180px] sm:mt-20">
            <div className="animate-rise relative -mb-24 sm:-mb-40" style={{ animationDelay: "280ms" }}>
              <Tilt><AppWindow /></Tilt>
            </div>
          </div>
        </section>

        {/* Works with */}
        <section className="pb-16 pt-36 sm:pt-52">
          <div className="wrap flex flex-col items-start gap-6 border-b border-hair pb-14 lg:flex-row lg:items-center lg:justify-between">
            <p className="text-[14px] text-fg-2">Works with the tools you already run on</p>
            <ul className="flex flex-wrap items-center gap-x-10 gap-y-5">
              {TOOLS.map((t) => (
                <li key={t.name} className="group flex items-center gap-2.5 text-fg/55 transition-colors duration-300 hover:text-fg" style={t.slug ? ({ ["--brand" as string]: BRAND_ICONS[t.slug].hex }) : undefined}>
                  {t.slug && <BrandIcon slug={t.slug} className="h-6 w-6 transition-colors duration-300 group-hover:text-[var(--brand)]" />}
                  <span className={`tracking-[-0.02em] ${t.slug ? "text-[19px] font-semibold" : "text-[21px] font-bold"}`}>{t.name}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Proof, footnoted */}
        <section className="pb-24 lg:pb-32">
          <div className="wrap">
            <Reveal><h2 className="display max-w-[820px] text-[36px] text-fg sm:text-[52px]">The money leaks between your tools. Every day.</h2></Reveal>
            <div className="mt-14 grid gap-10 sm:grid-cols-3 lg:mt-20">
              {PROOF.map((p, i) => (
                <Reveal key={p.big} delay={i * 100} className="border-t border-fg pt-6">
                  <p className="display text-[52px] text-fg sm:text-[60px]">{p.big}<Sup n={p.n} /></p>
                  <p className="mt-4 max-w-[300px] text-[16px] leading-relaxed text-fg-2">{p.text}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Chapters */}
        <section className="pb-24 lg:pb-36">
          <div className="wrap space-y-24 lg:space-y-32">
            <Chapter n="01" name="Returns" title="Risky orders, confirmed before they ship." line="Cash-on-delivery orders that are likely to come back are spotted the moment they arrive, and failed deliveries are tried again before the parcel returns to you."><ReturnsCard /></Chapter>
            <Chapter flip n="02" name="Payouts" title="Every rupee matched to an order." line="Every payout from Razorpay and your courier is checked against your orders. You only hear about the ones that don't add up."><PayoutsCard /></Chapter>
            <Chapter n="03" name="Stock" title="A reorder ready before you run out." line="Stock is watched against how fast you sell and how long your supplier takes. The order is drafted; you just say yes."><StockCard /></Chapter>
            <Chapter flip n="04" name="Profit" title="Real profit, every morning." line="Profit per product after shipping, fees and ads. If a cost is missing, the number says so, and tells you what to add."><div className="ui-card px-5 py-10 sm:px-10"><EstimateDemo /></div></Chapter>
          </div>
        </section>

        {/* In charge */}
        <section className="bg-paper-warm py-24 lg:py-32">
          <div className="wrap grid items-center gap-12 lg:grid-cols-12">
            <Reveal className="lg:col-span-5">
              <h2 className="display text-[36px] text-fg sm:text-[52px]">Nothing happens without your yes.</h2>
              <p className="mt-6 max-w-[440px] text-[17px] leading-relaxed text-fg-2">Anything that spends money, changes a price or messages a customer waits for you. Then it&apos;s checked in the tool before it counts as done.</p>
              <Link href="/trust" className="mt-8 inline-flex items-center gap-1.5 text-[15px] font-semibold text-brand hover:underline hover:underline-offset-4">What we read, and what we never do <ArrowRight className="size-4" /></Link>
            </Reveal>
            <Reveal delay={150} className="lg:col-span-6 lg:col-start-7"><Thread /></Reveal>
          </div>
        </section>

        {/* What you stop doing */}
        <section className="py-24 lg:py-32">
          <div className="wrap">
            <Reveal><h2 className="display max-w-[760px] text-[36px] text-fg sm:text-[52px]">What you stop doing.</h2></Reveal>
            <Reveal delay={120} className="mt-12"><BeforeAfter /></Reveal>
          </div>
        </section>

        {/* Twelve jobs */}
        <section id="workflows" className="border-t border-hair py-24 lg:py-32">
          <div className="wrap">
            <Reveal className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <h2 className="display max-w-[700px] text-[36px] text-fg sm:text-[52px]">Twelve jobs, done every day.</h2>
              <Link href="/workflows" className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-brand hover:underline hover:underline-offset-4">All the details <ArrowRight className="size-4" /></Link>
            </Reveal>
            <Reveal delay={120} className="mt-12"><WorkflowGrid cards={cards} /></Reveal>
          </div>
        </section>

        {/* Questions */}
        <section className="border-t border-hair py-24 lg:py-32">
          <div className="wrap grid gap-10 lg:grid-cols-12">
            <Reveal className="lg:col-span-4"><h2 className="display text-[36px] text-fg sm:text-[52px]">Questions</h2></Reveal>
            <Reveal delay={120} className="lg:col-span-8"><Faq items={FAQ} /></Reveal>
          </div>
        </section>

        {/* Close */}
        <section id="early-access" className="scroll-mt-16 bg-brand py-24 text-white lg:py-32">
          <div className="wrap grid gap-10 lg:grid-cols-12 lg:items-end">
            <Reveal className="lg:col-span-7">
              <h2 className="display text-[44px] leading-[1] sm:text-[72px]">Get your evenings back.</h2>
              <p className="mt-6 max-w-[460px] text-[18px] leading-relaxed text-white/90">We&apos;re inviting Shopify brands in small groups. Leave your email and we&apos;ll be in touch.</p>
            </Reveal>
            <Reveal delay={120} className="lg:col-span-5">
              <HeroEmail source="home-close" align="left" tone="brand" />
              <p className="mt-4 text-[14px] text-white/90"><Link href="/start/brand" className="underline underline-offset-4">Tell us about your store</Link> to be invited sooner.</p>
            </Reveal>
          </div>
        </section>

        {/* Footnotes, YC-style: every number above has its source here */}
        <section className="bg-paper-warm py-12">
          <div className="wrap text-[13px] leading-relaxed text-fg-2">
            <ol className="space-y-1.5">
              {FOOTNOTES.map((f, i) => (
                <li key={f.id} id={`fn-${i + 1}`} className="scroll-mt-24">[{i + 1}] {f.claim}. <a href={f.url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-fg">{f.source}</a>, checked {f.asOf}.</li>
              ))}
            </ol>
            <p className="mt-4">Industry figures, not your numbers. The product is shown with sample data.</p>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
