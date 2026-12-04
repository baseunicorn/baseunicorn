"use client";
import { Moon, Sun, Sunrise, Sunset } from "lucide-react";
import { useEffect, useState } from "react";

/**
 * The page is a day in a founder's life. This clock sits at the side on wide screens, shows the time of
 * the section you're reading, and jumps to any moment when clicked. Sections opt in with `data-time`.
 */
const STOPS = [
  { id: "t-night", time: "11:47 pm", icon: Moon },
  { id: "t-sleep", time: "2:00 am", icon: Moon },
  { id: "t-morning", time: "8:00 am", icon: Sunrise },
  { id: "t-noon", time: "11:00 am", icon: Sun },
  { id: "t-evening", time: "6:00 pm", icon: Sunset },
];

export function DayClock() {
  const [on, setOn] = useState<string | null>(null);
  useEffect(() => {
    const els = STOPS.map((s) => document.getElementById(s.id)).filter(Boolean) as HTMLElement[];
    if (!els.length || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (vis) setOn(vis.target.id);
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: [0, 0.25, 0.5] },
    );
    els.forEach((e) => io.observe(e));
    const top = () => { if (window.scrollY < 300) setOn(null); };
    window.addEventListener("scroll", top, { passive: true });
    return () => { io.disconnect(); window.removeEventListener("scroll", top); };
  }, []);

  const cur = STOPS.find((s) => s.id === on);
  return (
    <nav aria-label="A day with BaseUnicorn" className={`fixed left-3 top-1/2 z-40 hidden -translate-y-1/2 transition-opacity duration-500 min-[1360px]:block ${cur ? "opacity-100" : "pointer-events-none opacity-0"}`}>
      <ol className="flex flex-col gap-3">
        {STOPS.map((s) => {
          const active = s.id === on;
          const Icon = s.icon;
          return (
            <li key={s.id}>
              <a href={`#${s.id}`} aria-current={active ? "step" : undefined} className={`group flex items-center gap-3 rounded-full py-1 pl-1 pr-3 transition-colors ${active ? "bg-[#ecc880]/15 text-[#ffd27a]" : "text-white/70 hover:text-white"}`}>
                <span className={`grid size-7 place-items-center rounded-full border ${active ? "border-[#ecc880]" : "border-white/20"}`}><Icon className="size-3.5" strokeWidth={1.8} /></span>
                <span className="hidden label text-[12px] min-[1560px]:inline">{s.time}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
