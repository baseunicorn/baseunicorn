import Link from "next/link";
import { BrandIcon } from "@/components/brand-logo";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { EstimateDemo } from "@/components/home/estimate-demo";
import { FaqDark } from "@/components/home/faq-dark";
import { BeforeAfter } from "@/components/home/before-after";
import { DayClock } from "@/components/home/day-clock";
import { HeroGraph } from "@/components/home/hero-graph";
import { JaaliHero } from "@/components/home/jaali-hero";
import { LeakJourney } from "@/components/home/leak-journey";
import { MorningDemo } from "@/components/home/morning-demo";
import { NightDesk } from "@/components/home/night-desk";
import { Pipeline } from "@/components/home/pipeline";
import { WorkflowGrid, type CardData } from "@/components/home/workflow-grid";
import { EarlyAccess } from "@/components/kit/early-access";
import { Reveal } from "@/components/motion/reveal";
import { providerStatus, traceOf, workflowAvailability } from "@/lib/availability";
import type { BrandSlug } from "@/lib/brand-icons";
import { STATUS_LABEL } from "@baseunicorn/core/integrations";
import { WORKFLOWS } from "@/lib/workflow-copy";

/**
 * Home (DECISIONS, Site v3): dark and product-led, in plain words. Every section shows a live piece of the
 * product, and everything that looks clickable is clickable.
 */
const TOOLS: { key: string; name: string; slug?: BrandSlug; mono?: string }[] = [
  { key: "shopify", name: "Shopify", slug: "shopify" },
  { key: "shiprocket", name: "Shiprocket", mono: "SR" },
  { key: "razorpay", name: "Razorpay", slug: "razorpay" },
  { key: "zoho_books", name: "Zoho Books", mono: "ZB" },
  { key: "meta_ads", name: "Meta Ads", slug: "meta" },
  { key: "whatsapp_cloud", name: "WhatsApp", slug: "whatsapp" },
];

const FAQ = [
  { q: "Do I have to change my tools?", a: "No. Shopify, Shiprocket, Razorpay, Zoho and Meta stay exactly as they are. BaseUnicorn works in between them." },
  { q: "Will it do things without asking me?", a: "Not for anything that matters. Spending money, changing a price, ordering stock or messaging a customer always waits for your yes. Routine checks can run on their own." },
  { q: "Is it ready today?", a: <>The <Link href="/leak-check" className="underline underline-offset-4">leak check</Link> and <Link href="/audit" className="underline underline-offset-4">store audit</Link> are free and work today. The daily jobs are in early access: we&apos;re building them with our first brands and inviting more in small groups.</> },
  { q: "Who is it for?", a: "Indian brands selling online on Shopify, from about ₹50 lakh to ₹20 crore a year, with a small team and a founder who's still doing the busywork." },
  { q: "Is my data safe?", a: <>Your access keys are encrypted, each brand&apos;s data is kept apart, and you can run it on your own server if you prefer. <Link href="/trust" className="underline underline-offset-4">What we read, and what we never do</Link>.</> },
  { q: "What does it cost?", a: <>Free to start. Paid plans from ₹999 a month open when billing does. <Link href="/pricing" className="underline underline-offset-4">See plans</Link>.</> },
];

function Head({ pill, title, line, center = false }: { pill: string; title: React.ReactNode; line?: React.ReactNode; center?: boolean }) {
  return (
    <Reveal className={center ? "mx-auto max-w-[760px] text-center" : "grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-end"}>
      <div>
        <span className="pill">{pill}</span>
        <h2 className="display mt-5 text-[44px] leading-[1] text-white sm:text-[62px] lg:text-[76px]">{title}</h2>
      </div>
      {line && <p className={`text-lg leading-relaxed text-white/80 ${center ? "mx-auto mt-5 max-w-[560px]" : "lg:pb-2"}`}>{line}</p>}
    </Reveal>
  );
}

const section = "relative isolate scroll-mt-16 py-24 lg:py-32";
/** A soft light behind a section, tinted by the time of day. */
const Glow = ({ c, at = "50% 30%" }: { c: string; at?: string }) => <div aria-hidden className="pointer-events-none absolute inset-0 -z-10" style={{ background: `radial-gradient(55% 45% at ${at}, ${c}, transparent)` }} />;

export default function Home() {
  const cards: CardData[] = WORKFLOWS.map((w) => {
    const a = workflowAvailability(w.def);
    return { key: w.key, slug: w.slug, title: w.title, line: w.line, when: w.when, group: w.group, status: a.status, needs: a.needs.map((n) => ({ name: n.name, label: n.label })), rows: traceOf(w.def.steps, w.steps) };
  });

  return (
    <div className="bg-night text-white">
      <Header tone="blue" floating />
      <DayClock />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative isolate overflow-hidden pb-24 pt-[260px] sm:pt-[320px] lg:pb-32 lg:pt-[360px]">
          <JaaliHero />
          <div className="wrap relative text-center">
            <Reveal delay={200}>
              <h1 className="display mx-auto max-w-[980px] text-[56px] leading-[0.95] sm:text-[88px] lg:text-[112px]">
                Your back office,<br /><em className="text-gradient">on autopilot.</em>
              </h1>
            </Reveal>
            <Reveal delay={380}>
              <p className="mx-auto mt-8 max-w-[560px] text-lg leading-relaxed text-white/85 sm:text-xl">
                BaseUnicorn connects Shopify, your courier, your payments and your books, then does the daily busywork between them. You approve anything that matters.
              </p>
              <div className="mt-10 flex flex-col items-center gap-4">
                <Link href="#early-access" className="btn btn-lg btn-arrow bg-[#ecc880] px-8 text-night hover:bg-[#ffd27a]">Join early access <span aria-hidden>→</span></Link>
                <p className="text-sm text-white/75">
                  or <Link href="/leak-check" className="font-semibold text-white underline underline-offset-4 hover:text-[#ecc880]">see what you&apos;re losing, free</Link>
                  <span aria-hidden className="mx-3 text-white/30">|</span>
                  open source (MIT)
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Tools */}
        <section className="border-y border-white/10 py-10">
          <div className="wrap flex flex-col items-center gap-6 lg:flex-row lg:justify-between">
            <p className="shrink-0 text-sm text-white/75">Works with the tools you already use</p>
            <ul className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
              {TOOLS.map((t) => {
                const s = providerStatus(t.key);
                return (
                  <li key={t.key} className="flex items-center gap-2.5 text-white/90" title={s ? STATUS_LABEL[s] : undefined}>
                    {t.slug ? <BrandIcon slug={t.slug} className="h-5 w-5" /> : <span className="grid size-6 place-items-center rounded-md border border-white/30 label text-[10px]">{t.mono}</span>}
                    <span className="text-[15px] font-medium">{t.name}</span>
                  </li>
                );
              })}
            </ul>
          </div>
          <p className="wrap mt-4 text-center text-[13px] text-white/65 lg:text-right">Shopify works today, in beta. The rest are on the way.</p>
        </section>

        {/* The difference */}
        <section className={section}>
          <div className="wrap">
            <Head pill="The difference" title={<>Stop being the<br /><em>integration layer.</em></>} line="Today you are the glue between five tools. Here is what you stop doing." />
            <Reveal delay={120} className="mt-14"><BeforeAfter /></Reveal>
          </div>
        </section>

        {/* 11:47 pm */}
        <section id="t-night" className={section}>
          <Glow c="rgba(0,92,58,.35)" at="30% 40%" />
          <div className="wrap">
            <Head pill="11:47 pm" title={<>Five tabs.<br /><em>One broken sheet.</em></>} line="You copy numbers from one tool to the next until something doesn't add up. Click the tabs; this is probably your night." />
            <Reveal delay={120} className="mt-14"><NightDesk /></Reveal>
          </div>
        </section>

        {/* 2:00 am */}
        <section id="t-sleep" className={section}>
          <Glow c="rgba(0,119,75,.4)" at="60% 55%" />
          <div className="wrap">
            <Head pill="2:00 am · while you sleep" title={<>Everything talks<br /><em>to everything.</em></>} line="Orders, deliveries, payouts, ads and stock, watched all the time. When something needs you, it asks. Try approving one." />
            <Reveal delay={120} className="panel relative mt-14 px-4 pb-6 pt-10 sm:px-10 lg:pb-10"><HeroGraph /></Reveal>
          </div>
        </section>

        {/* 8:00 am */}
        <section id="t-morning" className={section}>
          <Glow c="rgba(236,200,128,.16)" at="40% 20%" />
          <div className="wrap">
            <Head pill="8:00 am" title={<>Three taps,<br /><em>and it&apos;s done.</em></>} line="Your morning brief and everything waiting for you, on your phone. Tap a task on the phone, then approve it." />
            <Reveal delay={120} className="mt-14"><MorningDemo /></Reveal>
          </div>
        </section>

        {/* 11:00 am */}
        <section id="t-noon" className={section}>
          <Glow c="rgba(61,220,151,.14)" at="70% 30%" />
          <div className="wrap">
            <Head pill="11:00 am" title={<>Money found<br /><em>before lunch.</em></>} line="Every hand-off between your tools leaks a little. Flip the switch to see who watches each one." />
            <Reveal delay={120} className="panel mt-14 p-6 sm:p-10"><LeakJourney /></Reveal>
            <Reveal className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href="/leak-check" className="btn btn-white btn-lg btn-arrow">Check your own numbers <span aria-hidden>→</span></Link>
              <span className="text-sm text-white/75">Thirty seconds. Nothing saved.</span>
            </Reveal>
          </div>
        </section>

        {/* 6:00 pm */}
        <section id="t-evening" className={section}>
          <Glow c="rgba(255,138,92,.14)" at="50% 40%" />
          <div className="wrap">
            <Head center pill="6:00 pm" title={<>Today&apos;s real profit.<br /><em>Honestly.</em></>} line="Every number shows whether it's checked or estimated, and what's missing. Fill in the gap and watch it change." />
            <Reveal delay={120} className="panel-light mx-auto mt-14 max-w-[900px] px-6 py-12 text-ink sm:px-12"><EstimateDemo /></Reveal>
          </div>
        </section>

        {/* In charge */}
        <section className={section}>
          <div className="wrap">
            <Head pill="Any time" title={<>Nothing happens<br /><em>without your yes.</em></>} line="Your tools stay the source of truth. Every change is checked in the tool before it counts as done." />
            <Reveal delay={120} className="panel mt-14 p-6 sm:p-10"><Pipeline /></Reveal>
          </div>
        </section>

        {/* Twelve jobs */}
        <section id="workflows" className={section}>
          <div className="wrap">
            <Head pill="The daily jobs" title={<>Twelve jobs,<br /><em>done every day.</em></>} line="Open any of them to see how it works. We're building them with our first brands, and each one says where it's at." />
            <Reveal delay={120} className="mt-14"><WorkflowGrid cards={cards} /></Reveal>
          </div>
        </section>

        {/* FAQ */}
        <section className={section}>
          <div className="wrap grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <Reveal>
              <span className="pill">Questions</span>
              <h2 className="display mt-5 text-[44px] leading-[1] sm:text-[62px]">Fair <em>questions.</em></h2>
            </Reveal>
            <Reveal delay={120}><FaqDark items={FAQ} /></Reveal>
          </div>
        </section>

        {/* Close */}
        <section id="early-access" className="relative isolate scroll-mt-20 overflow-hidden pb-24 pt-24 lg:pt-32">
          <div aria-hidden className="absolute left-1/2 top-0 -z-10 size-[1000px] -translate-x-1/2 -translate-y-1/3 bg-[radial-gradient(closest-side,rgba(0,119,75,.55),transparent)]" />
          <div className="wrap">
            <Reveal className="text-center">
              <span className="pill">Early access</span>
              <h2 className="display mx-auto mt-5 text-[52px] leading-[0.95] sm:text-[80px] lg:text-[100px]">Get your<br /><em className="text-gradient">evenings back.</em></h2>
              <p className="mx-auto mt-6 max-w-[480px] text-lg text-white/85">We&apos;re inviting Shopify brands in small groups. Tell us a little about yours.</p>
            </Reveal>
            <Reveal delay={150} className="mx-auto mt-12 max-w-[640px] text-ink"><EarlyAccess source="home" /></Reveal>
            <nav aria-label="More" className="mt-16 flex flex-col items-center gap-x-10 gap-y-4 text-[15px] font-medium text-white/85 sm:flex-row sm:justify-center">
              <Link href="/tools" className="hover:text-white">Starting a brand? Free tools →</Link>
              <Link href="/oss" className="hover:text-white">Run it yourself →</Link>
              <Link href="/pricing" className="hover:text-white">Pricing →</Link>
            </nav>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
