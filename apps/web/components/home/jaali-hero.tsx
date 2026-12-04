"use client";
import { useEffect, useRef } from "react";
import { LogoMark } from "../logo";

/**
 * Hero backdrop: a jaali (carved Mughal lattice) drawn in gold light. Streaks of light run along the
 * lattice from your tools at the edges to the BaseUnicorn crown: the work between your tools. Your
 * cursor lights the lattice around it. Decorative; static under reduced motion and on touch.
 */
const W = 1440, H = 900, S = 60;
const TARGET = { x: 720, y: 210 };

/** Lattice walk from a vertex to the target along diamond edges (each step ±S/2 on both axes). */
function walk(x: number, y: number) {
  const pts: [number, number][] = [[x, y]];
  const h = S / 2;
  let flip = 1;
  while (x !== TARGET.x || y !== TARGET.y) {
    const dx = Math.sign(TARGET.x - x), dy = Math.sign(TARGET.y - y);
    if (dx && dy) { x += dx * h; y += dy * h; }
    else if (dx) { x += dx * h; y += flip * h; flip = -flip; }
    else { y += dy * h; x += flip * h; flip = -flip; }
    pts.push([x, y]);
    if (pts.length > 200) break;
  }
  return "M" + pts.map((p) => p.join(" ")).join(" L");
}

const SOURCES: { name: string; x: number; y: number; lx: number; ly: number; a: "start" | "end" }[] = [
  { name: "Shopify", x: 180, y: 630, lx: 196, ly: 634, a: "start" },
  { name: "Shiprocket", x: 1260, y: 630, lx: 1244, ly: 634, a: "end" },
  { name: "Razorpay", x: 180, y: 270, lx: 196, ly: 274, a: "start" },
  { name: "Zoho Books", x: 1260, y: 270, lx: 1244, ly: 274, a: "end" },
  { name: "Meta Ads", x: 360, y: 870, lx: 0, ly: 0, a: "start" },
  { name: "", x: 1080, y: 870, lx: 0, ly: 0, a: "start" },
];
const PATHS = SOURCES.map((s) => walk(s.x, s.y));

function Lattice({ id, line, star }: { id: string; line: number; star: number }) {
  return (
    <>
      <defs>
        <pattern id={id} width={S} height={S} patternUnits="userSpaceOnUse">
          <path d={`M${S / 2} 0 L${S} ${S / 2} L${S / 2} ${S} L0 ${S / 2}Z`} fill="none" stroke="#ecc880" strokeOpacity={line} />
          <path d="M30 19 L33 27 L41 30 L33 33 L30 41 L27 33 L19 30 L27 27Z" fill="none" stroke="#ecc880" strokeOpacity={star} />
          <circle cx="30" cy="0" r="1.6" fill="#ecc880" fillOpacity={line * 2} />
        </pattern>
      </defs>
      <rect width={W} height={H} fill={`url(#${id})`} />
    </>
  );
}

export function JaaliHero() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - r.left}px`);
        el.style.setProperty("--my", `${e.clientY - r.top}px`);
      });
    };
    el.parentElement?.addEventListener("pointermove", move);
    return () => { el.parentElement?.removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
  }, []);

  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" style={{ ["--mx" as string]: "50%", ["--my" as string]: "28%" }}>
      {/* dim lattice */}
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMin slice" className="absolute inset-0 h-full w-full [mask-image:radial-gradient(75%_70%_at_50%_30%,#000_30%,transparent)]">
        <Lattice id="jaali-dim" line={0.09} star={0.06} />
      </svg>
      {/* lit lattice under the cursor */}
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMin slice" className="absolute inset-0 h-full w-full [mask-image:radial-gradient(240px_at_var(--mx)_var(--my),#000,transparent)]">
        <Lattice id="jaali-lit" line={0.45} star={0.35} />
      </svg>
      {/* light running from the tools to the crown */}
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMin slice" className="absolute inset-0 h-full w-full">
        <defs>
          <filter id="glow"><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>
        {PATHS.map((d, i) => (
          <g key={i}>
            <path d={d} fill="none" stroke="#ecc880" strokeOpacity=".14" />
            <path d={d} pathLength={1000} fill="none" stroke={i % 2 ? "#3ddc97" : "#ffd27a"} strokeWidth="2" strokeLinecap="round" filter="url(#glow)" className="streak" style={{ animationDelay: `${i * 0.9}s`, animationDuration: `${4.5 + (i % 3) * 0.8}s` }} />
          </g>
        ))}
        <foreignObject x={TARGET.x - 46} y={TARGET.y - 46} width="92" height="92">
          <div className="crown-glow grid h-full w-full place-items-center rounded-[26px] border border-[#ecc880]/60 bg-night text-[#ffd27a]">
            <LogoMark className="h-11 w-11" />
          </div>
        </foreignObject>
        {SOURCES.filter((s) => s.name && s.ly).map((s) => (
          <g key={s.name} className="hidden sm:block">
            <circle cx={s.x} cy={s.y} r="4" fill="#ecc880" />
            <text x={s.lx} y={s.ly} textAnchor={s.a} fontSize="14" fill="#ecc880" fillOpacity=".85" className="font-mono">{s.name}</text>
          </g>
        ))}
      </svg>
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-night" />
    </div>
  );
}

/** The same lattice, dim and still: a backdrop for inner page headers. */
export function JaaliBackdrop() {
  return (
    <svg aria-hidden viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMin slice" className="pointer-events-none absolute inset-0 -z-10 h-full w-full [mask-image:radial-gradient(70%_80%_at_50%_0%,#000_20%,transparent)]">
      <Lattice id="jaali-backdrop" line={0.12} star={0.08} />
    </svg>
  );
}
