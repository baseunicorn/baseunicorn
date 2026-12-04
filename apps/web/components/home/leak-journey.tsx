"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { STATS, type Stat } from "@/lib/stats";
import { useInView } from "../motion/reveal";

/**
 * An order's journey across your tools. Today: money drips out at five seams (industry figures, each
 * with its source). Flip the switch: each seam gets the workflow that watches it.
 */
type Stop = { label: string; tool: string; leak?: { stat: Stat; title: string }; fix?: { title: string; slug: string } };
const STOPS: Stop[] = [
  { label: "Order placed", tool: "Shopify", leak: { stat: STATS.codRto, title: "Risky COD orders ship anyway" }, fix: { title: "COD risk check", slug: "cod-risk" } },
  { label: "Shipped", tool: "Shiprocket", leak: { stat: STATS.weight, title: "Billed for weight you didn't ship" }, fix: { title: "Courier overcharges", slug: "courier-overcharges" } },
  { label: "Delivery failed", tool: "Shiprocket", leak: { stat: STATS.ndr, title: "Failed deliveries come back as returns" }, fix: { title: "Failed delivery rescue", slug: "failed-deliveries" } },
  { label: "COD collected", tool: "Courier", leak: { stat: STATS.remit, title: "Cash waits, sometimes short" }, fix: { title: "COD remittance", slug: "cod-remittance" } },
  { label: "Gateway payout", tool: "Razorpay", leak: { stat: STATS.payout, title: "Payouts that don't add up" }, fix: { title: "Gateway payouts", slug: "gateway-payouts" } },
  { label: "In the books", tool: "Zoho Books" },
];

export function LeakJourney() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, 0.25);
  const [fixed, setFixed] = useState(false);
  return (
    <div ref={ref}>
      <div className="flex flex-wrap items-center gap-4">
        <div role="radiogroup" aria-label="Show the journey" className="inline-flex rounded-full border border-white/20 p-1">
          {([false, true] as const).map((v) => (
            <button key={String(v)} role="radio" aria-checked={fixed === v} onClick={() => setFixed(v)} className={`h-10 rounded-full px-5 text-sm font-semibold transition-colors ${fixed === v ? (v ? "bg-signal text-night" : "bg-leak text-white") : "text-white/75 hover:text-white"}`}>
              {v ? "With BaseUnicorn" : "Today"}
            </button>
          ))}
        </div>
        <p className="text-sm text-white/75">{fixed ? "Each seam has a workflow watching it." : "Industry figures, with sources. Not your numbers."}</p>
      </div>

      <ol className="relative mt-12 grid gap-0 lg:grid-cols-6">
        {/* the line */}
        <span aria-hidden className="absolute left-[11px] top-0 h-full w-px bg-white/15 lg:left-0 lg:top-[11px] lg:h-px lg:w-full" />
        <span aria-hidden className={`absolute left-[11px] top-0 w-px transition-all duration-[2200ms] ease-out lg:left-0 lg:top-[11px] lg:h-px ${fixed ? "bg-signal" : "bg-white/60"} ${seen ? "h-full lg:w-full" : "h-0 lg:w-0"}`} />
        {STOPS.map((s, i) => (
          <li key={s.label} className="relative pb-10 pl-10 lg:pb-0 lg:pl-0 lg:pr-4 lg:pt-12" style={{ transitionDelay: `${i * 260}ms` }}>
            <span aria-hidden className={`absolute left-0 top-0 grid size-[23px] place-items-center rounded-full border bg-night transition-colors duration-500 lg:top-0 ${s.leak ? (fixed ? "border-signal" : "border-leak") : "border-white/50"}`}>
              <span className={`size-2.5 rounded-full transition-colors duration-500 ${s.leak ? (fixed ? "bg-signal" : "bg-leak") : "bg-white/70"}`} />
            </span>
            {s.leak && !fixed && seen && <span aria-hidden className="drip absolute left-[8px] top-[26px] h-2 w-1.5 bg-leak lg:left-[8px]" style={{ animationDelay: `${i * 300}ms` }} />}
            <p className="label text-[13px] text-white/70">{s.tool}</p>
            <p className="mt-1 text-[17px] font-semibold leading-tight text-white">{s.label}</p>
            {s.leak && (
              <div className="mt-3 min-h-[118px]">
                {!fixed ? (
                  <>
                    <p className="text-[15px] font-semibold leading-snug text-leak">{s.leak.title}</p>
                    <p className="mt-1.5 display text-[22px] text-white">{s.leak.stat.value}</p>
                    <p className="mt-1 text-[13px] leading-snug text-white/75">{s.leak.stat.claim}</p>
                    <a href={s.leak.stat.url} target="_blank" rel="noreferrer" className="mt-1.5 inline-block label text-[12px] text-white/70 underline underline-offset-2 hover:text-white">{s.leak.stat.source} ↗</a>
                  </>
                ) : (
                  s.fix && (
                    <Link href={`/workflows#${s.fix.slug}`} className="group block">
                      <p className="text-[15px] font-semibold text-signal">Watched by</p>
                      <p className="mt-1.5 display text-[20px] leading-tight text-white group-hover:underline group-hover:underline-offset-4">{s.fix.title} →</p>
                    </Link>
                  )
                )}
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
