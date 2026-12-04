/**
 * The morning screen inside a square phone frame. Demo brand, sample numbers: the label is always visible.
 * Numbers carry their data status as glyph + word for screen readers (✓ verified, ≈ estimated).
 */
const KPIS: { label: string; value: string; s: "verified" | "estimated" }[] = [
  { label: "Orders yesterday", value: "214", s: "verified" },
  { label: "Profit after ads", value: "₹38,200", s: "estimated" },
  { label: "Returns (RTO)", value: "11%", s: "verified" },
];

const NEEDS = ["Re-attempt 7 failed deliveries", "Dispute ₹2,140 courier overcharge", "Reorder Cold Brew 200 g"];

export function StatusGlyph({ s }: { s: "verified" | "estimated" }) {
  return s === "verified" ? (
    <span className="ml-1.5 text-[0.7em] text-blue" title="Verified"><span aria-hidden>✓</span><span className="sr-only">verified</span></span>
  ) : (
    <span className="ml-1.5 text-[0.7em] text-amber" title="Estimated"><span aria-hidden>≈</span><span className="sr-only">estimated</span></span>
  );
}

export function Phone({ className = "" }: { className?: string }) {
  return (
    <figure className={`w-full max-w-[340px] border-[10px] border-ink bg-ink shadow-[18px_18px_0_0_rgba(0,0,0,0.18)] ${className}`}>
      <div className="flex min-h-[600px] flex-col bg-white px-5 pb-5 pt-3.5 text-ink">
        <div aria-hidden className="flex justify-between label text-xs text-ink/60"><span>8:00</span><span>●●● ▮</span></div>
        <p className="mt-6 display text-[28px] tracking-[-0.04em]">Good morning.</p>
        <p className="mt-1 text-[13px] text-ink/60">Tuesday · Demo brand</p>
        <dl className="mt-5 border-t border-line">
          {KPIS.map((k) => (
            <div key={k.label} className="flex items-baseline justify-between border-b border-line py-3.5">
              <dt className="text-sm text-ink/70">{k.label}</dt>
              <dd className="display text-[22px] tracking-[-0.03em]">{k.value}<StatusGlyph s={k.s} /></dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 label text-[13px] text-ink/60">3 need you</p>
        <ul>
          {NEEDS.map((n) => (
            <li key={n} className="flex items-center justify-between gap-3 border-b border-line py-3 text-[14.5px] font-semibold leading-snug">
              {n}<span aria-hidden className="size-2 shrink-0 bg-blue" />
            </li>
          ))}
        </ul>
        <figcaption className="mt-auto pt-5 label text-[11px] text-ink/60">Demo brand. Sample numbers.</figcaption>
      </div>
    </figure>
  );
}
