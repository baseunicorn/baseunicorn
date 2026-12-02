import Link from "next/link";
import { BrandIcon, GenericIcon, ToolMark, type Tool } from "@/components/brand-logo";
import { CompanyGrid } from "@/components/company-grid";
import { CopyCommand } from "@/components/copy-command";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { HeroDemo } from "@/components/hero-demo";
import { Hl, Type } from "@/components/highlight";
import { LogoMark } from "@/components/logo";
import { Aurora, PixelField } from "@/components/pixels";
import { Steps } from "@/components/steps";
import { SITE } from "@/lib/site";

/** Commerce stack MogulOS plugs into. Brands without a Simple Icons mark get a neutral glyph. */
const TOOLS: Tool[] = [
  { name: "Shopify", slug: "shopify" },
  { name: "Razorpay", slug: "razorpay" },
  { name: "Meta Ads", slug: "meta" },
  { name: "Google Ads", slug: "googleads" },
  { name: "Shiprocket", generic: "box" },
  { name: "Amazon", generic: "bag" },
  { name: "Flipkart", generic: "bag" },
  { name: "Blinkit", generic: "bolt" },
  { name: "Zepto", generic: "bolt" },
  { name: "WhatsApp", slug: "whatsapp" },
  { name: "PostHog", slug: "posthog" },
  { name: "ONDC", generic: "grid" },
  { name: "FoSCoS", generic: "shield" },
];

/** Agents that run the company, and the infrastructure underneath. */
const AGENTS: (Tool & { role: string })[] = [
  { name: "Claude Code", slug: "claude", role: "Default agent adapter" },
  { name: "Codex", generic: "terminal", role: "Agent adapter" },
  { name: "Gemini CLI", slug: "googlegemini", role: "Agent adapter" },
  { name: "Anthropic API", slug: "anthropic", role: "Haiku + Sonnet models" },
];
const INFRA: (Tool & { role: string })[] = [
  { name: "Paperclip", generic: "clip", role: "Company runtime" },
  { name: "Docker", slug: "docker", role: "One-command self-host" },
  { name: "PostgreSQL", slug: "postgresql", role: "Brand data" },
  { name: "Redis", slug: "redis", role: "Background jobs" },
  { name: "Vercel", slug: "vercel", role: "Web front door" },
  { name: "GitHub", slug: "github", role: "MIT source" },
  { name: "PostHog", slug: "posthog", role: "Product analytics" },
  { name: "MCP", generic: "grid", role: "Supplier, compliance, brand graphs" },
];

const ROWS: [string, string, string, string, string][] = [
  ["You get", "12 AI departments", "One team, one layer", "~12 tools to wire up", "Your nights"],
  ["Who works", "Agents — you approve", "Their account manager", "You, across tabs", "You"],
  ["Compliance", "Cited, dated rules", "Rarely in scope", "Not covered", "Guesswork"],
  ["Pricing", "Free, or ₹999/mo", "₹1–5 lakh / month", "₹30k–1 lakh / month", "Free, until it isn't"],
  ["Audit trail", "Every decision logged", "Email threads", "Scattered", "None"],
];

const Eyebrow = ({ children }: { children: React.ReactNode }) => (
  <p className="eyebrow flex items-center gap-2 text-white/50">
    <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent-2 shadow-[0_0_10px_#3ee6ff] [animation:pulse-dot_2.4s_ease-in-out_infinite]" />
    {children}
  </p>
);

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-void text-white">
      <main className="flex-1">
        {/* HERO */}
        <div className="relative isolate overflow-hidden">
          <PixelField />
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-b from-transparent to-void" />
          <section>
            <Header tone="blue" />
            <div className="mx-auto grid max-w-[1224px] grid-cols-[minmax(0,1fr)] gap-14 px-4 pb-20 pt-12 sm:px-8 xl:px-0 lg:grid-cols-[520px_minmax(0,1fr)] lg:gap-0 lg:pb-24 lg:pt-[72px]">
              <div className="flex min-w-0 flex-col justify-between gap-14 lg:pt-16">
                <div className="flex flex-col gap-7 lg:pr-10">
                  <Eyebrow>Open-source · MIT · 12 AI departments</Eyebrow>
                  <h1 aria-label="You be the mogul. We run the rest." className="display text-[40px] min-[400px]:text-[46px] sm:text-[64px] leading-[1.02] text-white/55">
                    <Type text="You be the " />
                    <span className="text-white"><Type text="mogul." start={11} /></span>
                    <br />
                    <Type text="We run " start={18} />
                    <span className="text-signal-anim drop-shadow-[0_0_30px_rgba(139,123,255,0.45)]">the rest</span>
                    <span className="tw-caret" />
                  </h1>
                  <p className="max-w-[420px] text-[17px] leading-[1.65] text-white/65">
                    The operating system for consumer brands. AI departments run formulation to fulfilment. You approve, they execute.
                  </p>
                </div>
                <CopyCommand label="Install in one line" command={SITE.quickstart} />
              </div>
              <div className="min-w-0 lg:pl-12 lg:pt-16">
                <HeroDemo />
              </div>
            </div>
          </section>
        </div>

        {/* STACK TICKER */}
        <section className="relative">
          <div className="beam" />
          <div className="wrap-wide py-14">
            <p className="text-center eyebrow text-white/40">Plugs into the stack you already run</p>
            <div className="group/strip mt-9 overflow-hidden mask-fade-x">
              <div className="flex w-max animate-ticker [animation-direction:reverse] group-hover/strip:[animation-play-state:paused]">
                {[0, 1].map((k) => (
                  <ul key={k} className="flex shrink-0" aria-hidden={k === 1}>
                    {TOOLS.map((t) => (
                      <li key={t.name} className="flex h-14 shrink-0 items-center px-8 sm:px-11">
                        <ToolMark tool={t} iconClass="h-6 w-6" className="text-[19px] font-medium tracking-[-0.02em] text-white/45 transition-colors duration-300 hover:text-white" />
                      </li>
                    ))}
                  </ul>
                ))}
              </div>
            </div>
          </div>
          <div className="beam" />
        </section>

        {/* AGENTS + INFRA */}
        <section id="stack" className="relative isolate overflow-hidden scroll-mt-4">
          <Aurora />
          <div className="mx-auto max-w-[1224px] px-4 py-24 sm:px-8 xl:px-0 lg:py-[128px]">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <Eyebrow>Runtime</Eyebrow>
                <h2 className="mt-5 display text-[36px] sm:text-[52px] leading-[1.02]">
                  Your agents. <span className="text-white/45">Open infrastructure.</span>
                </h2>
              </div>
              <p className="max-w-[380px] text-[15px] leading-[1.6] text-white/55">Bring the coding agent you already use. Everything underneath is open source and self-hostable.</p>
            </div>

            <div className="mt-14 grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
              <div className="glow-card p-6 sm:p-8">
                <p className="label text-xs text-white/40">AI agents</p>
                <ul className="mt-6 flex flex-col gap-2">
                  {AGENTS.map((a) => (
                    <li key={a.name} className="flex items-center gap-4 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3.5">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/10 bg-gradient-to-b from-white/10 to-white/[0.02] text-white">
                        {a.slug ? <BrandIcon slug={a.slug} className="h-5 w-5" /> : <GenericIcon name={a.generic ?? "box"} className="h-5 w-5" />}
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span className="text-[15px] font-semibold tracking-[-0.01em]">{a.name}</span>
                        <span className="text-[13px] text-white/45">{a.role}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="glow-card p-6 sm:p-8">
                <p className="label text-xs text-white/40">Infrastructure</p>
                <ul className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {INFRA.map((t) => (
                    <li key={t.name} className="group flex flex-col items-start gap-4 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 transition-colors duration-300 hover:border-accent/40 hover:bg-accent/[0.06]">
                      <span className="text-white/80 transition-colors group-hover:text-white">
                        {t.slug ? <BrandIcon slug={t.slug} className="h-7 w-7" /> : <GenericIcon name={t.generic ?? "box"} className="h-7 w-7" />}
                      </span>
                      <span className="flex flex-col gap-0.5">
                        <span className="text-[14px] font-semibold tracking-[-0.01em]">{t.name}</span>
                        <span className="text-[12px] leading-snug text-white/40">{t.role}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* COMPANY */}
        <section id="company" className="relative scroll-mt-4">
          <div className="beam" />
          <div className="mx-auto max-w-[1336px] px-4 py-24 sm:px-8 lg:px-[56px] lg:py-[128px]">
            <CompanyGrid />
          </div>
        </section>

        {/* STEPS */}
        <section id="steps" className="relative isolate overflow-hidden scroll-mt-4">
          <PixelField />
          <div className="mx-auto max-w-[1224px] px-4 py-24 sm:px-8 xl:px-0 lg:py-[128px]">
            <div className="flex flex-col items-center text-center">
              <Eyebrow>How it works</Eyebrow>
              <h2 className="mt-5 display text-[36px] sm:text-[52px] leading-none">Launch in three steps</h2>
            </div>
            <Steps />
          </div>
        </section>

        {/* COMPARE */}
        <section id="compare" className="relative scroll-mt-4">
          <div className="beam" />
          <div className="mx-auto max-w-[1224px] px-4 py-24 sm:px-8 xl:px-0 lg:py-[128px]">
            <Eyebrow>Compare</Eyebrow>
            <h2 className="mt-5 display text-[36px] sm:text-[52px] leading-none">How Mogul OS compares</h2>
            <div className="mt-12 overflow-x-auto overflow-y-hidden pb-3 pt-2 no-scrollbar lg:mt-16">
              <div className="grid min-w-[860px] grid-cols-[150px_230px_repeat(3,minmax(170px,1fr))] sm:grid-cols-[180px_260px_repeat(3,minmax(200px,1fr))]">
                <div className="flex flex-col">
                  <div className="h-[64px]" />
                  {ROWS.map(([label]) => (
                    <div key={label} className="flex h-[60px] items-center border-t border-white/[0.07] px-4 label text-[13px] text-white/45">{label}</div>
                  ))}
                </div>
                <div className="relative rounded-2xl p-px [background:linear-gradient(180deg,rgba(139,123,255,0.8),rgba(62,230,255,0.35)_60%,rgba(255,255,255,0.05))] shadow-[0_30px_80px_-30px_rgba(139,123,255,0.6)]">
                  <div className="flex h-full flex-col rounded-[15px] bg-void-2">
                    <div className="flex h-[63px] items-center gap-2.5 px-5">
                      <LogoMark className="h-5 w-5" /> <span className="display text-lg">mogul<span className="text-white/50">os</span></span>
                    </div>
                    {ROWS.map((r) => (
                      <div key={r[0]} className="flex h-[60px] items-center gap-2.5 border-t border-white/[0.07] px-5 text-[15px] font-medium text-white">
                        <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-accent-2" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="M3.5 8.5l3 3 6-7" /></svg>
                        {r[1]}
                      </div>
                    ))}
                  </div>
                </div>
                {["Agencies", "SaaS patchwork", "Doing it yourself"].map((h, ci) => (
                  <div key={h} className="flex flex-col">
                    <div className="flex h-[64px] items-center px-5 text-sm font-semibold text-white/70">{h}</div>
                    {ROWS.map((r) => (
                      <div key={r[0]} className="flex h-[60px] items-center border-t border-white/[0.07] px-5 text-[15px] text-white/45">{r[ci + 2]}</div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-4 text-right text-xs text-white/35">*Agency and SaaS figures are typical ranges for an early Indian D2C brand, not quotes.</p>

            <div className="glow-card relative mt-16 overflow-hidden">
              <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(80%_140%_at_0%_0%,rgba(139,123,255,0.25),transparent_60%),radial-gradient(60%_120%_at_100%_100%,rgba(62,230,255,0.14),transparent_60%)]" />
              <div className="relative flex flex-col gap-6 px-6 py-9 sm:flex-row sm:items-center sm:justify-between sm:px-10">
                <div>
                  <h3 className="display text-[28px] sm:text-[34px] leading-[1.1]">Get your free brand kit</h3>
                  <p className="mt-2 text-sm text-white/55">Names, cost-to-MRP, cited compliance and a 30-day plan. No card, about ten minutes.</p>
                </div>
                <Link href="/start" className="btn btn-signal shrink-0 self-start sm:self-auto">
                  Get started
                  <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="M3 8h10M9 4l4 4-4 4" /></svg>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="relative isolate overflow-hidden">
          <PixelField />
          <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.06] shadow-[inset_0_0_120px_rgba(139,123,255,0.18)]" />
          <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[820px] w-[820px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.04]" />
          <div className="beam" />
          <div className="mx-auto flex max-w-[1224px] flex-col items-center px-4 py-28 text-center sm:px-8 lg:py-[160px]">
            <h2 className="display text-[38px] sm:text-[64px] leading-[1] text-white/55 text-balance">
              Give your brand <Hl><span>a company</span></Hl>
              <br />
              not another tool
            </h2>
            <div className="mt-16 flex flex-col items-center gap-8 [&>div]:items-center">
              <CopyCommand label="Install in one line" command={SITE.quickstart} />
              <div className="flex flex-wrap justify-center gap-3">
                <Link href="/start/idea" className="btn btn-white">I have an idea</Link>
                <Link href="/start/brand" className="btn btn-glass">I have a brand</Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
