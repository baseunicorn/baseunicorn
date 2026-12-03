"use client";
import { useEffect, useRef, useState } from "react";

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
    <div className="relative flex h-[262px] items-center justify-center overflow-hidden rounded-xl border border-white/[0.06] bg-[radial-gradient(120%_90%_at_50%_0%,rgba(139,123,255,0.16),transparent_70%)]">
      <div aria-hidden className="absolute inset-0 opacity-50 [background-image:radial-gradient(rgba(200,205,255,.22)_1px,transparent_1.3px)] [background-size:16px_16px] [mask-image:radial-gradient(closest-side,#000,transparent)]" />
      {children}
    </div>
  );
}

function KitIllustration({ on }: { on: boolean }) {
  const items = ["Names", "Cost-to-MRP", "Compliance", "Suppliers", "Launch plan"];
  return (
    <div className="relative w-[250px] rounded-xl border border-white/10 bg-void-2/80 px-4 py-3 text-white shadow-[0_20px_50px_-20px_rgba(139,123,255,0.6)] backdrop-blur">
      <p className="label text-xs text-white/45">brand-kit / protein-coffee</p>
      <ul className="mt-2 space-y-1.5">
        {items.map((x, i) => (
          <li key={x} className="flex items-center justify-between text-[13px] transition-opacity duration-300" style={{ opacity: on ? 1 : 0.15, transitionDelay: `${300 + i * 260}ms` }}>
            <span>{x}</span>
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-accent-2" fill="none" stroke="currentColor" strokeWidth="2" aria-label="ready"><path d="M3.5 8.5l3 3 6-7" /></svg>
          </li>
        ))}
      </ul>
    </div>
  );
}

function HireIllustration({ on }: { on: boolean }) {
  const cells = 15;
  return (
    <div className="relative">
      <div className="grid grid-cols-[repeat(5,56px)] grid-rows-[repeat(3,56px)]">
        {Array.from({ length: cells }).map((_, i) => (
          <span key={i} className="flex items-center justify-center">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-accent/40 bg-accent/10 label text-[10px] text-white shadow-[0_0_16px_-4px_rgba(139,123,255,0.8)] transition-all duration-500" style={{ opacity: on ? 1 : 0, transform: on ? "scale(1)" : "scale(0.4)", transitionDelay: `${200 + i * 90}ms` }}>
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
    <div className="relative w-[268px] rounded-xl border border-white/10 bg-void-2/80 px-4 py-3 text-white shadow-[0_20px_50px_-20px_rgba(139,123,255,0.6)] backdrop-blur">
      <p className="label text-[11px] text-white/40">performance-marketer · spend</p>
      <p className="mt-1.5 text-[13px] leading-snug text-white/85">Raise Meta budget ₹6k → ₹9k/day on 3 ads above 2.4× ROAS</p>
      <div className="mt-3 flex gap-2">
        <span className={`flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-all duration-500 [transition-delay:900ms] ${on ? "bg-gradient-to-r from-accent to-accent-2 text-white shadow-[0_0_24px_-4px_rgba(62,230,255,0.8)]" : "bg-white text-void"}`}>
          {on && <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M3.5 8.5l3 3 6-7" /></svg>}
          {on ? "Approved" : "Approve"}
        </span>
        <span className="flex h-8 items-center rounded-lg border border-white/15 px-3 text-xs font-semibold text-white/60">Decline</span>
      </div>
    </div>
  );
}

const STEPS = [
  { n: 1, t: "Shape the brand", d: "A free brand kit in minutes: names, numbers, compliance and a 30-day plan.", ill: KitIllustration },
  { n: 2, t: "Hire your company", d: "One import gives you 12 teams and 34 agents, pre-filled with your kit.", ill: HireIllustration },
  { n: 3, t: "Approve and run", d: "Agents do the work. Anything irreversible waits for your approval.", ill: ApproveIllustration },
];

export function Steps() {
  const [ref, on] = useInView<HTMLOListElement>();
  return (
    <ol ref={ref} className="mt-14 grid gap-4 md:grid-cols-3 lg:mt-20">
      {STEPS.map(({ n, t, d, ill: Ill }) => (
        <li key={n} className="glow-card flex flex-col gap-3 bg-void-2/60 p-3 backdrop-blur">
          <Box><Ill on={on} /></Box>
          <div className="flex flex-col gap-4 p-3">
            <p className="label text-xs leading-6 text-accent-2/80">0{n}</p>
            <div className="flex flex-col gap-2">
              <h3 className="display text-[26px] leading-[1.15] text-white">{t}</h3>
              <p className="text-sm leading-[1.6] text-white/55">{d}</p>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
