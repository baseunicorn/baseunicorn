import Link from "next/link";
import { BrandIcon, GenericIcon, ToolMark, type Tool } from "@/components/brand-logo";
import { CompanyGrid } from "@/components/company-grid";
import { CopyCommand } from "@/components/copy-command";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { HeroDemo } from "@/components/hero-demo";
import { Type } from "@/components/highlight";
import { LogoMark } from "@/components/logo";
import { PixelField } from "@/components/pixels";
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

/** Agents that run the company, and the infrastructure underneath. `tint` is the brand's own colour. */
const AGENTS: (Tool & { role: string; tint?: string })[] = [
  { name: "Claude Code", slug: "claude", role: "Default agent adapter", tint: "#d97757" },
  { name: "Codex", generic: "terminal", role: "Agent adapter" },
  { name: "Gemini CLI", slug: "googlegemini", role: "Agent adapter", tint: "#4f7cf0" },
  { name: "Anthropic API", slug: "anthropic", role: "Haiku for bulk work, Sonnet for reasoning" },
];
const INFRA: (Tool & { role: string; tint?: string })[] = [
  { name: "Paperclip", generic: "clip", role: "Company runtime" },
  { name: "Docker", slug: "docker", role: "One-command self-host", tint: "#1d63ed" },
  { name: "PostgreSQL", slug: "postgresql", role: "Brand data", tint: "#4169e1" },
  { name: "Redis", slug: "redis", role: "Background jobs", tint: "#ff4438" },
  { name: "Vercel", slug: "vercel", role: "Web front door" },
  { name: "GitHub", slug: "github", role: "MIT source" },
  { name: "PostHog", slug: "posthog", role: "Product analytics" },
  { name: "MCP", generic: "grid", role: "Supplier, compliance and brand graphs" },
];

const ROWS: [string, string, string, string, string][] = [
  ["You get", "12 AI departments", "One team, one layer", "~12 tools to wire up", "Your nights"],
  ["Who works", "Agents — you approve", "Their account manager", "You, across tabs", "You"],
  ["Compliance", "Cited, dated rules", "Rarely in scope", "Not covered", "Guesswork"],
  ["Pricing", "Free, or ₹999/mo", "₹1–5 lakh / month", "₹30k–1 lakh / month", "Free, until it isn't"],
  ["Audit trail", "Every decision logged", "Email threads", "Scattered", "None"],
];

/** Editorial section opener: index, label and a hairline that runs to the edge. */
function SectionHead({ n, label }: { n: string; label: string }) {
  return (
    <div className="flex items-center gap-4">
      <span className="label num text-[12px] text-accent-ink">{n}</span>
      <span className="eyebrow text-muted">{label}</span>
      <span aria-hidden className="h-px flex-1 bg-line" />
    </div>
  );
}

const Logo = ({ t, className }: { t: Tool & { tint?: string }; className: string }) =>
  t.slug ? <BrandIcon slug={t.slug} className={className} /> : <GenericIcon name={t.generic ?? "box"} className={className} />;

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-white text-ink">
      <Header />
      <main className="flex-1">
        {/* HERO */}
        <section className="relative isolate overflow-hidden">
          <PixelField className="[mask-image:radial-gradient(ellipse_70%_70%_at_30%_40%,#000_10%,transparent_75%)]" />
          <div className="mx-auto grid max-w-[1224px] grid-cols-[minmax(0,1fr)] gap-14 px-4 pb-20 pt-14 sm:px-8 xl:px-0 lg:grid-cols-[minmax(0,1fr)_470px] lg:gap-12 xl:grid-cols-[minmax(0,1fr)_560px] xl:gap-16 lg:pb-28 lg:pt-24">
            <div className="flex min-w-0 flex-col justify-between gap-12">
              <div className="flex flex-col gap-7">
                <p className="flex items-center gap-2.5 text-[13px] text-ink-2">
                  <span className="inline-flex h-6 items-center rounded-full border border-line bg-paper-2 px-2.5 label text-[11px] text-ink">v0.1</span>
                  Open source operating system for consumer brands
                </p>
                <h1 aria-label="You be the mogul. We run the rest." className="display text-[52px] min-[400px]:text-[60px] sm:text-[84px] lg:text-[76px] xl:text-[92px] leading-[0.95] text-ink">
                  <Type text="You be the mogul." />
                  <br />
                  <span className="text-ink-2"><Type text="We run " start={17} /></span>
                  <em className="text-accent"><Type text="the rest." start={24} /></em>
                </h1>
                <p className="max-w-[440px] text-[17px] leading-[1.65] text-ink-2">
                  Twelve AI departments take a product from formulation to fulfilment. They prepare the work; you approve anything that spends money, ships, or goes public.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <Link href="/start" className="btn btn-ink btn-lg">Get a free brand kit <span className="arrow">→</span></Link>
                  <Link href="/oss" className="btn btn-line btn-lg">Self-host it</Link>
                </div>
              </div>
              <CopyCommand label="Or install in one line" command={SITE.quickstart} />
            </div>
            <div className="min-w-0 lg:pt-6">
              <HeroDemo />
            </div>
          </div>
        </section>

        {/* STACK TICKER */}
        <section className="band">
          <div className="wrap-wide flex flex-col items-center gap-6 py-9 lg:flex-row lg:gap-10">
            <p className="shrink-0 eyebrow text-muted lg:w-[180px]">Plugs into the stack<br className="hidden lg:block" /> you already run</p>
            <div className="group/strip w-full overflow-hidden mask-fade-x">
              <div className="flex w-max animate-ticker [animation-direction:reverse] group-hover/strip:[animation-play-state:paused]">
                {[0, 1].map((k) => (
                  <ul key={k} className="flex shrink-0" aria-hidden={k === 1}>
                    {TOOLS.map((t) => (
                      <li key={t.name} className="flex h-10 shrink-0 items-center px-7 sm:px-9">
                        <ToolMark tool={t} iconClass="h-[18px] w-[18px]" className="text-[15px] font-semibold tracking-[-0.01em] text-ink/45 grayscale transition-colors duration-300 hover:text-ink" />
                      </li>
                    ))}
                  </ul>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* AGENTS + INFRA */}
        <section id="stack" className="scroll-mt-20">
          <div className="mx-auto max-w-[1224px] px-4 py-24 sm:px-8 xl:px-0 lg:py-32">
            <SectionHead n="01" label="Runtime" />
            <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-end">
              <h2 className="display text-[44px] sm:text-[60px] leading-[0.98]">Bring your own agent.<br /><em className="text-ink-2">Keep the whole stack.</em></h2>
              <p className="text-[15px] leading-[1.65] text-ink-2">Use the coding agent you already pay for. Everything underneath is open source, runs on your machine or your cloud, and exports as plain files.</p>
            </div>

            <div className="mt-14 grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
              <div className="card p-6 sm:p-7">
                <div className="flex items-baseline justify-between">
                  <p className="eyebrow text-muted">AI agents</p>
                  <p className="label text-[11px] text-muted">adapters</p>
                </div>
                <ul className="mt-5 divide-y divide-line border-y border-line">
                  {AGENTS.map((a) => (
                    <li key={a.name} className="group flex items-center gap-4 py-3.5">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] border border-line bg-white text-ink transition-colors" style={a.tint ? { color: a.tint } : undefined}>
                        <Logo t={a} className="h-[18px] w-[18px]" />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="text-[15px] font-semibold tracking-[-0.01em]">{a.name}</span>
                        <span className="text-[13px] text-muted">{a.role}</span>
                      </span>
                      {a.name === "Claude Code" && <span className="label text-[11px] text-accent-2">default</span>}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="card p-6 sm:p-7">
                <div className="flex items-baseline justify-between">
                  <p className="eyebrow text-muted">Infrastructure</p>
                  <p className="label text-[11px] text-muted">all self-hostable</p>
                </div>
                <ul className="mt-5 grid grid-cols-2 border-l border-t border-line sm:grid-cols-4">
                  {INFRA.map((t) => (
                    <li key={t.name} className="group flex flex-col gap-5 border-b border-r border-line p-4 transition-colors duration-200 hover:bg-paper-2">
                      <span className="text-ink-2 transition-colors duration-200" style={t.tint ? { color: t.tint } : undefined}>
                        <Logo t={t} className="h-6 w-6" />
                      </span>
                      <span className="flex flex-col gap-0.5">
                        <span className="text-[14px] font-semibold tracking-[-0.01em]">{t.name}</span>
                        <span className="text-[12px] leading-snug text-muted">{t.role}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* COMPANY */}
        <section id="company" className="band scroll-mt-20">
          <div className="mx-auto max-w-[1224px] px-4 py-24 sm:px-8 xl:px-0 lg:py-32">
            <SectionHead n="02" label="Your company" />
            <div className="mt-10"><CompanyGrid /></div>
          </div>
        </section>

        {/* STEPS */}
        <section id="steps" className="scroll-mt-20">
          <div className="mx-auto max-w-[1224px] px-4 py-24 sm:px-8 xl:px-0 lg:py-32">
            <SectionHead n="03" label="How it works" />
            <h2 className="mt-10 display text-[44px] sm:text-[60px] leading-[0.98]">Launch in <em className="text-accent">three</em> steps.</h2>
            <Steps />
          </div>
        </section>

        {/* COMPARE */}
        <section id="compare" className="band scroll-mt-20">
          <div className="mx-auto max-w-[1224px] px-4 py-24 sm:px-8 xl:px-0 lg:py-32">
            <SectionHead n="04" label="Compare" />
            <h2 className="mt-10 display text-[44px] sm:text-[60px] leading-[0.98]">What it replaces.</h2>
            <p className="mt-10 label text-[11px] uppercase tracking-[0.1em] text-muted sm:hidden">Swipe to compare →</p>
            <div className="mt-4 overflow-x-auto overflow-y-hidden no-scrollbar sm:mt-12 lg:mt-14">
              <table className="w-full min-w-[860px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-ink">
                    <th className="w-[160px] pb-4" />
                    <th className="w-[250px] pb-4">
                      <span className="flex items-center gap-2"><LogoMark className="h-5 w-5" /><span className="text-[15px] font-semibold tracking-[-0.02em]">mogul<span className="text-muted">os</span></span></span>
                    </th>
                    {["Agencies", "SaaS patchwork", "Doing it yourself"].map((h) => (
                      <th key={h} className="pb-4 text-[14px] font-medium text-muted">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="num">
                  {ROWS.map((r) => (
                    <tr key={r[0]} className="group border-b border-line transition-colors hover:bg-white">
                      <td className="py-4 pr-4 eyebrow text-muted">{r[0]}</td>
                      <td className="bg-white py-4 pl-4 pr-4 text-[15px] font-semibold text-ink shadow-[inset_1px_0_0_var(--color-line),inset_-1px_0_0_var(--color-line)]">
                        <span className="flex items-center gap-2.5">
                          <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-accent-2" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M3.5 8.5l3 3 6-7" /></svg>
                          {r[1]}
                        </span>
                      </td>
                      {[2, 3, 4].map((ci) => <td key={ci} className="px-4 py-4 text-[15px] text-ink-2">{r[ci]}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-right text-xs text-muted">Agency and SaaS figures are typical ranges for an early Indian D2C brand, not quotes.</p>
          </div>
        </section>

        {/* CTA */}
        <section className="relative isolate overflow-hidden">
          <PixelField className="[mask-image:radial-gradient(ellipse_60%_70%_at_50%_50%,#000_10%,transparent_75%)]" />
          <div className="mx-auto flex max-w-[1224px] flex-col items-center px-4 py-28 text-center sm:px-8 lg:py-40">
            <LogoMark className="h-9 w-9" />
            <h2 className="mt-8 display text-[48px] sm:text-[80px] leading-[0.95] text-balance">
              Give your brand <em className="text-accent">a company,</em>
              <br />
              <span className="text-ink-2">not another tool.</span>
            </h2>
            <p className="mt-6 max-w-md text-[16px] leading-[1.6] text-ink-2">Start with a free brand kit: names, cost-to-MRP, cited compliance and a 30-day plan. No card, about ten minutes.</p>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <Link href="/start/idea" className="btn btn-ink btn-lg">I have an idea <span className="arrow">→</span></Link>
              <Link href="/start/brand" className="btn btn-line btn-lg">I have a brand</Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
