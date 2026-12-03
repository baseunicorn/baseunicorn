const CROWN = ["#...#...#", "##.###.##", "#########", "#########", "#########", ".........", "#########"];

/** Pixel crown mark — the board's seal. */
export function LogoMark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="-0.5 -1.5 10 10" className={className} aria-hidden="true" shapeRendering="crispEdges">
      {CROWN.flatMap((row, y) => [...row].map((c, x) => (c === "#" ? <rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill="currentColor" /> : null)))}
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark />
      <span className="display text-[1.2rem] tracking-[-0.03em] leading-none">base<span className="opacity-60">unicorn</span></span>
    </span>
  );
}

/** Big footer wordmark. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-3 sm:gap-5 lg:gap-7 ${className}`}>
      <LogoMark className="h-10 w-10 md:h-16 md:w-16 lg:h-[104px] lg:w-[104px]" />
      <span className="display text-[2.25rem] sm:text-[3.5rem] md:text-[4.5rem] lg:text-[6.5rem] tracking-[-0.04em] leading-none">baseunicorn</span>
    </span>
  );
}
