/** Headline emphasis: signal-gradient text with a soft glow. <Hl>agents</Hl>. */
export function Hl({ children, tone = "light", animate = false, delay = 0 }: { children: React.ReactNode; tone?: "light" | "dark"; animate?: boolean; delay?: number }) {
  return (
    <span
      className={`relative inline-block [&_*]:!text-transparent text-signal-anim ${tone === "light" ? "drop-shadow-[0_0_28px_rgba(139,123,255,0.45)]" : ""} ${animate ? "tw-hl" : ""}`}
      style={{ ["--d" as string]: delay }}
    >
      {children}
    </span>
  );
}

/** Retired: square corner nubs. Kept as a no-op so callers still compile. */
export function Nubs(props: { tone?: "dark" | "light"; size?: number }) {
  void props;
  return null;
}

/** Typewriter text: characters resolve in one by one. Screen readers get the plain string. */
export function Type({ text, start = 0, className }: { text: string; start?: number; className?: string }) {
  return (
    <span className={className} aria-hidden="true">
      {[...text].map((ch, i) => (
        <span key={i} className="tw-c" style={{ ["--i" as string]: start + i }}>{ch}</span>
      ))}
    </span>
  );
}
