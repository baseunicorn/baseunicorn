import type { Metadata } from "next";
import { CopyCommand } from "@/components/copy-command";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { COUNTS, SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Open source", description: "Self-host Mogul OS in minutes. MIT licensed." };

const TREE = [
  ["company/", "The Paperclip company: 12 teams, 34 agents, 106 skills, packs"],
  ["mcp/", "compliance-engine, supplier-graph, brand-graph MCP servers"],
  ["web/", "This site: brand kit, signup, approvals inbox"],
  ["deploy/", "docker compose — Paperclip, web, worker, Postgres, Redis"],
  ["docs/", "PRD, architecture, specs, build plan, licensing"],
];

export default function OssPage() {
  return (
    <>
      <Header dark />
      <main className="flex-1">
        <section className="bg-ink text-paper">
          <div className="container-x py-16 sm:py-24 grid lg:grid-cols-2 gap-12">
            <div>
              <div className="eyebrow text-saffron">MIT · self-host</div>
              <h1 className="display text-6xl sm:text-7xl mt-4">Own the whole <em className="text-saffron">company.</em></h1>
              <p className="mt-5 text-paper/70 text-lg max-w-lg">Everything is open: the agents, the skills, the compliance packs, the MCP servers and this web app. Run it on your laptop or your own cloud.</p>
              <a href={SITE.repoUrl} target="_blank" rel="noreferrer" className="btn btn-saffron mt-8">Star on GitHub ↗</a>
            </div>
            <div className="space-y-5">
              <CopyCommand label="1 · Start Paperclip (Node 20+, non-root user)" command="npx paperclipai onboard --yes" />
              <CopyCommand label="2 · Import Mogul OS" command={SITE.importCommand} />
              <CopyCommand label="…or run everything with Docker" command={`git clone ${SITE.repoUrl} && cd mogulos && cp .env.example .env && docker compose -f deploy/docker-compose.yml --profile core up`} />
              <p className="text-sm text-paper/60">Then open Paperclip, set your brand variables and give the Brand CEO its first task: <i>&ldquo;Create our brand kit for &lt;your product idea&gt;&rdquo;</i>.</p>
            </div>
          </div>
        </section>
        <section className="container-x py-16 sm:py-20 grid lg:grid-cols-2 gap-12">
          <div>
            <h2 className="display text-5xl">What&apos;s inside</h2>
            <ul className="mt-6 divide-y divide-dashed divide-line border-y border-line">
              {TREE.map(([p, d]) => (
                <li key={p} className="py-3.5 flex gap-4"><code className="font-mono text-sm w-24 shrink-0 text-saffron">{p}</code><span className="text-sm text-muted">{d}</span></li>
              ))}
            </ul>
            <div className="mt-6 grid grid-cols-3 gap-3">
              {[["teams", COUNTS.teams], ["agents", COUNTS.agents], ["skills", COUNTS.skills]].map(([k, v]) => (
                <div key={k} className="ledger p-4 text-center"><div className="display text-5xl">{v}</div><div className="font-mono text-xs text-muted">{k}</div></div>
              ))}
            </div>
          </div>
          <div id="contribute" className="scroll-mt-20">
            <h2 className="display text-5xl">Contribute</h2>
            <div className="mt-6 space-y-3">
              {[
                ["Add a pack", "Your country × category: licences, label rules, tax, channels. At least 10 rules, each with a source URL and as-of date, reviewed by someone from that market. Run /new-pack in Claude Code."],
                ["Sharpen a skill", "Replace adjectives with numbers. Real thresholds, decision rules and approval text from running a brand."],
                ["Add a verified supplier", "Manufacturers, labs and packaging vendors you have actually worked with — with licence numbers we can verify."],
              ].map(([t, d]) => (
                <div key={t} className="ledger p-5"><div className="font-semibold">{t}</div><p className="text-sm text-muted mt-1">{d}</p></div>
              ))}
            </div>
            <p id="disclaimer" className="mt-8 text-sm text-muted scroll-mt-20"><b className="text-ink">Disclaimer.</b> Mogul OS is not legal, tax or regulatory advice. Agents prepare the work; humans decide. Every compliance finding shows its source and date, and unverified rules are labelled.</p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
