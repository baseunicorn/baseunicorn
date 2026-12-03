import Link from "next/link";
import { INFRA, STACK, ToolMark } from "@/components/brand-logo";
import { CompanyGrid } from "@/components/company-grid";
import { CopyCommand } from "@/components/copy-command";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { HeroDemo } from "@/components/hero-demo";
import { Hl, Type } from "@/components/highlight";
import { LogoMark } from "@/components/logo";
import { PixelBand, PixelField, Rails } from "@/components/pixels";
import { MorningBoard } from "@/components/morning-board";
import { SampleKits } from "@/components/sample-kits";
import { RunModes } from "@/components/run-modes";
import { StatusTag } from "@/components/status";
import { Steps } from "@/components/steps";
import { TwoPaths } from "@/components/two-paths";
import { SITE } from "@/lib/site";


const ROWS: [string, string, string, string, string][] = [
  ["You get", "12 AI departments", "One team, one layer", "~12 tools to wire up", "Your nights"],
  ["Who works", "Agents; you approve", "Their account manager", "You, across tabs", "You"],
  ["Compliance", "Cited, dated rules", "Rarely in scope", "Not covered", "Guesswork"],
  ["Pricing", "Free, or ₹999/mo", "₹1–5 lakh / month", "₹30k–1 lakh / month", "Free, until it isn't"],
  ["Audit trail", "Every decision logged", "Email threads", "Scattered", "None"],
];

const icons: Record<string, React.ReactNode> = {
  "You get": <path d="M2 6l6-4 6 4v6l-6 4-6-4z" />,
  "Who works": <><circle cx="8" cy="5" r="2.5" /><path d="M3 14c0-2.8 2.2-4.5 5-4.5s5 1.7 5 4.5" /></>,
  Compliance: <path d="M8 1.5l5.5 2v4.5c0 3.2-2.4 5.6-5.5 6.5-3.1-.9-5.5-3.3-5.5-6.5V3.5z" />,
  Pricing: <><path d="M2.5 8.5l6-6h5v5l-6 6z" /><circle cx="10.5" cy="5.5" r="1" /></>,
  "Audit trail": <><path d="M3.5 2h9v12h-9z" /><path d="M5.5 5h5M5.5 8h5M5.5 11h3" /></>,
};

export default function Home() {
  return (
    <>
      <main className="flex-1">
        {/* HERO + TICKER (shared pixel background) */}
        <div className="relative isolate overflow-hidden bg-blue text-white">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(60%_80%_at_12%_8%,#005c3a_0%,#005c3a_40%,transparent_100%)]" />
          <PixelField />
          <Rails />
          <section>
            <Header tone="blue" />
            <div className="mx-auto grid max-w-[1224px] grid-cols-[minmax(0,1fr)] gap-12 px-4 pb-16 pt-10 sm:px-8 xl:px-0 lg:grid-cols-[530px_minmax(0,1fr)] lg:gap-0 lg:pb-[53px] lg:pt-[60px]">
              <div className="flex min-w-0 flex-col justify-between gap-16 lg:pt-[78px]">
                <div data-quiet className="flex flex-col gap-6 lg:pr-[40px]">
                  <h1 aria-label="The operating system your brand runs on." className="display text-[22px] min-[400px]:text-[26px] sm:text-[40px] leading-[1.1] text-white/60 whitespace-nowrap">
                    <Type text="The operating system" />
                    <br />
                    <Hl animate delay={21}><span className="text-white"><Type text="your brand runs on" start={21} className="tw-caret" /></span></Hl>
                  </h1>
                  <p className="text-base leading-[1.6] text-white max-w-[440px] text-pretty">
                    Every department of your brand, from customer support and shipping to stock, money and ads, is a team of AI agents. You approve anything that matters: spending, prices, messages to customers. The rest runs on its own. <span className="text-white/70">Any product, any country. Open source.</span>
                  </p>
                </div>
                <div data-quiet className="flex flex-col gap-4">
                  <div className="flex flex-wrap gap-3">
                    <Link href="/start/idea" className="btn btn-white btn-lg">Get my free brand kit →</Link>
                    <Link href="/start/brand" className="btn btn-glass btn-lg">I already sell</Link>
                  </div>
                  <p className="label text-xs leading-[1.7] text-white/60">Brand kit: free, no card, about 2 minutes · Store audit and ops agents: early access · <Link href="/oss" className="underline decoration-white/40 underline-offset-2 hover:text-white">self-host instead</Link></p>
                </div>
              </div>
              <div className="min-w-0 lg:pl-10 lg:pt-[78px]">
                <HeroDemo />
              </div>
            </div>
          </section>

          <section>
            <div className="wrap-wide pt-11">
              <p className="text-center display text-lg leading-[1.6] text-white">Connectors we&apos;re building, Shopify first</p>
              <div className="group/strip mt-[46px] overflow-hidden mask-fade-x">
                <div className="flex w-max animate-ticker [animation-direction:reverse] group-hover/strip:[animation-play-state:paused]">
                  {[0, 1].map((k) => (
                    <ul key={k} className="flex shrink-0" aria-hidden={k === 1}>
                      {STACK.map((t) => (
                        <li key={t.name} className="flex h-16 shrink-0 items-center justify-center px-9 sm:px-12">
                          <ToolMark tool={t} iconClass="h-6 w-6" className="display text-[22px] tracking-[-0.03em] text-white" />
                        </li>
                      ))}
                    </ul>
                  ))}
                </div>
              </div>
              <div className="mx-auto mt-10 flex max-w-[1224px] flex-col items-center gap-5 border-t border-white/20 px-4 pt-8 sm:px-8 xl:flex-row xl:justify-between xl:px-0">
                <p className="shrink-0 label text-sm text-white/60">Runs on open infrastructure</p>
                <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-4 xl:justify-end">
                  {INFRA.map((t) => (
                    <li key={t.name}><ToolMark tool={t} iconClass="h-[18px] w-[18px]" className="label text-sm text-white/80" /></li>
                  ))}
                </ul>
              </div>
            </div>
            <PixelBand top="#00774b" bottom="#ffffff" className="mt-14" />
          </section>
        </div>

        {/* TWO PATHS */}
        <section id="start" className="bg-white scroll-mt-4">
          <div className="mx-auto max-w-[1224px] px-4 pb-20 pt-20 sm:px-8 xl:px-0 lg:pb-[120px] lg:pt-[120px]">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <h2 className="display text-[35px] sm:text-[48px] leading-none text-ink">Two Ways In</h2>
              <p className="max-w-[440px] text-base leading-[1.6] text-ink/70">Still shaping an idea? Start with the free tools. Already selling? Your store is where the agents earn their keep. Each item says whether you can use it today.</p>
            </div>
            <div className="mt-12 lg:mt-[68px]"><TwoPaths /></div>
          </div>
        </section>

        {/* COMPANY */}
        <section id="company" className="bg-white scroll-mt-4">
          <div className="mx-auto max-w-[1336px] border-x border-t border-line px-4 py-20 sm:px-8 lg:px-[56px] lg:pb-[136px] lg:pt-[132px]">
            <CompanyGrid />
          </div>
        </section>

        {/* SAMPLE KITS */}
        <section id="kits" className="bg-white scroll-mt-4">
          <div className="mx-auto max-w-[1336px] border-x border-t border-line px-4 py-20 sm:px-8 lg:px-[56px] lg:py-[120px]">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <h2 className="display text-[35px] sm:text-[48px] leading-none text-ink">See A Kit<br />Before You Start</h2>
              <p className="max-w-[440px] text-base leading-[1.6] text-ink/70">Try a sample kit. Pick a product, then a place to sell it, and see exactly who takes what from every pack and what you keep, before you spend a rupee.</p>
            </div>
            <div className="mt-12 lg:mt-[68px]"><SampleKits /></div>
          </div>
        </section>

        {/* STEPS */}
        <section id="steps" className="relative isolate overflow-hidden bg-blue text-white scroll-mt-4">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(60%_80%_at_12%_8%,#005c3a_0%,#005c3a_45%,transparent_100%)]" />
          <PixelField seed={21} crown={false} />
          <Rails />
          <div className="mx-auto max-w-[1224px] px-4 pb-16 pt-20 sm:px-8 xl:px-0 lg:pb-[126px] lg:pt-[120px]">
            <h2 data-quiet className="text-center display text-[35px] sm:text-[48px] leading-none text-white">How It Works</h2>
            <Steps />
          </div>
        </section>

        {/* MORNING */}
        <section id="morning" className="bg-white scroll-mt-4">
          <div className="mx-auto max-w-[1224px] px-4 pt-20 sm:px-8 xl:px-0 lg:pt-[120px]">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <StatusTag s="early" className="mb-5" />
                <h2 className="display text-[35px] sm:text-[48px] leading-none text-ink">Your Morning,<br />Five Minutes</h2>
              </div>
              <p className="max-w-[440px] text-base leading-[1.6] text-ink/70">With your store connected, your teams work overnight and you get one brief and one inbox. Anything that spends money, changes a price, orders stock or messages a customer waits for your yes. Demo brand, made-up numbers: try approving one.</p>
            </div>
            <div className="mt-12 lg:mt-[68px]"><MorningBoard /></div>
          </div>
        </section>

        {/* COMPARE */}
        <section id="compare" className="bg-white scroll-mt-4">
          <div className="mx-auto max-w-[1224px] px-4 py-20 sm:px-8 xl:px-0 lg:py-[120px]">
            <h2 className="display text-[35px] sm:text-[48px] leading-none text-ink">How BaseUnicorn Compares</h2>
            <p className="mt-10 label text-xs text-ink/50 sm:hidden">Swipe to compare →</p>
            <div className="mt-4 overflow-x-auto overflow-y-hidden pb-3 pt-2 sm:mt-12 lg:mt-[68px]">
              <div className="grid grid-cols-[132px_210px_repeat(3,minmax(190px,1fr))] border border-line sm:grid-cols-[188px_259px_repeat(3,minmax(220px,1fr))]">
                <div className="flex flex-col">
                  <div className="h-[60px] border-b border-line bg-paper-2" />
                  {ROWS.map(([label]) => (
                    <div key={label} className="flex h-[60px] items-center gap-2 border-b border-line px-5 display text-[17px] leading-[1.2] text-black/70 last:border-b-0">
                      <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>{icons[label]}</svg>
                      {label}
                    </div>
                  ))}
                </div>
                <div className="relative">
                  <div aria-hidden className="absolute inset-0 bg-[repeating-linear-gradient(-45deg,#010101_0_1px,transparent_1px_4px)]" />
                  <div className="relative z-10 flex -translate-x-1.5 -translate-y-1.5 flex-col border border-ink bg-white">
                    <div className="flex h-[60px] items-center gap-2 bg-ink px-5 text-white">
                      <LogoMark className="h-5 w-5" /> <span className="display text-lg">base<span className="opacity-60">unicorn</span></span>
                    </div>
                    {ROWS.map((r) => (
                      <div key={r[0]} className="flex h-[60px] items-center border-b border-line px-5 display text-[17px] leading-[1.2] text-ink last:border-b-0">{r[1]}</div>
                    ))}
                  </div>
                </div>
                {["Agencies", "SaaS patchwork", "Doing it yourself"].map((h, ci) => (
                  <div key={h} className="flex flex-col border-l border-line">
                    <div className="flex h-[60px] items-center gap-2 border-b border-line bg-paper-2 px-5">
                      <span className="display text-lg text-black">vs</span>
                      <span className="text-sm font-bold tracking-[-0.04em]">{h}</span>
                    </div>
                    {ROWS.map((r) => (
                      <div key={r[0]} className="flex h-[60px] items-center border-b border-line px-5 display text-[17px] leading-[1.2] text-black/70 last:border-b-0">{r[ci + 2]}</div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            <div className="relative mt-16 overflow-hidden bg-blue text-white">
              <PixelField seed={5} crown={false} cell={6} />
              <BannerPixels />
              <div className="relative flex flex-col gap-6 px-6 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-10">
                <div>
                  <h3 className="display text-[28px] sm:text-[32px] leading-[1.1]">Get Your Free Brand Kit</h3>
                  <p className="mt-2 text-sm text-white/70">Names, cost-to-MRP, cited compliance and a 30-day plan. No card, about two minutes.</p>
                </div>
                <Link href="/start/idea" className="btn btn-ink shrink-0 self-start sm:self-auto">Get Started</Link>
              </div>
            </div>
            <p className="mt-4 text-right text-xs text-ink/70">The BaseUnicorn column is the product as designed: the brand kit is live today, the ops agents are in early access. *Agency and SaaS figures are typical ranges for an early Indian D2C brand, not quotes.</p>
          </div>
        </section>

        {/* RUN IT YOUR WAY */}
        <section id="run" className="bg-white scroll-mt-4">
          <div className="mx-auto max-w-[1224px] border-t border-line px-4 pb-20 pt-20 sm:px-8 xl:px-0 lg:pb-[120px] lg:pt-[120px]">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <h2 className="display text-[35px] sm:text-[48px] leading-none text-ink">Free To Own,<br />Paid To Run</h2>
              <p className="max-w-[440px] text-base leading-[1.6] text-ink/70">All of it is open source under the MIT licence, with nothing held back. Run it free on your laptop or your own server, or pay for Cloud to keep it running 24/7 for you.</p>
            </div>
            <div className="mt-12 lg:mt-[68px]"><RunModes /></div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/pricing" className="btn btn-ink">See plans</Link>
              <Link href="/oss" className="btn border border-line hover:border-ink">How to run it yourself</Link>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="relative isolate overflow-hidden bg-blue text-white">
          <PixelBand top="#ffffff" bottom="#00774b" seed={9} />
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(60%_80%_at_12%_8%,#005c3a_0%,#005c3a_45%,transparent_100%)]" />
          <PixelField seed={13} />
          <Rails />
          <div className="mx-auto flex max-w-[1224px] flex-col items-center px-4 py-24 text-center sm:px-8 lg:py-[150px]">
            <h2 data-quiet className="display text-[35px] sm:text-[58px] leading-[0.95] sm:leading-[0.9] text-white/80 text-balance">
              Give your brand <Hl><span className="text-white">a company</span></Hl>
              <br />
              not another tool
            </h2>
            <div className="mt-[72px] flex w-full max-w-[620px] flex-col items-center gap-8 [&>div]:items-center">
              <div className="flex flex-wrap justify-center gap-3">
                <Link href="/start/idea" className="btn btn-white">Get my free brand kit →</Link>
                <Link href="/start/brand" className="btn btn-glass">I already sell</Link>
              </div>
              <CopyCommand label="Or self-host: paste this into your terminal" command={SITE.quickstart} />
            </div>
          </div>
          <PixelBand top="#00774b" bottom="#010101" seed={17} />
        </section>
      </main>
      <Footer />
    </>
  );
}

/** Pixel clusters on the banner's left and right edges. */
function BannerPixels() {
  const left = ["0,0", "1,0", "0,1", "0,2", "2,1"];
  const right = ["4,1", "4,2", "3,2", "4,3", "2,3", "3,4", "4,4"];
  return (
    <>
      <svg aria-hidden viewBox="0 0 5 5" className="absolute left-0 top-0 h-[60px] w-[60px] text-white" shapeRendering="crispEdges">
        {left.map((p) => { const [x, y] = p.split(",").map(Number); return <rect key={p} x={x} y={y} width="1" height="1" fill="currentColor" />; })}
      </svg>
      <svg aria-hidden viewBox="0 0 5 5" className="absolute bottom-0 right-0 h-[60px] w-[60px] text-white" shapeRendering="crispEdges">
        {right.map((p) => { const [x, y] = p.split(",").map(Number); return <rect key={p} x={x} y={y} width="1" height="1" fill="currentColor" />; })}
      </svg>
    </>
  );
}
