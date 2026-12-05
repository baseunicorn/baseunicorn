/**
 * Honest availability labels. Anything on the public site that is not built yet carries one of
 * these, so a founder never mistakes a plan for a feature.
 */
export type Availability = "live" | "early" | "soon" | "building";

const TEXT: Record<Availability, string> = { live: "Live today", early: "Early access", soon: "Coming soon", building: "Building" };

export function StatusTag({ s, tone = "light", className = "" }: { s: Availability; tone?: "light" | "blue"; className?: string }) {
  const style =
    s === "live"
      ? tone === "blue" ? "bg-white text-brand" : "bg-brand-soft text-brand"
      : s === "early"
        ? tone === "blue" ? "bg-white/15 text-white" : "bg-[#FDF3DC] text-[#7a4e00]"
        : tone === "blue" ? "border border-white/50 text-white" : "border border-hair bg-white text-fg-2";
  return (
    <span className={`tag shrink-0 ${style} ${className}`}>
      <span aria-hidden className={`size-1.5 rounded-full ${s === "live" ? "bg-current" : s === "early" ? "bg-[#A86B00]" : "border border-current"}`} />
      {TEXT[s]}
    </span>
  );
}
