"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";

/**
 * FIG 06: the teams as an org, not a count. Leadership coordinates; each team's agents and their
 * missions come from the compiled company content (packages/core/generated/company.json).
 */
export type OrgTeam = { slug: string; name: string; description: string; agents: { slug: string; name: string; title: string; mission: string }[] };

const COLOR: Record<string, string> = {
  fulfilment: "var(--color-t-fulfilment)", finance: "var(--color-t-finance)", growth: "var(--color-t-growth)",
  commerce: "var(--color-t-commerce)", cx: "var(--color-t-support)", data: "#8fb4a7", sourcing: "var(--color-t-inventory)",
  leadership: "#ffffff", strategy: "#b9c7c0", product: "#e6b8a2", regulatory: "#c9b37f", brand: "#d6a6c8",
};

export function Org({ teams }: { teams: OrgTeam[] }) {
  const reduce = useReducedMotion();
  const lead = teams.find((t) => t.slug === "leadership");
  const rest = teams.filter((t) => t.slug !== "leadership");
  const [open, setOpen] = useState(rest[0]?.slug ?? "");
  const t = teams.find((x) => x.slug === open);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7">
        {lead && (
          <button onClick={() => setOpen(lead.slug)} aria-pressed={open === lead.slug} className={`w-full rounded-[14px] border p-4 text-left transition-colors ${open === lead.slug ? "border-signal bg-white/[.08]" : "border-white/15 bg-white/[.03] hover:bg-white/[.06]"}`}>
            <p className="fig text-white/50">Coordinates every team</p>
            <p className="mt-1 text-[17px] font-semibold text-white">{lead.name}</p>
            <p className="mt-0.5 text-[13px] text-white/60">{lead.agents.map((a) => a.name).join(" · ")}</p>
          </button>
        )}
        <div aria-hidden className="mx-auto h-5 w-px bg-white/20" />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {rest.map((x) => (
            <button key={x.slug} onClick={() => setOpen(x.slug)} aria-pressed={open === x.slug} className={`spot spot-dark rounded-[12px] border p-3 text-left transition-[background-color,border-color,transform] duration-200 hover:-translate-y-0.5 ${open === x.slug ? "border-signal bg-white/[.08]" : "border-white/12 bg-white/[.03] hover:bg-white/[.06]"}`}>
              <span aria-hidden className={`block h-1 rounded-full transition-[width] duration-300 ${open === x.slug ? "w-12" : "w-6"}`} style={{ background: COLOR[x.slug] ?? "#fff" }} />
              <span className="mt-2.5 block text-[14px] font-semibold leading-tight text-white">{x.name}</span>
              <span className="mt-1 block font-mono text-[11px] text-white/45">{x.agents.length} {x.agents.length === 1 ? "agent" : "agents"}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="lg:col-span-5">
        <AnimatePresence mode="wait">
          {t && (
            <motion.div key={t.slug} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.22 }} className="rounded-[16px] bg-white p-5 text-fg sm:p-6">
              <p className="fig text-fg-2">FIG 06 · {t.name}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-fg-2">{t.description}</p>
              <ul className="mt-4 divide-y divide-hair border-t border-hair">
                {t.agents.map((a) => (
                  <li key={a.slug} className="py-3">
                    <p className="text-[14.5px] font-semibold text-fg">{a.name}</p>
                    <p className="mt-0.5 text-[13.5px] leading-relaxed text-fg-2">{a.mission}</p>
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
