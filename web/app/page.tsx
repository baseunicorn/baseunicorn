import Link from "next/link";
import { BoardInbox } from "@/components/board-inbox";
import { CopyCommand } from "@/components/copy-command";
import { Departments } from "@/components/departments";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { CATEGORIES, COUNTRIES } from "@/lib/catalog";
import { PACKS } from "@/lib/compliance";
import { COUNTS, SITE } from "@/lib/site";
import { PLANS } from "@/lib/plans";

const STEPS = [
  { n: "01", t: "Shape", d: "A brand kit in about ten minutes: names with trademark and domain checks, positioning, spec, cost-to-MRP, compliance checklist, suppliers, channel plan and a 30-day launch plan.", free: true },
  { n: "02", t: "Make", d: "Sourcing sends RFQs, compares quotes and tracks samples. Regulatory builds the licence pack and checks the label against cited rules. You approve each gate." },
  { n: "03", t: "Launch", d: "Commerce builds the Shopify store, payments and shipping. Growth lines up creators and the first ads. Nothing goes live without your stamp." },
  { n: "04", t: "Run", d: "A morning brief, then routines on autopilot: tickets, failed deliveries, reconciliation, reorders, creative tests, weekly KPIs." },
  { n: "05", t: "Scale", d: "New SKUs, channels and countries through packs. Same company, more departments switched on." },
];

const APPROVALS = [
  ["Spending money", "POs, ad budgets above your threshold, paid tools"],
  ["Messaging third parties", "suppliers, creators, customers outside templates"],
  ["Publishing", "content, prices, listings, refunds above threshold"],
  ["Signing or filing", "licences, trademarks, contracts, tax returns"],
];

const COMPARE = {
  cols: ["Mogul OS", "Agencies", "SaaS patchwork", "DIY"],
  rows: [
    ["Covers idea → product → compliance → channels → growth → ops", "yes", "partial", "partial", "you"],
    ["Who does the work", "AI departments + you approve", "Their team", "You, across ~12 tools", "You"],
    ["Monthly cost at launch", "Free self-host · from ₹999 hosted", "₹1–5 lakh+", "₹30k–1 lakh in subscriptions", "Your nights"],
    ["Compliance with cited sources", "yes", "rarely", "no", "no"],
    ["Audit trail of every decision", "yes", "no", "partial", "no"],
    ["You own the data and the playbook", "yes (open source)", "no", "partial", "yes"],
  ],
};

const STATS = [
  { n: "$824M", l: "India D2C funding in 2024, down from $1.6B in 2022", s: "Tracxn" },
  { n: "60–65%", l: "of brands stall between ₹1 and ₹50 crore", s: "industry estimates" },
  { n: ">70%", l: "depend on Meta for growth; 62% report creative fatigue", s: "industry survey" },
  { n: "~40", l: "vendors and tools to coordinate across 12 functions", s: "Mogul OS blueprint" },
];

function cell(v: string) {
  if (v === "yes") return <span className="text-mint font-semibold">●&nbsp;Yes</span>;
  if (v === "no") return <span className="text-muted">—</span>;
  if (v === "partial" || v === "rarely") return <span className="text-amber">◐&nbsp;{v}</span>;
  return v;
}

export default function Home() {
  const packCountries = new Set(PACKS.filter((p) => p.country !== "global").map((p) => p.country));
  return (
    <>
      <Header dark />
      <main className="flex-1">
        {/* HERO */}
        <section className="relative bg-ink text-paper overflow-hidden">
          <div aria-hidden className="absolute inset-0 halftone text-paper/[0.07] [mask-image:radial-gradient(ellipse_at_70%_30%,#000_10%,transparent_70%)]" />
          <div aria-hidden className="absolute -top-40 right-[-10%] h-[36rem] w-[36rem] rounded-full bg-saffron/25 blur-[140px]" />
          <div className="container-x relative pt-14 sm:pt-20 pb-16 sm:pb-24 grid lg:grid-cols-[1.08fr_1fr] gap-12 lg:gap-14 items-center">
            <div className="animate-rise">
              <div className="eyebrow text-muted-dark flex flex-wrap gap-x-3 gap-y-1">
                <span className="text-saffron">● open source</span>
                <span>{COUNTS.teams} departments</span>
                <span>{COUNTS.agents} agents</span>
                <span>{COUNTS.skills} skills</span>
              </div>
              <h1 className="display mt-6 text-[3.4rem] sm:text-[5rem] lg:text-[6.1rem] text-balance">
                You be the <em className="text-saffron">mogul.</em>
                <br />
                We&apos;ll run the rest.
              </h1>
              <p className="mt-6 max-w-xl text-lg text-paper/75 text-pretty">
                The open-source operating system a consumer brand runs on. Every department — sourcing to finance — is an AI agent team. You sit on the board and stamp the decisions. Any product, any country.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <Link href="/start/idea" className="btn btn-saffron text-base !py-4 !px-6">I have an idea →</Link>
                <Link href="/start/brand" className="btn btn-ghost text-base !py-4 !px-6">I have a brand →</Link>
              </div>
              <p className="mt-3 font-mono text-xs text-muted-dark">Free brand kit · no card · about 10 minutes</p>
              <div className="mt-10 max-w-xl">
                <CopyCommand label="Or hire the whole company in Paperclip" command={SITE.importCommand} />
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 font-mono text-[0.7rem] text-muted-dark">
                  <span>runs on Paperclip</span><span>· Claude</span><span>· Codex</span><span>· Gemini</span>
                </div>
              </div>
            </div>
            <div className="animate-rise [animation-delay:150ms]">
              <BoardInbox />
            </div>
          </div>
          <div className="dissolve-down" aria-hidden />
        </section>

        {/* INTEGRATIONS STRIP */}
        <section className="border-b border-line overflow-hidden">
          <div className="flex w-max animate-marquee py-4">
            {[0, 1].map((k) => (
              <div key={k} className="flex shrink-0 items-center gap-10 pr-10 font-mono text-sm text-muted" aria-hidden={k === 1}>
                {["Shopify", "Razorpay", "Meta Ads", "Google Ads", "Shiprocket", "Amazon", "Blinkit", "Zepto", "WhatsApp", "Paperclip", "Claude", "PostHog", "ONDC", "FoSCoS"].map((n) => (
                  <span key={n} className="flex items-center gap-10">{n}<span className="text-saffron">✳</span></span>
                ))}
              </div>
            ))}
          </div>
        </section>

        {/* PROBLEM */}
        <section className="container-x py-20 sm:py-28">
          <div className="grid lg:grid-cols-[1fr_1.2fr] gap-10 lg:gap-16">
            <div>
              <div className="eyebrow text-muted">The problem</div>
              <h2 className="display mt-4 text-5xl sm:text-6xl text-balance">Twelve jobs. Forty vendors. <em>One founder.</em></h2>
              <p className="mt-5 text-muted text-lg text-pretty">
                Building a consumer brand means juggling manufacturers, labs, packaging, regulators, the store, marketplaces, ads, creators, couriers and the books. Tools cover one layer each. Agencies cost lakhs. Most founders end up doing it all, badly, at midnight.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {STATS.map((s) => (
                <div key={s.n} className="ledger p-5">
                  <div className="display text-5xl">{s.n}</div>
                  <p className="mt-2 text-sm text-pretty">{s.l}</p>
                  <p className="mt-3 font-mono text-[0.65rem] text-muted uppercase tracking-wider">Source: {s.s}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="how" className="bg-paper-2 border-y border-line scroll-mt-16">
          <div className="container-x py-20 sm:py-28">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <div className="eyebrow text-muted">How it works</div>
                <h2 className="display mt-4 text-5xl sm:text-6xl">From napkin to autopilot.</h2>
              </div>
              <Link href="/start" className="btn btn-ink self-start md:self-auto">Start with the free kit →</Link>
            </div>
            <ol className="mt-12 grid md:grid-cols-5 gap-3">
              {STEPS.map((s, i) => (
                <li key={s.n} className={`relative rounded-2xl p-5 border ${i === 0 ? "bg-ink text-paper border-ink" : "bg-[#fbf8f1] border-line"}`}>
                  <div className="flex items-center justify-between">
                    <span className={`font-mono text-xs ${i === 0 ? "text-saffron" : "text-muted"}`}>STEP {s.n}</span>
                    {s.free && <span className="chip !border-saffron text-saffron !text-[0.6rem]">free</span>}
                  </div>
                  <h3 className="display text-4xl mt-6">{s.t}</h3>
                  <p className={`mt-3 text-sm text-pretty ${i === 0 ? "text-paper/75" : "text-muted"}`}>{s.d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* DEPARTMENTS */}
        <section id="departments" className="container-x py-20 sm:py-28 scroll-mt-16">
          <div className="max-w-2xl">
            <div className="eyebrow text-muted">The company</div>
            <h2 className="display mt-4 text-5xl sm:text-6xl text-balance">Twelve departments, <em>hired in one click.</em></h2>
            <p className="mt-5 text-muted text-lg text-pretty">
              Each department is a Paperclip team with a lead, specialists and skills written by operators — real thresholds, real decision rules. Pick one to see who works there.
            </p>
          </div>
          <div className="mt-14">
            <Departments />
          </div>
        </section>

        {/* APPROVALS */}
        <section className="bg-ink text-paper relative overflow-hidden">
          <div className="dissolve-down rotate-180" aria-hidden />
          <div className="container-x py-16 sm:py-24 grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="eyebrow text-muted-dark">Principle no. 1</div>
              <h2 className="display mt-4 text-5xl sm:text-7xl">Founder decides.<br /><em className="text-saffron">Agents do.</em></h2>
              <p className="mt-6 text-paper/70 text-lg max-w-lg text-pretty">
                Agents draft, compare, chase and reconcile around the clock. Anything irreversible lands in your inbox first — with the numbers, the source and the exact request.
              </p>
            </div>
            <ul className="space-y-3">
              {APPROVALS.map(([t, d], i) => (
                <li key={t} className="ledger-dark p-5 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-lg">{t}</div>
                    <div className="text-sm text-muted-dark">{d}</div>
                  </div>
                  <span className={`stamp shrink-0 ${i % 2 ? "text-saffron" : "text-mint"}`} style={{ mixBlendMode: "normal" }}>needs you</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="dissolve-down" aria-hidden />
        </section>

        {/* PACKS */}
        <section id="packs" className="container-x py-20 sm:py-28 scroll-mt-16">
          <div className="grid lg:grid-cols-[1fr_1.3fr] gap-10 lg:gap-16">
            <div>
              <div className="eyebrow text-muted">Any product, any country</div>
              <h2 className="display mt-4 text-5xl sm:text-6xl text-balance">A universal core. <em>Local packs.</em></h2>
              <p className="mt-5 text-muted text-lg text-pretty">
                About 70% of running a brand is the same everywhere. The rest — licences, label rules, tax, channels — lives in country × category packs. Every rule carries a source and an as-of date.
              </p>
              <div className="mt-8 space-y-3">
                {PACKS.map((p) => (
                  <div key={p.slug} className="ledger p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-mono text-sm font-medium truncate">{p.slug}</div>
                      <div className="text-xs text-muted truncate">{p.rules.length} rules · v{p.version} · as of {p.as_of}</div>
                    </div>
                    <span className="chip bg-mint-soft border-transparent shrink-0">live</span>
                  </div>
                ))}
                <div className="ledger p-4 flex items-center justify-between gap-3 border-dashed">
                  <div className="font-mono text-sm text-muted">in-beauty · us-supplements · us-beauty</div>
                  <span className="chip shrink-0">next</span>
                </div>
              </div>
            </div>
            <div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {CATEGORIES.map((c) => {
                  const live = Object.keys(c.packs).length > 0;
                  return (
                    <div key={c.slug} className={`rounded-xl border p-3.5 ${live ? "bg-ink text-paper border-ink" : "bg-[#fbf8f1] border-line"}`}>
                      <div className="text-xl" aria-hidden>{c.emoji}</div>
                      <div className="mt-2 text-sm font-semibold leading-tight">{c.name}</div>
                      <div className={`mt-1 font-mono text-[0.62rem] ${live ? "text-saffron" : "text-muted"}`}>{live ? `pack: ${Object.keys(c.packs).join(", ")}` : "core rules · pack soon"}</div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {COUNTRIES.filter((c) => c.code !== "OTHER").map((c) => (
                  <span key={c.code} className={`chip ${packCountries.has(c.code) ? "bg-saffron-soft border-transparent" : ""}`}>{c.flag} {c.name}</span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* COMPARE */}
        <section className="bg-paper-2 border-y border-line">
          <div className="container-x py-20 sm:py-28">
            <div className="eyebrow text-muted">Compare</div>
            <h2 className="display mt-4 text-5xl sm:text-6xl">The whole stack, <em>not one layer.</em></h2>
            <div className="mt-10 ledger overflow-x-auto">
              <table className="table-x min-w-[44rem]">
                <thead>
                  <tr>
                    <th className="w-[30%]"> </th>
                    {COMPARE.cols.map((c, i) => <th key={c} className={i === 0 ? "!text-ink" : ""}>{c}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {COMPARE.rows.map(([label, ...vals]) => (
                    <tr key={label}>
                      <td className="font-medium">{label}</td>
                      {vals.map((v, i) => <td key={i} className={i === 0 ? "bg-saffron-soft/60 font-medium" : "text-muted"}>{cell(v)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-muted">Agency and SaaS figures are typical ranges for an early Indian D2C brand, not quotes.</p>
          </div>
        </section>

        {/* PRICING TEASER */}
        <section className="container-x py-20 sm:py-28">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <div className="eyebrow text-muted">Pricing</div>
              <h2 className="display mt-4 text-5xl sm:text-6xl">Free to own. <em>Cheap to rent.</em></h2>
            </div>
            <Link href="/pricing" className="btn btn-ink self-start md:self-auto">See all plans →</Link>
          </div>
          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {PLANS.map((p) => (
              <div key={p.id} className={`rounded-2xl p-5 border ${p.highlight ? "bg-ink text-paper border-ink" : "ledger"}`}>
                <div className="font-mono text-xs uppercase tracking-wider opacity-70">{p.name}</div>
                <div className="display text-5xl mt-3">{p.inr}</div>
                <div className={`font-mono text-xs mt-1 ${p.highlight ? "text-muted-dark" : "text-muted"}`}>{p.usd}</div>
                <p className={`mt-4 text-sm ${p.highlight ? "text-paper/75" : "text-muted"}`}>{p.blurb}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="bg-ink text-paper relative overflow-hidden">
          <div className="dissolve-down rotate-180" aria-hidden />
          <div aria-hidden className="absolute inset-0 halftone text-saffron/[0.12] [mask-image:radial-gradient(ellipse_at_50%_100%,#000_0%,transparent_65%)]" />
          <div className="container-x relative py-20 sm:py-28 text-center">
            <h2 className="display text-5xl sm:text-7xl text-balance">Your brand kit is <em className="text-saffron">ten minutes</em> away.</h2>
            <p className="mt-5 text-paper/70 text-lg max-w-xl mx-auto">Names, numbers, compliance and a launch plan — free, shareable and yours to keep.</p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
              <Link href="/start/idea" className="btn btn-saffron text-base !py-4 !px-7">I have an idea →</Link>
              <Link href="/start/brand" className="btn btn-ghost text-base !py-4 !px-7">Audit my brand →</Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
