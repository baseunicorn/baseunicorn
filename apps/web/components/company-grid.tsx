"use client";
import { useState } from "react";
import company from "@baseunicorn/core/generated/company.json";
import { SITE } from "@/lib/site";
import { Nubs } from "./highlight";

type Agent = { slug: string; name: string; title: string; reportsTo: string | null; skills: string[]; mission: string };
type Team = { slug: string; name: string; description: string; manager: string; agents: Agent[] };
const TEAMS = company.teams as Team[];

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
    <svg viewBox="0 0 5 5" className="h-6 w-6 text-blue" shapeRendering="crispEdges" aria-hidden>
      {rows.flatMap((r, y) => [...r].map((c, x) => (c === "#" ? <rect key={`${x}${y}`} x={x} y={y} width="1" height="1" fill="currentColor" /> : null)))}
    </svg>
  );
}

/** What each department does for you, in plain words. */
const PLAIN: Record<string, string> = {
  leadership: "Sets goals, keeps everyone on track and sends you a 5-minute morning brief",
  strategy: "Studies your market, rivals and customers, and sets the price",
  product: "Turns your idea into a recipe or formula a factory can make",
  sourcing: "Finds factories, packaging and raw materials, and keeps stock topped up",
  regulatory: "Licences, label rules, trademarks and contracts, each with a source",
  brand: "Name, logo, packaging design, photos and ads",
  commerce: "Your website, marketplaces, quick-commerce apps and shop shelves",
  growth: "Ads, Instagram, creators, WhatsApp, email and reviews",
  cx: "Answers customers, handles returns and \u201cwhere is my order?\u201d",
  fulfilment: "Ships orders and cuts failed cash-on-delivery returns",
  finance: "Books, tax, cash flow and investor updates",
  data: "One dashboard that shows what's working",
};

const short = (n: string) => (n === "Customer Experience" ? "Customer Exp." : n.split(" & ")[0].replace(" (NPD)", ""));

const Arrow = () => (
  <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-ink" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><path d="M5 11l6-6M6 5h5v5" /></svg>
);

export function CompanyGrid() {
  const [filter, setFilter] = useState<string>("all");
  const cards =
    filter === "all"
      ? TEAMS.map((t) => ({ team: t, agent: t.agents.find((a) => a.slug === t.manager) ?? t.agents[0], sub: `${t.agents.length} agent${t.agents.length > 1 ? "s" : ""}`, title: short(t.name), line: PLAIN[t.slug] ?? t.description }))
      : TEAMS.filter((t) => t.slug === filter).flatMap((t) => t.agents.map((a) => ({ team: t, agent: a, sub: `${a.skills.length} skills`, title: a.name, line: a.mission })));
  const team = TEAMS.find((t) => t.slug === filter);

  return (
    <div className="grid gap-12 lg:grid-cols-[278px_minmax(0,1fr)] lg:gap-x-0 lg:gap-y-[60px]">
      <div className="lg:col-start-1 lg:row-start-1">
        <h2 className="display text-[35px] sm:text-[48px] leading-none text-ink whitespace-nowrap">Meet Your<br />AI Team</h2>
        <p className="mt-6 max-w-[260px] text-sm leading-[1.6] text-muted">Twelve departments covering everything a consumer brand needs, from recipe to repeat orders. Each is a team of agents written in plain files you can read. Tap one to meet who works in it.</p>
      </div>
      <div className="lg:col-start-1 lg:row-start-2">
        <div className="flex h-full flex-col justify-between gap-10">
          <div className="space-y-8">
            <dl className="flex gap-10">
              {[[company.counts.agents, "Agents"], [company.counts.skills, "Skills"]].map(([n, l]) => (
                <div key={l}>
                  <dt className="sr-only">{l}</dt>
                  <dd className="display text-[48px] leading-none text-ink">{n}</dd>
                  <dd className="mt-4 text-base text-muted">{l}</dd>
                </div>
              ))}
            </dl>
            {team && (
              <p className="text-sm text-muted text-pretty max-w-[240px]">{PLAIN[team.slug] ?? team.description}</p>
            )}
          </div>
          <a href={`${SITE.repoUrl}/tree/main/company`} target="_blank" rel="noreferrer" className="btn btn-ink hidden w-fit lg:flex">
            Explore the Company
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><path d="M5 11l6-6M6 5h5v5" /></svg>
          </a>
        </div>
      </div>
      <div className="-mx-4 flex min-w-0 gap-2 overflow-x-auto px-4 no-scrollbar sm:mx-0 sm:items-start sm:px-0 lg:col-start-2 lg:row-start-1 lg:pl-24">
        <button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")} className="tab shrink-0">
          All Teams <Arrow />
        </button>
        <div className="flex gap-2 sm:flex-wrap">
          {TEAMS.map((t) => (
            <button key={t.slug} type="button" aria-pressed={filter === t.slug} onClick={() => setFilter(t.slug)} className="tab shrink-0">
              <span className="[&_svg]:h-4 [&_svg]:w-4 [&_svg]:text-current"><Glyph slug={t.slug} /></span>
              {short(t.name)}
            </button>
          ))}
        </div>
      </div>
      <ul className="grid min-w-0 gap-4 sm:grid-cols-2 lg:col-start-2 lg:row-start-2 lg:self-start xl:grid-cols-3">
        {cards.map(({ team: t, agent: a, sub, title, line }) => {
          const inner = (
            <>
              <span className="relative flex size-[52px] shrink-0 items-center justify-center border border-ink/60 bg-white">
                <Nubs />
                <Glyph slug={t.slug} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="flex items-center gap-3">
                  <span className="min-w-0 flex-1 display text-lg leading-[1.2] text-ink text-balance">{title}</span>
                  <Arrow />
                </span>
                <span className="line-clamp-2 text-xs leading-[1.45] text-ink/60">{line}</span>
                <span className="flex gap-1.5"><span className="chip">{sub}</span></span>
              </span>
            </>
          );
          const cls = "hatch-face flex h-full min-h-[120px] w-full items-start gap-4 border border-line bg-white px-5 py-4 text-left";
          return (
            <li key={`${t.slug}-${a.slug}`} className="hatch-card">
              {filter === "all" ? (
                <button type="button" onClick={() => setFilter(t.slug)} className={cls} aria-label={`Meet the ${t.name} team`}>{inner}</button>
              ) : (
                <a href={`${SITE.repoUrl}/blob/main/company/agents/${a.slug}/AGENTS.md`} target="_blank" rel="noreferrer" className={cls} title="Read this agent's full job description">{inner}</a>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
