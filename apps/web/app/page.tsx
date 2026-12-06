import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import company from "@baseunicorn/core/generated/company.json";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { FaqDark as Faq } from "@/components/home/faq-dark";
import { Reveal } from "@/components/motion/reveal";
import { AppWindow } from "@/components/site/app-window";
import { HeroEmail } from "@/components/site/hero-email";
import { StatusTag } from "@/components/status";
import { Automate, type JobStatus } from "@/components/v4/automate";
import { Control } from "@/components/v4/control";
import { Integrations } from "@/components/v4/integrations";
import { OpsConsole } from "@/components/v4/ops-console";
import { Org, type OrgTeam } from "@/components/v4/org";
import { Scenario } from "@/components/v4/scenario";
import { HeroWords, ScrollProgress, ScrollRise, ScrollTilt, Spotlight, Words } from "@/components/v4/fx";
import { workflowAvailability } from "@/lib/availability";
import { RUN_MODES } from "@/lib/run-modes";
import { COUNTS } from "@/lib/site";
import { WORKFLOWS } from "@/lib/workflow-copy";

/**
 * Home, site v4 (design/landing-page-architecture.md): sell the automation first, show the mechanism
 * second, the teams third. The forest field carries the product moments; white sections are for reading.
 * Every number in a product panel is sample data for a demo brand, and says so.
 */
const FAQ = [
  { q: "What does BaseUnicorn actually do?", a: "It watches your stock, orders, deliveries, payouts and ads, does the routine work between your tools, and prepares everything else for one tap from you: a purchase order, a courier dispute, a reply to a customer, a paused ad." },
  { q: "Do I have to change my tools?", a: "No. Shopify, your courier, your payment gateway, your accounts and your ads stay exactly as they are. BaseUnicorn works in between them." },
  { q: "Will it do things without asking me?", a: "Only routine work like reading data, matching payouts and writing your brief. Spending money, changing a price, ordering stock or messaging a customer always waits for your yes. That rule is in the code, not a setting." },
  { q: "Is it ready today?", a: <>We&apos;re building the daily jobs with our first brands and inviting more in small groups. Shopify is in beta; the other tools are being built, and each one shows its status on this page. The <Link href="/leak-check" className="font-medium text-brand underline underline-offset-4">leak check</Link> and <Link href="/audit" className="font-medium text-brand underline underline-offset-4">store audit</Link> are free and work today.</> },
  { q: "Who is it for?", a: "Consumer brands already selling online in India, on Shopify first, with a small team and a founder who still does the busywork." },
  { q: "Is my data safe?", a: <>Your access keys are encrypted, each brand&apos;s data is kept apart, and you can run it on your own server. <Link href="/trust" className="font-medium text-brand underline underline-offset-4">What we read, and what we never do</Link>.</> },
];

const STEPS = [
  { n: "01", t: "Connect your tools", d: "Shopify first. Your courier, payments, accounts and ads as each connection ships." },
  { n: "02", t: "Teams start watching", d: "Inventory, fulfilment, finance, support, growth and commerce each watch their part of the business." },
  { n: "03", t: "Routine work just happens", d: "Reading, matching, forecasting, chasing and reporting run on their own." },
  { n: "04", t: "You decide what matters", d: "Money, prices, orders and customer messages come to you as one card. Approve, and it's done and checked." },
];

function SectionTitle({ kicker, title, grey, dark = false, id }: { kicker: string; title: string; grey?: string; dark?: boolean; id?: string }) {
  return (
    <div className="max-w-[820px]">
      <p className={`fig ${dark ? "text-white/50" : "text-fg-2"}`}>{kicker}</p>
      <h2 id={id} className={`headline mt-4 text-balance text-[36px] sm:text-[56px] ${dark ? "text-white" : "text-fg"}`}>
        <Words text={title} />{grey && <> <Words text={grey} start={title.split(" ").length} className={dark ? "text-white/45" : "text-fg-2/70"} /></>}
      </h2>
    </div>
  );
}

export default function Home() {
  const jobs: JobStatus[] = WORKFLOWS.map((w) => ({ slug: w.slug, title: w.title, status: workflowAvailability(w.def).status }));
  const teams = (company.teams as unknown as OrgTeam[]).map((t) => ({ slug: t.slug, name: t.name, description: t.description, agents: t.agents.map((a) => ({ slug: a.slug, name: a.name, title: a.title, mission: a.mission })) }));

  return (
    <div className="site flex flex-1 flex-col bg-white text-fg">
      <ScrollProgress />
      <Spotlight />
      <Header tone="blue" floating />
      <main className="flex-1">
        {/* 1 · Hero: the operations floor */}
        <section className="forest relative overflow-hidden pb-16 pt-32 sm:pb-24 sm:pt-40">
          <div className="wrap">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-8">
                <p className="fig flex items-center gap-2 text-white/60"><span className="size-1.5 rounded-full bg-signal" /> AI teams for consumer brands · Early access</p>
                <h1 className="headline mt-6 text-[46px] text-white sm:text-[80px] lg:text-[96px]">
                  <HeroWords text="Your brand." /><br /><span className="text-white/45"><HeroWords text="Run by AI teams." start={2} /></span>
                </h1>
              </div>
              <div className="animate-rise lg:col-span-4 lg:pb-4" style={{ animationDelay: "120ms" }}>
                <p className="text-[17px] leading-relaxed text-white/75 sm:text-[18px]">
                  Connect the tools behind your brand. AI teams watch stock, orders, deliveries, payouts and ads, do the routine work, and bring you only the decisions that matter.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <a href="#how" className="btn btn-lg btn-signal">See it work <ArrowRight aria-hidden className="size-4" /></a>
                  <a href="#early-access" className="btn btn-lg btn-ghost-dark">Get early access</a>
                </div>
                <p className="mt-4 text-[13.5px] text-white/55">Starting a brand? <Link href="/start/idea" className="text-white/85 underline underline-offset-4 hover:text-white">Get a free brand kit</Link></p>
              </div>
            </div>
            <div className="animate-rise mt-14 sm:mt-20" style={{ animationDelay: "220ms" }}>
              <p className="fig mb-3 flex justify-between text-white/45"><span>FIG 01 · Operations floor</span><span className="hidden sm:inline">Hover to pause · tap Approve</span></p>
              <ScrollTilt><OpsConsole /></ScrollTilt>
            </div>
          </div>
        </section>

        {/* How it works, in four lines */}
        <section className="border-b border-hair py-16 sm:py-20">
          <div className="wrap grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={i * 80}>
                <p className="fig text-brand">{s.n}</p>
                <p className="mt-3 text-[18px] font-semibold text-fg">{s.t}</p>
                <p className="mt-2 text-[15px] leading-relaxed text-fg-2">{s.d}</p>
              </Reveal>
            ))}
          </div>
        </section>

        {/* 2 · See it work */}
        <section id="how" className="scroll-mt-20 py-20 sm:py-28">
          <div className="wrap">
            <Reveal><SectionTitle kicker="02 · See it work" title="Stock runs low." grey="Here's what happens next." /></Reveal>
            <Reveal delay={120} className="mt-12 sm:mt-16"><Scenario /></Reveal>
          </div>
        </section>

        {/* 3 · What comes off your plate */}
        <section className="bg-mist py-20 sm:py-28">
          <div className="wrap">
            <Reveal><SectionTitle kicker="03 · The work" title="What comes off your plate." grey="Team by team." /></Reveal>
            <Reveal delay={120} className="mt-10 sm:mt-14"><Automate jobs={jobs} /></Reveal>
          </div>
        </section>

        {/* 4 · One command centre */}
        <section className="forest py-20 sm:py-28">
          <div className="wrap">
            <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
              <Reveal className="lg:col-span-7"><SectionTitle dark kicker="04 · Command centre" title="Run the whole brand" grey="from one screen." /></Reveal>
              <Reveal delay={100} className="lg:col-span-5">
                <ul className="space-y-2 text-[15px] text-white/75">
                  {["A morning brief at 8, in plain words", "Every team's work, as it happens", "Decisions waiting for you, one tap each", "A log of everything that was done"].map((x) => <li key={x} className="flex gap-2.5"><Check aria-hidden className="mt-1 size-4 shrink-0 text-signal" strokeWidth={2.5} />{x}</li>)}
                </ul>
              </Reveal>
            </div>
            <Reveal delay={150} className="mt-12">
              <p className="fig mb-3 flex justify-between text-white/45"><span>FIG 04 · BaseUnicorn app</span><span>Click around</span></p>
              <ScrollRise><AppWindow /></ScrollRise>
            </Reveal>
          </div>
        </section>

        {/* 5 · You stay in control */}
        <section className="py-20 sm:py-28">
          <div className="wrap grid gap-12 lg:grid-cols-12">
            <Reveal className="lg:col-span-5">
              <SectionTitle kicker="05 · Control" title="AI does the work." grey="You keep the say." />
              <p className="mt-6 max-w-[440px] text-[17px] leading-relaxed text-fg-2">Decide what each team can do on its own. Anything that spends money, changes a price, orders stock or speaks to a customer waits for you, every time, and is checked in the tool before it counts as done.</p>
              <Link href="/trust" className="mt-8 inline-flex items-center gap-1.5 text-[15px] font-semibold text-brand hover:underline hover:underline-offset-4">What we read, and what we never do <ArrowRight aria-hidden className="size-4" /></Link>
            </Reveal>
            <Reveal delay={120} className="lg:col-span-7"><Control /></Reveal>
          </div>
        </section>

        {/* 6 · Meet the teams */}
        <section id="teams" className="forest scroll-mt-20 py-20 sm:py-28">
          <div className="wrap">
            <Reveal><SectionTitle dark kicker="06 · The teams" title="A whole company behind your brand." grey="Pick a team." /></Reveal>
            <Reveal delay={120} className="mt-12"><Org teams={teams} /></Reveal>
            <p className="mt-8 text-[13px] text-white/45">{COUNTS.teams} teams, {COUNTS.agents} agents and {COUNTS.skills} skills, all open source. Each team works through the jobs below; the agents are how the work gets done, not something you manage.</p>
          </div>
        </section>

        {/* 7 · Works with your tools */}
        <section className="py-20 sm:py-28">
          <div className="wrap">
            <Reveal><SectionTitle kicker="07 · Your tools" title="Keep your tools." grey="We work between them." /></Reveal>
            <Reveal delay={120} className="mt-12"><Integrations /></Reveal>
          </div>
        </section>

        {/* 8 · Open by default */}
        <section className="bg-mist py-20 sm:py-24">
          <div className="wrap grid gap-10 lg:grid-cols-12 lg:items-start">
            <Reveal className="lg:col-span-5">
              <SectionTitle kicker="08 · Open" title="Open source." grey="Yours to run." />
              <p className="mt-6 max-w-[420px] text-[17px] leading-relaxed text-fg-2">Every team, job and connection is MIT-licensed code you can read. Let us run it, or run it on your own server.</p>
              <Link href="/oss" className="mt-8 inline-flex items-center gap-1.5 text-[15px] font-semibold text-brand hover:underline hover:underline-offset-4">How to run it yourself <ArrowRight aria-hidden className="size-4" /></Link>
            </Reveal>
            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              {RUN_MODES.map((m) => (
                <Reveal key={m.id} className="ui-card spot card-link flex h-full flex-col p-6">
                  <div className="flex items-center justify-between gap-3"><p className="text-[17px] font-semibold text-fg">{m.name}</p><StatusTag s={m.status} /></div>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-fg-2">{m.who}</p>
                  <p className="mt-auto pt-5 text-[14px] font-semibold text-fg">{m.price}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Questions */}
        <section className="py-20 sm:py-28">
          <div className="wrap grid gap-10 lg:grid-cols-12">
            <Reveal className="lg:col-span-4"><h2 className="headline text-[36px] text-fg sm:text-[52px]"><Words text="Questions" /></h2></Reveal>
            <Reveal delay={120} className="lg:col-span-8"><Faq items={FAQ} /></Reveal>
          </div>
        </section>

        {/* 9 · Close */}
        <section id="early-access" className="forest scroll-mt-16 py-20 sm:py-28">
          <div className="wrap grid gap-10 lg:grid-cols-12 lg:items-end">
            <Reveal className="lg:col-span-7">
              <h2 className="headline text-[46px] text-white sm:text-[80px]"><Words text="Give your brand" /><br /><Words text="an AI team." start={3} className="text-white/45" /></h2>
              <p className="mt-6 max-w-[460px] text-[18px] leading-relaxed text-white/75">We&apos;re inviting Shopify brands in small groups. Leave your email and we&apos;ll be in touch.</p>
            </Reveal>
            <Reveal delay={120} className="lg:col-span-5">
              <HeroEmail source="home-close" align="left" tone="forest" />
              <p className="mt-4 text-[14px] text-white/65">
                <Link href="/start/brand" className="text-white underline underline-offset-4">Tell us about your store</Link> to be invited sooner · Free now: <Link href="/audit" className="text-white underline underline-offset-4">store audit</Link>, <Link href="/start/idea" className="text-white underline underline-offset-4">brand kit</Link>
              </p>
            </Reveal>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
