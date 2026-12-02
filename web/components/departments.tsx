"use client";
import { useState } from "react";
import company from "@/lib/generated/company.json";

type Agent = { slug: string; name: string; title: string; reportsTo: string | null; skills: string[]; mission: string };
type Team = { slug: string; name: string; description: string; manager: string; agents: Agent[] };
const TEAMS = company.teams as Team[];
const SKILLS = company.skills as Record<string, { slug: string; description: string; status: string }>;

const LETTERS = "ABCDEFGHIJKL";

export function Departments() {
  const [active, setActive] = useState(TEAMS[3]?.slug ?? TEAMS[0].slug);
  const team = TEAMS.find((t) => t.slug === active) ?? TEAMS[0];
  return (
    <div className="grid lg:grid-cols-[1fr_1.15fr] gap-8 lg:gap-12 items-start">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {TEAMS.map((t, i) => {
          const on = t.slug === active;
          return (
            <button
              key={t.slug}
              onClick={() => setActive(t.slug)}
              className={`group text-left rounded-xl border px-3.5 py-3 transition-all ${on ? "bg-ink text-paper border-ink shadow-[0_10px_30px_-12px_rgba(14,13,11,.6)]" : "bg-[#fbf8f1] border-line hover:border-ink/40"}`}
              aria-pressed={on}
            >
              <div className="flex items-center justify-between">
                <span className={`font-mono text-[0.65rem] ${on ? "text-saffron" : "text-muted"}`}>{LETTERS[i]}</span>
                <span className={`font-mono text-[0.62rem] ${on ? "text-muted-dark" : "text-muted"}`}>{t.agents.length} agents</span>
              </div>
              <div className="mt-1.5 text-[0.92rem] font-semibold leading-tight">{t.name}</div>
            </button>
          );
        })}
      </div>

      <div className="folder p-5 sm:p-7 mt-6 lg:mt-0" data-tab={`Dept ${LETTERS[TEAMS.indexOf(team)]} · ${team.slug}`}>
        <h3 className="display text-4xl sm:text-5xl">{team.name}</h3>
        <p className="mt-2 text-muted text-pretty">{team.description}</p>
        <ul className="mt-6 space-y-4">
          {team.agents.map((a) => (
            <li key={a.slug} className="border-t border-dashed border-line pt-4">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-semibold">{a.name}</span>
                <span className="font-mono text-[0.7rem] text-muted">{a.title}</span>
                {a.slug === team.manager && <span className="chip !py-0 bg-saffron-soft border-transparent">lead</span>}
              </div>
              <p className="text-sm text-muted mt-1 text-pretty">{a.mission}</p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {a.skills.map((s) => (
                  <span key={s} title={SKILLS[s]?.description} className={`chip !text-[0.64rem] ${SKILLS[s]?.status === "ready" ? "bg-mint-soft border-transparent" : ""}`}>
                    {s}
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
