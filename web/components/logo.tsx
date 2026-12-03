const CROWN = ["#...#...#", "##.###.##", "#########", "#########", "#########", ".........", "#########"];

/** Pixel crown mark — the board's seal. */
export function LogoMark({ className = "h-6 w-6", plain = false }: { className?: string; plain?: boolean }) {
  return (
    <svg viewBox="-0.5 -1.5 10 10" className={className} aria-hidden="true" shapeRendering="crispEdges">
      {CROWN.flatMap((row, y) => [...row].map((c, x) => (c === "#" ? <rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={plain || y > 0 ? "currentColor" : "#e04e1b"} /> : null)))}
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark />
      <span className="text-[1.05rem] font-semibold tracking-[-0.03em] leading-none">mogul<span className="text-muted">os</span></span>
    </span>
  );
}

/** Big footer wordmark. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-4 sm:gap-7 ${className}`}>
      <LogoMark className="h-14 w-14 sm:h-[104px] sm:w-[104px]" />
      <span className="display text-[4rem] sm:text-[8rem] leading-none">mogul<em className="text-accent">os</em></span>
    </span>
  );
}
