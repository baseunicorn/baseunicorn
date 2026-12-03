/**
 * Honest availability labels. Anything on the public site that is not built yet carries one of
 * these, so a founder never mistakes a plan for a feature.
 */
export type Availability = "live" | "early" | "soon";

const TEXT: Record<Availability, string> = { live: "Live today", early: "Early access", soon: "Coming soon" };

export function StatusTag({ s, tone = "light", className = "" }: { s: Availability; tone?: "light" | "blue"; className?: string }) {
  const style =
    s === "live"
      ? tone === "blue" ? "border-white bg-white text-ink" : "border-blue bg-blue text-white"
      : tone === "blue" ? "border-white/40 text-white/80" : "border-ink/30 text-ink/60";
  return (
    <span className={`inline-flex h-6 shrink-0 items-center gap-1.5 border px-2 label text-[11px] uppercase tracking-[0.04em] ${style} ${className}`}>
      <span aria-hidden className={`size-1.5 ${s === "live" ? (tone === "blue" ? "bg-blue" : "bg-white") : "border border-current"}`} />
      {TEXT[s]}
    </span>
  );
}
