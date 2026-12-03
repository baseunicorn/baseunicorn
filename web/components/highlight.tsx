/** Headline emphasis: the phrase turns italic in the accent colour. <Hl>agents</Hl>. */
export function Hl({ children, animate = false, delay = 0 }: { children: React.ReactNode; tone?: "light" | "dark"; animate?: boolean; delay?: number }) {
  return (
    <em className={`italic text-accent [&_*]:!text-accent ${animate ? "tw-hl" : ""}`} style={{ ["--d" as string]: delay }}>
      {children}
    </em>
  );
}

/** Retired: square corner nubs. Kept as a no-op so callers still compile. */
export function Nubs(props: { tone?: "dark" | "light"; size?: number }) {
  void props;
  return null;
}

/** Headline text: characters settle in one by one. Screen readers get the plain string. */
export function Type({ text, start = 0, className }: { text: string; start?: number; className?: string }) {
  return (
    <span className={className} aria-hidden="true">
      {[...text].map((ch, i) => (
        <span key={i} className="tw-c" style={{ ["--i" as string]: start + i }}>{ch}</span>
      ))}
    </span>
  );
}
