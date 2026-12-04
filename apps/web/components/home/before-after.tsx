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
    <div className="ui-card overflow-hidden">
      <div className="hidden grid-cols-2 border-b border-hair sm:grid">
        <p className="px-6 py-4 text-[13px] font-semibold text-fg-2">By hand, today</p>
        <p className="border-l border-hair px-6 py-4 text-[13px] font-semibold text-brand">With BaseUnicorn</p>
      </div>
      <ul>
        {ROWS.map(([before, after], i) => (
          <li key={before} className="grid border-b border-hair last:border-b-0 sm:grid-cols-2">
            <p className="px-6 pb-1 pt-5 text-[16px] text-fg-2 sm:py-6">
              <motion.span className="line-through decoration-[1.5px]" initial={reduce ? false : { textDecorationColor: "rgba(198,40,40,0)" }} whileInView={{ textDecorationColor: "rgba(198,40,40,.75)" }} viewport={{ once: true, amount: 0.5 }} transition={{ duration: 0.6, delay: 0.2 + i * 0.12 }}>
                {before}
              </motion.span>
            </p>
            <motion.p className="px-6 pb-5 pt-1 text-[16px] font-medium text-fg sm:border-l sm:border-hair sm:py-6" initial={reduce ? false : { opacity: 0, x: -8 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.5 }} transition={{ duration: 0.5, delay: 0.4 + i * 0.12 }}>
              <span aria-hidden className="mr-2 text-brand">→</span>{after}
            </motion.p>
          </li>
        ))}
      </ul>
    </div>
  );
}
