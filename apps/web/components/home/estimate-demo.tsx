"use client";
import { useState } from "react";
import { CountUp } from "../motion/count-up";

/**
 * The honest number, interactive. The estimate admits what's missing; add the missing cost and it
 * becomes verified. Demo brand: profit in whole rupees, 410 units sold yesterday across the 2 SKUs
 * without a packaging cost. Arithmetic is plain integer maths here, not a model.
 */
const BASE = 38_200;
const UNITS = 410;
const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

export function EstimateDemo() {
  const [pkg, setPkg] = useState("");
  const [done, setDone] = useState<number | null>(null);
  const value = done == null ? BASE : BASE - UNITS * done;

  return (
    <div className="text-center">
      <p className="display text-[72px] leading-[0.9] tracking-[-0.06em] sm:text-[150px]">
        <CountUp to={value} format={inr} />
        <sup className={`relative top-[0.25em] ml-[0.08em] align-top text-[0.3em] tracking-normal transition-colors ${done == null ? "text-amber" : "text-blue"}`}>
          {done == null ? <><span aria-hidden>≈</span><span className="sr-only">estimated</span></> : <><span aria-hidden>✓</span><span className="sr-only">verified</span></>}
        </sup>
      </p>
      <p className="mt-5 text-lg text-ink/70">Yesterday&apos;s profit after ads · demo brand</p>

      <div className="mx-auto mt-9 max-w-[600px]" aria-live="polite">
        {done == null ? (
          <form
            onSubmit={(e) => { e.preventDefault(); const n = Math.round(Number(pkg)); if (Number.isFinite(n) && n >= 0 && n <= 500) setDone(n); }}
            className="flex flex-col items-stretch gap-3 rounded-2xl bg-amber-soft p-5 text-left text-[#5c3b00] sm:flex-row sm:items-center"
          >
            <p className="flex-1 text-base"><b className="label font-semibold">Estimated.</b> Packaging cost is missing for 2 products.</p>
            <label className="flex items-center rounded-full border border-[#5c3b00]/30 bg-white pl-1 focus-within:border-ink">
              <span className="px-3 label text-sm">₹</span>
              <input aria-label="Packaging cost per unit, in rupees" inputMode="numeric" type="number" min="0" max="500" required value={pkg} onChange={(e) => setPkg(e.target.value)} placeholder="6" className="h-11 w-20 bg-transparent label text-base text-ink outline-none" />
              <span className="pr-3 label text-xs">/ unit</span>
            </label>
            <button type="submit" className="btn h-11 bg-ink px-5 text-white hover:bg-ink-3">Add it</button>
          </form>
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-2xl bg-mint-soft p-5 text-[#0b4a2e] sm:flex-row sm:justify-between">
            <p className="text-base"><b className="label font-semibold">Verified.</b> Every input is in: {inr(done)} × {UNITS} units of packaging included.</p>
            <button type="button" onClick={() => { setDone(null); setPkg(""); }} className="text-sm font-semibold underline underline-offset-4">Reset</button>
          </div>
        )}
      </div>
    </div>
  );
}
