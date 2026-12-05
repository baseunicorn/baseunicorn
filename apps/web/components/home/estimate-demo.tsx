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
      <p className="display text-[52px] leading-none sm:text-[76px]">
        <CountUp to={value} format={inr} />
        <sup className={`relative top-[0.25em] ml-[0.08em] align-top text-[0.3em] tracking-normal transition-colors ${done == null ? "text-amber" : "text-blue"}`}>
          {done == null ? <><span aria-hidden>≈</span><span className="sr-only">estimated</span></> : <><span aria-hidden>✓</span><span className="sr-only">verified</span></>}
        </sup>
      </p>
      <p className="mt-3 text-[15px] text-fg-2">Yesterday&apos;s profit after ads · demo brand</p>

      <div className="mx-auto mt-7 max-w-[600px]" aria-live="polite">
        {done == null ? (
          <form
            onSubmit={(e) => { e.preventDefault(); const n = Math.round(Number(pkg)); if (Number.isFinite(n) && n >= 0 && n <= 500) setDone(n); }}
            className="flex flex-col items-stretch gap-3 rounded-xl bg-amber-soft p-4 text-left text-[#5c3b00]"
          >
            <p className="text-[14.5px]"><b className="font-semibold">Estimated.</b> Packaging cost is missing for 2 products.</p>
            <div className="flex gap-2"><label className="flex flex-1 items-center rounded-[10px] border border-[#5c3b00]/25 bg-white pl-1 focus-within:border-fg">
              <span className="px-3 label text-sm">₹</span>
              <input aria-label="Packaging cost per unit, in rupees" inputMode="numeric" type="number" min="0" max="500" required value={pkg} onChange={(e) => setPkg(e.target.value)} placeholder="6" className="h-11 w-full min-w-0 bg-transparent text-[15px] text-fg outline-none" />
              <span className="pr-3 label text-xs">/ unit</span>
            </label>
            <button type="submit" className="btn h-11 bg-fg px-5 text-white hover:bg-brand">Add packaging cost</button></div>
          </form>
        ) : (
          <div className="flex flex-col items-center gap-2 rounded-xl bg-brand-soft p-4 text-fg">
            <p className="text-[14.5px]"><b className="font-semibold text-brand">Checked ✓</b> Every input is in: {inr(done)} × {UNITS} units of packaging included.</p>
            <button type="button" onClick={() => { setDone(null); setPkg(""); }} className="text-sm font-semibold underline underline-offset-4">Reset</button>
          </div>
        )}
      </div>
    </div>
  );
}
