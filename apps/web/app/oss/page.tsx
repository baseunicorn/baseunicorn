import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { BrandIcon, INFRA, ToolMark } from "@/components/brand-logo";
import { CopyCommand } from "@/components/copy-command";
import { PageHero, SectionHead, SiteShell } from "@/components/page-shell";
import { RunModes } from "@/components/run-modes";
import { COUNTS, SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Open source",
  description: "BaseUnicorn is MIT licensed. Run it in our Cloud or on your own server with docker compose. Nothing is held back.",
};

const TREE: [string, string][] = [
  ["apps/web/", "This site and the app: free tools, brand kit, sign-in, and the cockpit to come (Next.js)"],
  ["packages/core/", "Database schema, shared types, tools, brand kit, compliance and supplier checks"],
  ["packages/engine/", "The workflow runner: approvals, the job queue, the scheduler and the agent loop"],
  ["packages/connectors/", "One folder per provider, all on the same contract. Shopify first"],
  ["packages/mcp/", "One MCP server that exposes the tools to Claude Code and other agents"],
  ["company/", `The content: ${COUNTS.teams} teams, ${COUNTS.agents} agents, ${COUNTS.skills} skills, country × category packs`],
  ["deploy/", "Dockerfile and docker compose"],
  ["docs/", "Architecture, build plan, decisions and licensing"],
];

const CONTRIB: [string, string, string][] = [
  ["01", "Add a workflow", "A daily job a brand runs between its tools, with its steps, approvals and how it is checked as done. Start from core/workflow-catalog.ts."],
  ["02", "Add a pack", "Your country × category: licences, label rules, tax, channels. At least 10 rules, each with a source URL and as-of date, reviewed by someone from that market."],
  ["03", "Sharpen a skill", "Replace adjectives with numbers. Real thresholds, decision rules and approval text from running a brand."],
  ["04", "Build a connector", "Payments, shipping, ads or marketplaces, on the same contract as Shopify. Every action that spends money or speaks for the brand is marked for founder approval."],
];

const A = "font-medium text-brand underline decoration-brand/30 underline-offset-4 hover:decoration-brand";

export default function OssPage() {
  return (
    <SiteShell>
      <PageHero
        kicker="Open source · MIT"
        title="Run it your way."
        grey="Nothing is held back."
        sub="The workflow engine, the agents, skills and packs, the connectors and this web app are all open source under MIT. Run it in our Cloud or on your own server."
        aside={
          <div className="ui-card flex flex-col gap-6 p-5 sm:p-6">
            <CopyCommand tone="light" agents={false} label="1 · Get the code" command={SITE.cloneCommand} />
            <CopyCommand tone="light" agents={false} label="2 · Add your keys" command="cd baseunicorn && cp .env.example .env" />
            <CopyCommand tone="light" agents={false} label="3 · Run it with Docker" command="docker compose -f deploy/docker-compose.yml up --build" />
            <p className="text-xs leading-relaxed text-fg-2">Starts Postgres and the web app with Docker. Put your Anthropic API key and an <code className="font-mono">AUTH_SECRET</code> in <code className="font-mono">.env</code> first.</p>
          </div>
        }
      >
        <a href={SITE.repoUrl} target="_blank" rel="noreferrer" className="btn btn-lg btn-signal mt-8 inline-flex">
          <BrandIcon slug="github" className="size-4" /> View on GitHub <ArrowUpRight aria-hidden className="size-4" />
        </a>
      </PageHero>

      <section id="ways" className="scroll-mt-16 py-16 sm:py-24">
        <div className="wrap">
          <SectionHead n="01" name="Ways to run" title="Two ways to run it" sub="One codebase. The screens are the same in both; only where your data lives and who runs it changes." />
          <div className="mt-10"><RunModes detail /></div>
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
            <p className="text-[14px] text-fg-2">Built on</p>
            {INFRA.map((t) => <ToolMark key={t.name} tool={t} iconClass="h-[18px] w-[18px]" className="text-[15px] font-semibold text-fg/60 transition-colors hover:text-fg" />)}
          </div>
        </div>
      </section>

      <section className="bg-canvas py-16 sm:py-24">
        <div className="wrap grid gap-14 lg:grid-cols-2 lg:gap-12">
          <div>
            <SectionHead n="02" name="Inside" title="What's inside" />
            <div className="ui-card mt-10 divide-y divide-hair overflow-hidden">
              {TREE.map(([p, d]) => (
                <div key={p} className="grid grid-cols-1 gap-1 px-5 py-4 sm:grid-cols-[170px_1fr] sm:gap-4">
                  <div className="font-mono text-[13px] text-brand">{p}</div>
                  <div className="text-sm leading-relaxed text-fg-2">{d}</div>
                </div>
              ))}
            </div>
            <dl className="mt-10 flex gap-10">
              {([["Teams", COUNTS.teams], ["Agents", COUNTS.agents], ["Skills", COUNTS.skills]] as const).map(([l, n]) => (
                <div key={l} className="flex flex-col-reverse border-t border-fg pt-4"><dt className="mt-2 text-[15px] text-fg-2">{l}</dt><dd className="display text-[48px] leading-none text-fg">{n}</dd></div>
              ))}
            </dl>
          </div>
          <div id="contribute" className="scroll-mt-24">
            <SectionHead n="03" name="Contribute" title="Help build it" />
            <ul className="mt-10 grid gap-4">
              {CONTRIB.map(([n, t, d]) => (
                <li key={t} className="ui-card flex gap-5 p-5 sm:p-6">
                  <span className="kicker shrink-0 pt-1 text-brand">{n}</span>
                  <div>
                    <p className="display text-[20px] text-fg">{t}</p>
                    <p className="mt-2 text-sm leading-relaxed text-fg-2">{d}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm leading-relaxed text-fg-2">Start with <a href={`${SITE.repoUrl}/blob/main/CONTRIBUTING.md`} target="_blank" rel="noreferrer" className={A}>CONTRIBUTING.md</a>. Code is MIT; playbook prose is CC BY-SA 4.0 (see <a href={`${SITE.repoUrl}/blob/main/docs/LICENSING.md`} target="_blank" rel="noreferrer" className={A}>licensing</a>).</p>
            <div id="disclaimer" className="mt-10 scroll-mt-24 rounded-[12px] border border-hair bg-white p-5 text-sm leading-relaxed text-fg-2">
              <b className="text-fg">Disclaimer.</b> BaseUnicorn is not legal, tax or regulatory advice. It prepares the work; people decide. Every compliance finding shows its source and date, and unverified rules are labelled.
            </div>
            <div id="privacy" className="mt-4 scroll-mt-24 rounded-[12px] border border-hair bg-white p-5 text-sm leading-relaxed text-fg-2">
              <b className="text-fg">Privacy.</b> Self-hosted, your brand data stays on your own server. On this site, kits are stored only to show them back to you; we use privacy-friendly analytics when enabled and never sell data.
            </div>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
