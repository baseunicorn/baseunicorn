"use client";
import { useEffect, useRef, useState } from "react";
import { Nubs } from "./highlight";

/** Plays the step animations once the section scrolls into view. */
function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, seen] as const;
}

function Box({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex h-[262px] items-center justify-center overflow-hidden border border-white/20 bg-blue-card/50">
      <div aria-hidden className="absolute inset-0 opacity-40 [background-image:radial-gradient(rgba(255,255,255,.35)_1px,transparent_1.2px)] [background-size:8px_8px]" />
      <Nubs tone="light" size={5} />
      {children}
    </div>
  );
}

function KitIllustration({ on }: { on: boolean }) {
  const items = ["Names", "Money", "Label rules", "Factories", "Launch plan"];
  return (
    <div className="relative w-[250px] bg-white px-4 py-3 text-ink">
      <p className="text-sm text-ink/60">Brand kit · protein coffee</p>
      <ul className="mt-2 space-y-1.5">
        {items.map((x, i) => (
          <li key={x} className="flex items-center justify-between label text-xs transition-opacity duration-300" style={{ opacity: on ? 1 : 0.15, transitionDelay: `${300 + i * 260}ms` }}>
            <span>{x}</span>
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-blue" fill="none" stroke="currentColor" strokeWidth="2" aria-label="ready"><path d="M3.5 8.5l3 3 6-7" /></svg>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TeamIllustration({ on }: { on: boolean }) {
  const cells = 15;
  return (
    <div className="relative">
      <div className="grid grid-cols-[repeat(5,56px)] grid-rows-[repeat(3,56px)] border-l border-t border-white/10">
        {Array.from({ length: cells }).map((_, i) => (
          <span key={i} className="flex items-center justify-center border-b border-r border-white/10">
            <span className="flex h-7 w-7 items-center justify-center border border-white/50 bg-white/10 label text-[10px] text-white transition-all duration-300" style={{ opacity: on ? 1 : 0, transform: on ? "scale(1)" : "scale(0.4)", transitionDelay: `${200 + i * 90}ms` }}>
              {["CEO", "CoS", "STR", "PRD", "SRC", "REG", "BRD", "COM", "GRO", "CX", "OPS", "FIN", "DAT", "QA", "CMO"][i]}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

function ApproveIllustration({ on }: { on: boolean }) {
  return (
    <div className="relative w-[268px]">
      <div className="bg-white px-4 py-3 text-ink">
        <p className="label text-[11px] text-ink/50">performance-marketer · ₹ spend</p>
        <p className="mt-1 text-sm leading-snug">Raise Meta budget ₹6k → ₹9k/day on 3 ads above 2.4× ROAS</p>
        <div className="mt-3 flex gap-2">
          <span className={`flex h-8 items-center gap-1.5 px-3 text-xs font-semibold text-white transition-colors duration-300 [transition-delay:900ms] ${on ? "bg-blue" : "bg-ink"}`}>
            {on && <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M3.5 8.5l3 3 6-7" /></svg>}
            {on ? "Approved" : "Approve"}
          </span>
          <span className={`flex h-8 items-center border border-ink px-3 text-xs font-semibold transition-opacity duration-300 [transition-delay:900ms] ${on ? "opacity-30" : ""}`}>Decline</span>
        </div>
        {on && <p className="mt-2 label text-[11px] text-ink/50 animate-stamp [animation-delay:1100ms]">Logged · Meta budget updated</p>}
      </div>
    </div>
  );
}

const STEPS = [
  { n: 1, tag: "LIVE TODAY", t: "Start free", d: "Free tools and a brand kit for your idea, or a free audit of the store you already run. No card, no login.", ill: KitIllustration },
  { n: 2, tag: "EARLY ACCESS", t: "Turn on your teams", d: "Connect your store and switch on the departments you need. Agents work from a synced copy of your orders, stock and payouts.", ill: TeamIllustration },
  { n: 3, tag: "EARLY ACCESS", t: "Approve and run", d: "Spending, price changes and messages to customers wait for your yes. As trust builds, you let routine work run on its own.", ill: ApproveIllustration },
];

export function Steps() {
  const [ref, on] = useInView<HTMLOListElement>();
  return (
    <ol ref={ref} className="mt-14 grid gap-4 md:grid-cols-3 lg:mt-[114px]">
      {STEPS.map(({ n, tag, t, d, ill: Ill }) => (
        <li key={n} className="flex flex-col gap-3 border border-white/20 bg-white/10 p-3 transition-colors duration-200 hover:bg-white/5">
          <Box><Ill on={on} /></Box>
          <div className="flex flex-col gap-4 p-3">
            <p className="label text-sm font-medium leading-6 text-white/40">STEP {n} · {tag}</p>
            <div className="flex flex-col gap-2">
              <h3 className="display text-[32px] leading-[1.15] tracking-[-0.03em] text-white">{t}</h3>
              <p className="text-sm leading-[1.5] tracking-[-0.015em] text-white/60">{d}</p>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
