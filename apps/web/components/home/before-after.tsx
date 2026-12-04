"use client";
import { motion, useReducedMotion } from "motion/react";

/**
 * What changes, in plain words. Left: what the founder does by hand today, struck through as it scrolls
 * in. Right: what happens instead.
 */
const ROWS: [string, string][] = [
  ["Calling customers whose deliveries failed", "They're asked to pick a new slot, and the parcel goes out again"],
  ["Matching Razorpay payouts to orders in a spreadsheet", "Every payout matched; only the odd ones reach you"],
  ["Chasing the courier for COD cash", "Short or late COD payments flagged with proof"],
  ["Guessing whether a product actually makes money", "Real profit per product, every morning"],
  ["Noticing stock ran out after it ran out", "A reorder ready for your yes, days before"],
  ["Paying for ads on things you can't ship", "Ads on out-of-stock products flagged the same day"],
];

export function BeforeAfter() {
  const reduce = useReducedMotion();
  return (
    <div className="overflow-hidden rounded-[22px] border border-white/10">
      <div className="hidden grid-cols-2 border-b border-white/10 sm:grid">
        <p className="px-6 py-4 label text-[12px] uppercase tracking-[.08em] text-white/60">Tonight, by hand</p>
        <p className="border-l border-white/10 px-6 py-4 label text-[12px] uppercase tracking-[.08em] text-[#ecc880]">With BaseUnicorn</p>
      </div>
      <ul>
        {ROWS.map(([before, after], i) => (
          <li key={before} className="grid border-b border-white/10 last:border-b-0 sm:grid-cols-2">
            <p className="relative px-6 pb-1 pt-5 text-[16px] text-white/60 sm:py-6">
              <span className="relative">
                {before}
                <motion.span aria-hidden className="absolute left-0 top-1/2 h-px w-full origin-left bg-leak" initial={reduce ? false : { scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true, amount: 1 }} transition={{ duration: 0.6, delay: 0.2 + i * 0.12, ease: [0.6, 0, 0.3, 1] }} />
              </span>
            </p>
            <motion.p className="px-6 pb-5 pt-1 text-[16px] font-medium text-white sm:border-l sm:border-white/10 sm:py-6" initial={reduce ? false : { opacity: 0, x: -8 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 1 }} transition={{ duration: 0.5, delay: 0.5 + i * 0.12 }}>
              <span aria-hidden className="mr-2 text-signal">→</span>{after}
            </motion.p>
          </li>
        ))}
      </ul>
    </div>
  );
}
