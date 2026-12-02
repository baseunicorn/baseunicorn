const CROWN = ["#...#...#", "##.###.##", "#########", "#########", "#########", ".........", "#########"];

/** Pixel crown mark — the board's seal. */
export function LogoMark({ className = "h-6 w-6", plain = false }: { className?: string; plain?: boolean }) {
  return (
    <svg viewBox="-0.5 -1.5 10 10" className={className} aria-hidden="true" shapeRendering="crispEdges">
      <defs>
        <linearGradient id="mogul-signal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a79bff" />
          <stop offset="1" stopColor="#3ee6ff" />
        </linearGradient>
      </defs>
      {CROWN.flatMap((row, y) => [...row].map((c, x) => (c === "#" ? <rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={plain ? "currentColor" : "url(#mogul-signal)"} /> : null)))}
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark />
      <span className="display text-[1.2rem] tracking-[-0.03em] leading-none">mogul<span className="opacity-60">os</span></span>
    </span>
  );
}

/** Big footer wordmark. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-4 sm:gap-7 ${className}`}>
      <LogoMark className="h-14 w-14 sm:h-[104px] sm:w-[104px]" />
      <span className="display text-[3.5rem] sm:text-[6.5rem] tracking-[-0.04em] leading-none">mogulos</span>
    </span>
  );
}
