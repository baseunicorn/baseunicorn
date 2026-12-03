"use client";
import { useState } from "react";
import company from "@/lib/generated/company.json";
import { SITE } from "@/lib/site";

type Agent = { slug: string; name: string; title: string; reportsTo: string | null; skills: string[]; mission: string };
type Team = { slug: string; name: string; description: string; manager: string; agents: Agent[] };
const TEAMS = company.teams as Team[];
const SKILLS = company.skills as Record<string, { status: string }>;

/** 5×5 pixel glyphs per department — drawn, not icon-font. */
const GLYPHS: Record<string, string> = {
  leadership: "..#..|#.#.#|#####|#####|.....",
  strategy: "#...#|.#.#.|..#..|.#.#.|#...#",
  product: ".###.|#...#|#.#.#|#...#|.###.",
  sourcing: "#####|#...#|#####|..#..|.###.",
  regulatory: "..#..|.###.|#####|.#.#.|.###.",
  brand: "#####|#.#.#|#####|#.#.#|#####",
  commerce: "#....|####.|#..#.|####.|.#.#.",
  growth: "....#|...##|..#.#|.#...|#....",
  cx: ".###.|#...#|#...#|.###.|...#.",
  fulfilment: "####.|#..##|#####|.#.#.|.....",
  finance: ".###.|#.#..|.###.|..#.#|.###.",
  data: "#....|#..#.|#.##.|####.|#####",
};

function Glyph({ slug }: { slug: string }) {
  const rows = (GLYPHS[slug] ?? GLYPHS.leadership).split("|");
  return (
    <svg viewBox="0 0 5 5" className="h-5 w-5" shapeRendering="crispEdges" aria-hidden>
      {rows.flatMap((r, y) => [...r].map((c, x) => (c === "#" ? <rect key={`${x}${y}`} x={x} y={y} width="1" height="1" fill="currentColor" /> : null)))}
    </svg>
  );
}

const short = (n: string) => (n === "Customer Experience" ? "Customer Exp." : n.split(" & ")[0].replace(" (NPD)", ""));

const Arrow = () => (
  <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-muted transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><path d="M5 11l6-6M6 5h5v5" /></svg>
);

export function CompanyGrid() {
  const [filter, setFilter] = useState<string>("all");
  const cards =
    filter === "all"
      ? TEAMS.map((t) => ({ team: t, agent: t.agents.find((a) => a.slug === t.manager) ?? t.agents[0], sub: `${t.agents.length} agent${t.agents.length > 1 ? "s" : ""}`, title: short(t.name) }))
      : TEAMS.filter((t) => t.slug === filter).flatMap((t) => t.agents.map((a) => ({ team: t, agent: a, sub: `${a.skills.length} skills`, title: a.name })));
  const team = TEAMS.find((t) => t.slug === filter);

  return (
    <div className="grid gap-12 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-x-0 lg:gap-y-12">
      <div className="lg:col-start-1 lg:row-start-1">
        <h2 className="display text-[44px] sm:text-[60px] leading-[0.98] text-ink">Twelve teams.<br /><em className="text-accent">One board.</em></h2>
      </div>
      <div className="lg:col-start-1 lg:row-start-2">
        <div className="flex h-full flex-col justify-between gap-10">
          <div className="space-y-8">
            <dl className="grid w-fit grid-cols-2 divide-x divide-line border-y border-line">
              {[[company.counts.agents, "Agents"], [company.counts.skills, "Skills"]].map(([n, l], i) => (
                <div key={l} className={i === 0 ? "py-4 pr-8" : "py-4 pl-8"}>
                  <dt className="sr-only">{l}</dt>
                  <dd className="display num text-[56px] leading-none text-ink">{n}</dd>
                  <dd className="mt-2 eyebrow text-muted">{l}</dd>
                </div>
              ))}
            </dl>
            <p className="max-w-[270px] text-[15px] leading-relaxed text-ink-2 text-pretty">{team ? team.description : "Each department is a team of agents with a manager, written skills and a clear line to you on the board."}</p>
          </div>
          <a href={`${SITE.repoUrl}/tree/main/company`} target="_blank" rel="noreferrer" className="btn btn-line hidden w-fit lg:flex">
            Read the company files <span className="arrow">→</span>
          </a>
        </div>
      </div>
      <div className="-mx-4 flex min-w-0 gap-1.5 overflow-x-auto px-4 no-scrollbar sm:mx-0 sm:flex-wrap sm:items-start sm:px-0 lg:col-start-2 lg:row-start-1 lg:self-end lg:pl-16">
        <button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")} className="tab shrink-0">All teams</button>
        {TEAMS.map((t) => (
          <button key={t.slug} type="button" aria-pressed={filter === t.slug} onClick={() => setFilter(t.slug)} className="tab shrink-0">
            <span className="[&_svg]:h-3 [&_svg]:w-3"><Glyph slug={t.slug} /></span>
            {short(t.name)}
          </button>
        ))}
      </div>
      <ul className="grid min-w-0 gap-3 sm:grid-cols-2 lg:col-start-2 lg:row-start-2 lg:self-start lg:pl-16 xl:grid-cols-3">
        {cards.map(({ team: t, agent: a, sub, title }) => {
          const hero = filter !== "all" && a.skills.some((s) => SKILLS[s]?.status === "ready");
          return (
            <li key={`${t.slug}-${a.slug}`}>
              <a href={`${SITE.repoUrl}/blob/main/company/agents/${a.slug}/AGENTS.md`} target="_blank" rel="noreferrer" className="glow-card group flex h-[84px] items-center gap-4 px-4" title={a.mission}>
                <span className="grid size-11 shrink-0 place-items-center rounded-[10px] bg-paper-2 text-ink ring-1 ring-inset ring-line transition-colors group-hover:bg-accent-soft group-hover:text-accent-ink group-hover:ring-accent/20">
                  <Glyph slug={t.slug} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex items-center gap-3">
                    <span className="min-w-0 flex-1 truncate text-[16px] font-semibold tracking-[-0.015em] text-ink">{title}</span>
                    <Arrow />
                  </span>
                  <span className="label text-[12px] text-muted">{sub}{hero && <span className="text-accent-2"> · hero skills</span>}</span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
