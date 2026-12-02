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
  <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-white/30 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent-2" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><path d="M5 11l6-6M6 5h5v5" /></svg>
);

export function CompanyGrid() {
  const [filter, setFilter] = useState<string>("all");
  const cards =
    filter === "all"
      ? TEAMS.map((t) => ({ team: t, agent: t.agents.find((a) => a.slug === t.manager) ?? t.agents[0], sub: `${t.agents.length} agent${t.agents.length > 1 ? "s" : ""}`, title: short(t.name) }))
      : TEAMS.filter((t) => t.slug === filter).flatMap((t) => t.agents.map((a) => ({ team: t, agent: a, sub: `${a.skills.length} skills`, title: a.name })));
  const team = TEAMS.find((t) => t.slug === filter);

  return (
    <div className="grid gap-12 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-x-0 lg:gap-y-[56px]">
      <div className="lg:col-start-1 lg:row-start-1">
        <p className="eyebrow flex items-center gap-2 text-white/50"><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent-2 shadow-[0_0_10px_#3ee6ff]" />Your company</p>
        <h2 className="mt-5 display text-[36px] sm:text-[52px] leading-[1.02] text-white">Twelve teams.<br /><span className="text-white/45">One board.</span></h2>
      </div>
      <div className="lg:col-start-1 lg:row-start-2">
        <div className="flex h-full flex-col justify-between gap-10">
          <div className="space-y-8">
            <dl className="flex gap-12">
              {[[company.counts.agents, "Agents"], [company.counts.skills, "Skills"]].map(([n, l]) => (
                <div key={l}>
                  <dt className="sr-only">{l}</dt>
                  <dd className="display text-[56px] leading-none text-signal">{n}</dd>
                  <dd className="mt-3 label text-xs uppercase tracking-[0.12em] text-white/40">{l}</dd>
                </div>
              ))}
            </dl>
            {team && <p className="max-w-[260px] text-sm leading-relaxed text-white/55 text-pretty">{team.description}</p>}
          </div>
          <a href={`${SITE.repoUrl}/tree/main/company`} target="_blank" rel="noreferrer" className="btn btn-glass hidden w-fit lg:flex">
            Explore the company
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><path d="M5 11l6-6M6 5h5v5" /></svg>
          </a>
        </div>
      </div>
      <div className="-mx-4 flex min-w-0 gap-2 overflow-x-auto px-4 no-scrollbar sm:mx-0 sm:flex-wrap sm:items-start sm:px-0 lg:col-start-2 lg:row-start-1 lg:pl-16 lg:self-end">
        <button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")} className="tab tab-dark shrink-0">All teams</button>
        {TEAMS.map((t) => (
          <button key={t.slug} type="button" aria-pressed={filter === t.slug} onClick={() => setFilter(t.slug)} className="tab tab-dark shrink-0">
            <span className="[&_svg]:h-3.5 [&_svg]:w-3.5"><Glyph slug={t.slug} /></span>
            {short(t.name)}
          </button>
        ))}
      </div>
      <ul className="grid min-w-0 gap-3 sm:grid-cols-2 lg:col-start-2 lg:row-start-2 lg:self-start lg:pl-16 xl:grid-cols-3">
        {cards.map(({ team: t, agent: a, sub, title }) => {
          const hero = filter !== "all" && a.skills.some((s) => SKILLS[s]?.status === "ready");
          return (
            <li key={`${t.slug}-${a.slug}`}>
              <a href={`${SITE.repoUrl}/blob/main/company/agents/${a.slug}/AGENTS.md`} target="_blank" rel="noreferrer" className="glow-card group flex h-[88px] items-center gap-4 px-5" title={a.mission}>
                <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-white/10 bg-gradient-to-b from-accent/25 to-accent-2/5 text-[#c9c1ff] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
                  <Glyph slug={t.slug} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex items-center gap-3">
                    <span className="min-w-0 flex-1 truncate text-[17px] font-semibold tracking-[-0.02em] text-white">{title}</span>
                    <Arrow />
                  </span>
                  <span className="label text-xs text-white/40">{sub}{hero && <span className="text-accent-2/80"> · hero skills</span>}</span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
