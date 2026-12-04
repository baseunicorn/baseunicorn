import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandIcon } from "@/components/brand-logo";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { BeforeAfter } from "@/components/home/before-after";
import { EstimateDemo } from "@/components/home/estimate-demo";
import { FaqDark as Faq } from "@/components/home/faq-dark";
import { HeroGraph } from "@/components/home/hero-graph";
import { WorkflowGrid, type CardData } from "@/components/home/workflow-grid";
import { EarlyAccess } from "@/components/kit/early-access";
import { Reveal } from "@/components/motion/reveal";
import { AppWindow } from "@/components/site/app-window";
import { PayoutsCard, ReturnsCard, StockCard, Thread } from "@/components/site/feature-cards";
import { HeroEmail } from "@/components/site/hero-email";
import { providerStatus, traceOf, workflowAvailability } from "@/lib/availability";
import type { BrandSlug } from "@/lib/brand-icons";
import { WORKFLOWS } from "@/lib/workflow-copy";

/**
 * Home, in the Ramp + Attio + Plain system (docs/launch/DESIGN.md): light, product-led, plain words.
 * The product is the proof in every section, and every button in it works.
 */
const TOOLS: { key: string; name: string; slug?: BrandSlug; mono?: string }[] = [
  { key: "shopify", name: "Shopify", slug: "shopify" },
  { key: "shiprocket", name: "Shiprocket", mono: "S" },
  { key: "razorpay", name: "Razorpay", slug: "razorpay" },
  { key: "zoho_books", name: "Zoho Books", mono: "Z" },
  { key: "meta_ads", name: "Meta Ads", slug: "meta" },
  { key: "whatsapp_cloud", name: "WhatsApp", slug: "whatsapp" },
];

const FAQ = [
  { q: "Do I have to change my tools?", a: "No. Shopify, Shiprocket, Razorpay, Zoho and Meta stay exactly as they are. BaseUnicorn works in between them." },
  { q: "Will it do things without asking me?", a: "Not for anything that matters. Spending money, changing a price, ordering stock or messaging a customer always waits for your yes. Routine checks run on their own." },
  { q: "Is it ready today?", a: <>The <Link href="/leak-check" className="font-medium text-brand underline underline-offset-4">leak check</Link> and <Link href="/audit" className="font-medium text-brand underline underline-offset-4">store audit</Link> are free and work today. The daily jobs are in early access: we&apos;re building them with our first brands and inviting more in small groups.</> },
  { q: "Who is it for?", a: "Indian brands selling online on Shopify, from about ₹50 lakh to ₹20 crore a year, with a small team and a founder who's still doing the busywork." },
  { q: "Is my data safe?", a: <>Your access keys are encrypted, each brand&apos;s data is kept apart, and you can run it on your own server if you prefer. <Link href="/trust" className="font-medium text-brand underline underline-offset-4">What we read, and what we never do</Link>.</> },
  { q: "What does it cost?", a: <>Free to start. Paid plans from ₹999 a month open when billing does. <Link href="/pricing" className="font-medium text-brand underline underline-offset-4">See plans</Link>.</> },
];

/** Two-tone headline: the point in ink, the explanation in grey. */
function Head({ title, dim, center = false, tag }: { title: string; dim?: string; center?: boolean; tag?: string }) {
  return (
    <Reveal className={center ? "mx-auto max-w-[820px] text-center" : "max-w-[760px]"}>
      {tag && <p className="pill mb-5">{tag}</p>}
      <h2 className="display text-[32px] text-fg sm:text-[44px] lg:text-[48px]">
        {title}{dim && <span className="dim"> {dim}</span>}
      </h2>
    </Reveal>
  );
}

/** A feature: words on one side, a working piece of the product on the other. */
function Row({ title, dim, line, children, flip = false }: { title: string; dim: string; line: string; children: React.ReactNode; flip?: boolean }) {
  return (
    <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
      <Reveal className={flip ? "lg:order-2" : ""}>
        <h3 className="display text-[28px] text-fg sm:text-[36px]">{title}<span className="dim"> {dim}</span></h3>
        <p className="mt-5 max-w-[460px] text-[17px] leading-relaxed text-fg-2">{line}</p>
      </Reveal>
      <Reveal delay={120} className={flip ? "lg:order-1" : ""}>{children}</Reveal>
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
        {/* Hero */}
        <section className="relative isolate overflow-hidden pt-32 sm:pt-40">
          <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[720px] bg-[radial-gradient(55%_60%_at_50%_0%,#e6f4ee,transparent)]" />
          <div className="wrap text-center">
            <div className="animate-rise" style={{ animationDelay: "0ms" }}><p className="pill">In early access · for Shopify brands in India</p></div>
            <div className="animate-rise" style={{ animationDelay: "80ms" }}>
              <h1 className="display mx-auto mt-6 max-w-[900px] text-[42px] text-fg sm:text-[64px] lg:text-[72px]">
                Your back office,<br /><span className="text-brand">on autopilot.</span>
              </h1>
            </div>
            <div className="animate-rise" style={{ animationDelay: "160ms" }}>
              <p className="mx-auto mt-6 max-w-[600px] text-[18px] leading-relaxed text-fg-2 sm:text-[20px]">
                BaseUnicorn connects Shopify, your courier, your payments and your books, then does the daily busywork between them. You approve anything that matters.
              </p>
            </div>
            <div className="animate-rise mt-9" style={{ animationDelay: "240ms" }}>
              <HeroEmail source="home-hero" />
              <p className="mt-4 text-[14px] text-fg-2">
                Or <Link href="/leak-check" className="font-medium text-fg underline underline-offset-4 hover:text-brand">see what you&apos;re losing, free</Link> · Open source (MIT)
              </p>
            </div>
          </div>
          <div className="animate-rise wrap mt-16 max-w-[1120px] pb-10 sm:mt-20" style={{ animationDelay: "320ms" }}><AppWindow /></div>
        </section>

        {/* Tools */}
        <section className="py-14">
          <div className="wrap">
            <p className="text-center text-[14px] text-fg-2">Works with the tools you already run on</p>
            <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-5">
              {TOOLS.map((t) => (
                <li key={t.key} className="flex items-center gap-2.5 text-fg/80" data-status={providerStatus(t.key)}>
                  {t.slug ? <BrandIcon slug={t.slug} className="h-5 w-5" /> : <span className="grid size-5 place-items-center rounded-[5px] bg-fg/80 text-[11px] font-bold text-white">{t.mono}</span>}
                  <span className="text-[16px] font-semibold tracking-[-0.01em]">{t.name}</span>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-center text-[13px] text-fg-2">Shopify works today, in beta. The rest are on the way.</p>
          </div>
        </section>

        {/* One system */}
        <section className="bg-canvas py-20 lg:py-28">
          <div className="wrap">
            <Head center title="Five tools that never talk." dim="Now they work as one." />
            <Reveal delay={120} className="ui-card mx-auto mt-14 max-w-[1080px] px-4 pb-8 pt-8 sm:px-10"><HeroGraph /></Reveal>
          </div>
        </section>

        {/* Features */}
        <section className="py-20 lg:py-32">
          <div className="wrap space-y-24 lg:space-y-36">
            <Row title="Fewer returns." dim="Risky orders get confirmed before they ship." line="Cash-on-delivery orders that are likely to come back are spotted the moment they arrive, and failed deliveries are tried again before the parcel returns to you."><ReturnsCard /></Row>
            <Row flip title="Every rupee matched." dim="The odd ones get raised." line="Every payout from Razorpay and your courier is checked against your orders. You only hear about the ones that don't add up."><PayoutsCard /></Row>
            <Row title="Never run out." dim="A reorder ready days before you need it." line="Stock is watched against how fast you sell and how long your supplier takes. The order is drafted; you just say yes."><StockCard /></Row>
            <Row flip title="Real profit, every morning." dim="And honest about what's missing." line="Profit per product after shipping, fees and ads. If a cost is missing, the number says so, and tells you what to add."><div className="ui-card px-5 py-10 sm:px-10"><EstimateDemo /></div></Row>
          </div>
        </section>

        {/* In charge */}
        <section className="bg-canvas py-20 lg:py-28">
          <div className="wrap grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
            <div>
              <Head title="You stay in charge." dim="It drafts, you approve, your tool confirms." />
              <Reveal delay={80}><p className="mt-6 max-w-[460px] text-[17px] leading-relaxed text-fg-2">Anything that spends money, changes a price or messages a customer waits for your yes. Every change is checked in the tool before it counts as done.</p></Reveal>
              <Reveal delay={120}><Link href="/trust" className="mt-8 inline-flex items-center gap-1.5 text-[15px] font-semibold text-brand hover:underline hover:underline-offset-4">What we read, and what we never do <ArrowRight className="size-4" /></Link></Reveal>
            </div>
            <Reveal delay={150}><Thread /></Reveal>
          </div>
        </section>

        {/* What you stop doing */}
        <section className="py-20 lg:py-32">
          <div className="wrap">
            <Head title="What you stop doing." dim="Starting the week you switch it on." />
            <Reveal delay={120} className="mt-12"><BeforeAfter /></Reveal>
          </div>
        </section>

        {/* Twelve jobs */}
        <section id="workflows" className="bg-canvas py-20 lg:py-28">
          <div className="wrap">
            <Head title="Twelve jobs, done every day." dim="Open any of them to see how it works." />
            <Reveal delay={120} className="mt-12"><WorkflowGrid cards={cards} /></Reveal>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-20 lg:py-32">
          <div className="wrap grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
            <Head title="Fair questions." />
            <Reveal delay={120}><Faq items={FAQ} /></Reveal>
          </div>
        </section>

        {/* Early access */}
        <section id="early-access" className="scroll-mt-16 bg-canvas py-20 lg:py-28">
          <div className="wrap">
            <Head center title="Get your evenings back." dim="We're inviting Shopify brands in small groups." />
            <Reveal delay={120} className="mx-auto mt-12 max-w-[640px]"><EarlyAccess source="home" /></Reveal>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
