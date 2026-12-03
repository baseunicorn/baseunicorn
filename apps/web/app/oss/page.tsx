import type { Metadata } from "next";
import { CopyCommand } from "@/components/copy-command";
import { Footer } from "@/components/footer";
import { Hl, Nubs } from "@/components/highlight";
import { HeroFrame } from "@/components/page-shell";
import { RunModes } from "@/components/run-modes";
import { COUNTS, SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Open source",
  description: "BaseUnicorn is MIT licensed. Run it in Cloud, on your laptop with the desktop app (coming soon), or on your own server with docker compose.",
};

const TREE: [string, string][] = [
  ["apps/web/", "This site and the app: free tools, brand kit, sign-in, and the cockpit to come (Next.js)"],
  ["packages/core/", "Database schema, shared types, tools, brand kit, compliance and supplier checks"],
  ["packages/engine/", "Our agent engine: the agent loop, approvals, budgets, job queue and scheduler"],
  ["packages/connectors/", "One folder per integration, all on the same contract. Shopify first"],
  ["packages/mcp/", "One MCP server that exposes the tools to Claude Code and other agents"],
  ["company/", `The content: ${COUNTS.teams} teams, ${COUNTS.agents} agents, ${COUNTS.skills} skills, country × category packs`],
  ["deploy/", "Dockerfile and docker compose"],
  ["docs/", "Architecture, build plan, decisions and licensing"],
];

const CONTRIB: [string, string, string][] = [
  ["01", "Add a pack", "Your country × category: licences, label rules, tax, channels. At least 10 rules, each with a source URL and as-of date, reviewed by someone from that market."],
  ["02", "Sharpen a skill", "Replace adjectives with numbers. Real thresholds, decision rules and approval text from running a brand."],
  ["03", "Build a connector", "Payments, shipping, ads or marketplaces, on the same contract as Shopify. Every action that spends money or speaks for the brand is marked for founder approval."],
  ["04", "Add a verified supplier", "Manufacturers, labs and packaging vendors you have worked with, with licence numbers anyone can verify."],
];

export default function OssPage() {
  return (
    <>
      <main className="flex-1">
        <HeroFrame seed={19}>
          <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-12 pb-20 pt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:pt-20">
            <div data-quiet className="flex flex-col gap-6">
              <p className="label text-sm text-white/60">MIT · OPEN SOURCE</p>
              <h1 className="display text-[34px] sm:text-[52px] leading-[1.05] text-white/60">Run it<br /><Hl><span className="text-white">your way</span></Hl></h1>
              <p className="max-w-md text-base leading-[1.6]">The agent engine, the agents, skills and packs, the connectors and this web app are all open source under MIT. Run it in our Cloud, on your laptop with the desktop app, or on your own server. Nothing is held back.</p>
              <a href={SITE.repoUrl} target="_blank" rel="noreferrer" className="btn btn-white self-start">View on GitHub ↗</a>
            </div>
            <div className="flex flex-col gap-8 border border-white/20 bg-white/10 p-5 backdrop-blur-[10px]">
              <CopyCommand agents={false} label="1 · Get the code" command={SITE.cloneCommand} />
              <CopyCommand agents={false} label="2 · Add your keys" command="cd baseunicorn && cp .env.example .env" />
              <CopyCommand agents={false} label="3 · Run it with Docker" command="docker compose -f deploy/docker-compose.yml up --build" />
              <p className="text-xs leading-[1.5] text-white/70">Starts Postgres and the web app with Docker. Put your Anthropic API key and an <code>AUTH_SECRET</code> in <code>.env</code> first.</p>
            </div>
          </div>
        </HeroFrame>

        <section id="ways" className="wrap scroll-mt-6 pt-20 lg:pt-28">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <h2 className="display text-[35px] sm:text-[48px] leading-none text-ink">Three Ways<br />To Run It</h2>
            <p className="max-w-[440px] text-base leading-[1.6] text-ink/70">One codebase, three homes. The screens are the same in all three; only where your data lives and who runs the agents changes.</p>
          </div>
          <div className="mt-12"><RunModes detail /></div>
        </section>

        <section className="wrap grid gap-12 py-20 lg:grid-cols-[1fr_1fr] lg:py-28">
          <div>
            <h2 className="display text-[35px] sm:text-[48px] leading-none text-ink">What&apos;s Inside</h2>
            <div className="mt-10 border border-line">
              {TREE.map(([p, d]) => (
                <div key={p} className="grid grid-cols-1 border-b border-line last:border-b-0 sm:grid-cols-[180px_1fr]">
                  <div className="flex items-center border-b border-line bg-paper-2 px-3 py-2 label text-xs text-blue sm:border-b-0 sm:border-r sm:py-4">{p}</div>
                  <div className="px-3 py-3 text-sm text-ink/70 sm:px-4 sm:py-4">{d}</div>
                </div>
              ))}
            </div>
            <dl className="mt-10 flex gap-10">
              {([["Teams", COUNTS.teams], ["Agents", COUNTS.agents], ["Skills", COUNTS.skills]] as const).map(([l, n]) => (
                <div key={l}><dd className="display text-[48px] leading-none text-ink">{n}</dd><dt className="mt-4 text-base text-muted">{l}</dt></div>
              ))}
            </dl>
          </div>
          <div id="contribute" className="scroll-mt-6">
            <h2 className="display text-[35px] sm:text-[48px] leading-none text-ink">Contribute</h2>
            <ul className="mt-10 grid gap-4">
              {CONTRIB.map(([n, t, d]) => (
                <li key={t} className="hatch-card">
                  <div className="hatch-face flex gap-4 border border-line bg-white p-5">
                    <span className="relative flex size-[52px] shrink-0 items-center justify-center border border-ink/60 bg-white label text-sm text-blue"><Nubs />{n}</span>
                    <div>
                      <p className="display text-xl text-ink">{t}</p>
                      <p className="mt-2 text-sm text-ink/60">{d}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm text-ink/70">Start with <a href={`${SITE.repoUrl}/blob/main/CONTRIBUTING.md`} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">CONTRIBUTING.md</a>. Code is MIT; playbook prose is CC BY-SA 4.0 (see <a href={`${SITE.repoUrl}/blob/main/docs/LICENSING.md`} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">licensing</a>).</p>
            <div id="disclaimer" className="mt-10 scroll-mt-6 border-l-2 border-blue pl-4 text-sm text-ink/70">
              <b className="text-ink">Disclaimer.</b> BaseUnicorn is not legal, tax or regulatory advice. Agents prepare the work; humans decide. Every compliance finding shows its source and date, and unverified rules are labelled.
            </div>
            <div id="privacy" className="mt-6 scroll-mt-6 border-l-2 border-line pl-4 text-sm text-ink/70">
              <b className="text-ink">Privacy.</b> Self-hosted or in the desktop app&apos;s Local mode, your brand data stays on your machine. On this site, kits are stored only to show them back to you; we use privacy-friendly analytics when enabled and never sell data.
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
