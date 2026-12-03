import type { Metadata } from "next";
import { CopyCommand } from "@/components/copy-command";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Hl } from "@/components/highlight";
import { PixelField } from "@/components/pixels";
import { COUNTS, SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Open source", description: "Self-host Mogul OS in minutes. MIT licensed." };

const TREE: [string, string][] = [
  ["company/", "The Paperclip company: 12 teams, 34 agents, 106 skills, country × category packs"],
  ["mcp/", "compliance-engine, supplier-graph and brand-graph MCP servers (TypeScript)"],
  ["web/", "This site: brand kit, sign-up, approvals inbox (Next.js, Prisma, BullMQ)"],
  ["deploy/", "docker compose — Paperclip, web, worker, Postgres, Redis"],
  ["docs/", "PRD, architecture, specs, build plan, licensing"],
];

const CONTRIB: [string, string, string][] = [
  ["01", "Add a pack", "Your country × category: licences, label rules, tax, channels. At least 10 rules, each with a source URL and as-of date, reviewed by someone from that market."],
  ["02", "Sharpen a skill", "Replace adjectives with numbers. Real thresholds, decision rules and approval text from running a brand."],
  ["03", "Add a verified supplier", "Manufacturers, labs and packaging vendors you have worked with — with licence numbers anyone can verify."],
];

export default function OssPage() {
  return (
    <>
      <main className="flex-1">
        <section className="relative isolate overflow-hidden text-white">
          <PixelField seed={19} />
          <Header tone="blue" />
          <div className="wrap grid gap-12 pb-20 pt-12 lg:grid-cols-[1fr_1fr] lg:pt-20">
            <div className="flex flex-col gap-6">
              <p className="eyebrow flex items-center gap-2 text-white/50"><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent-2 shadow-[0_0_10px_#3ee6ff]" />MIT · Self-host</p>
              <h1 className="display text-[38px] sm:text-[60px] leading-[1.02] text-white/55">Own the whole<br /><Hl><span>company</span></Hl></h1>
              <p className="max-w-md text-[17px] leading-[1.65] text-white/65">The agents, skills, compliance packs, MCP servers and this web app are all open. Run it on your laptop or your own cloud.</p>
              <a href={SITE.repoUrl} target="_blank" rel="noreferrer" className="btn btn-white self-start">Star on GitHub ↗</a>
            </div>
            <div className="glass flex flex-col gap-8 p-6">
              <CopyCommand agents={false} label="1 · Start Paperclip (Node 20+, non-root user)" command="npx paperclipai onboard --yes" />
              <CopyCommand agents={false} label="2 · Get the package" command={SITE.cloneCommand} />
              <CopyCommand agents={false} label="3 · Import Mogul OS" command={SITE.importCommand} />
              <CopyCommand label="…or run everything with Docker" command="docker compose -f deploy/docker-compose.yml --profile core up" />
            </div>
          </div>
        </section>

        <section className="wrap grid gap-12 py-20 lg:grid-cols-[1fr_1fr] lg:py-28">
          <div>
            <h2 className="display text-[36px] sm:text-[48px] leading-none text-ink">What&apos;s inside</h2>
            <div className="panel mt-10 overflow-hidden">
              {TREE.map(([p, d]) => (
                <div key={p} className="grid grid-cols-[110px_1fr] border-b border-line last:border-b-0">
                  <div className="flex items-center border-r border-line bg-paper-2 px-4 py-4 label text-sm text-accent">{p}</div>
                  <div className="px-4 py-4 text-sm text-ink/70">{d}</div>
                </div>
              ))}
            </div>
            <dl className="mt-10 flex gap-10">
              {([["Teams", COUNTS.teams], ["Agents", COUNTS.agents], ["Skills", COUNTS.skills]] as const).map(([l, n]) => (
                <div key={l}><dd className="display text-[52px] leading-none text-signal">{n}</dd><dt className="mt-3 label text-xs uppercase tracking-[0.12em] text-muted">{l}</dt></div>
              ))}
            </dl>
          </div>
          <div id="contribute" className="scroll-mt-6">
            <h2 className="display text-[35px] sm:text-[48px] leading-none text-ink">Contribute</h2>
            <ul className="mt-10 grid gap-4">
              {CONTRIB.map(([n, t, d]) => (
                <li key={t}>
                  <div className="glow-card flex gap-4 p-5">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-gradient-to-b from-accent/25 to-accent-2/5 label text-sm text-[#c9c1ff]">{n}</span>
                    <div>
                      <p className="text-[17px] font-semibold tracking-[-0.02em] text-ink">{t}</p>
                      <p className="mt-2 text-sm text-ink/60">{d}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div id="disclaimer" className="mt-10 scroll-mt-6 border-l-2 border-accent pl-4 text-sm text-ink/70">
              <b className="text-ink">Disclaimer.</b> Mogul OS is not legal, tax or regulatory advice. Agents prepare the work; humans decide. Every compliance finding shows its source and date, and unverified rules are labelled.
            </div>
            <div id="privacy" className="mt-6 scroll-mt-6 border-l-2 border-line pl-4 text-sm text-ink/70">
              <b className="text-ink">Privacy.</b> Self-hosted, your brand data never leaves your instance. On this site, kits are stored only to show them back to you; we use privacy-friendly analytics when enabled and never sell data.
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
