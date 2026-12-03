/** Corner marks for the highlight box: a tiny diamond, echoing the jaali in the background. */
const Plus = ({ className }: { className: string }) => (
  <svg viewBox="0 0 10 10" className={`absolute h-2.5 w-2.5 ${className}`} aria-hidden="true">
    <path d="M5 1 9 5 5 9 1 5z" fill="currentColor" />
  </svg>
);

export function Hl({ children, tone = "light", animate = false, delay = 0 }: { children: React.ReactNode; tone?: "light" | "dark"; animate?: boolean; delay?: number }) {
  return (
    <span className="relative isolate inline-block px-2">
      <span aria-hidden className={`absolute inset-0 -z-10 ${tone === "light" ? "bg-white/20 text-white" : "bg-blue/10 text-ink"} ${animate ? "tw-hl" : ""}`} style={{ ["--d" as string]: delay }}>
        <Plus className="-left-[5px] -top-[5px]" />
        <Plus className="-right-[5px] -top-[5px]" />
        <Plus className="-left-[5px] -bottom-[5px]" />
        <Plus className="-right-[5px] -bottom-[5px]" />
      </span>
      {children}
    </span>
  );
}

/** Small square corner nubs for icon frames and illustration boxes. */
export function Nubs({ tone = "dark", size = 6 }: { tone?: "dark" | "light"; size?: number }) {
  const cls = tone === "dark" ? "border-ink/60 bg-white" : "border-white/60 bg-blue-card";
  const s = { width: size, height: size };
  const o = -Math.ceil(size / 2);
  return (
    <>
      <span aria-hidden className={`absolute border ${cls}`} style={{ ...s, left: o, top: o }} />
      <span aria-hidden className={`absolute border ${cls}`} style={{ ...s, right: o, top: o }} />
      <span aria-hidden className={`absolute border ${cls}`} style={{ ...s, left: o, bottom: o }} />
      <span aria-hidden className={`absolute border ${cls}`} style={{ ...s, right: o, bottom: o }} />
    </>
  );
}

/** Typewriter text: characters fade in one by one. Screen readers get the plain string. */
export function Type({ text, start = 0, className }: { text: string; start?: number; className?: string }) {
  return (
    <span className={className} aria-hidden="true">
      {[...text].map((ch, i) => (
        <span key={i} className="tw-c" style={{ ["--i" as string]: start + i }}>{ch}</span>
      ))}
    </span>
  );
}
