"use client";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { LEAK_DEFAULTS, leakCheck, type LeakCheckResult } from "@baseunicorn/core/free/leak-check";
import { formatMinor } from "@baseunicorn/core/money";
import { track } from "../analytics";

/**
 * Five numbers in, the founder's own rupee figure out. The maths runs in core/free/leak-check.ts
 * (deterministic, paise); nothing is sent or stored. Every result is labelled estimated, and what we
 * can't know without the brand's invoices is shown as missing, never guessed.
 */
type Field = "orders" | "aov" | "cod" | "rto" | "ship" | "days";
const FIELDS: { id: Field; label: string; unit: string; placeholder: string; step?: string; hint?: { use: number; text: string; url: string } }[] = [
  { id: "orders", label: "Orders a month", unit: "orders", placeholder: "3000" },
  { id: "aov", label: "Average order value", unit: "₹", placeholder: "799" },
  { id: "cod", label: "Orders paid by COD", unit: "%", placeholder: "50", step: "0.1" },
  { id: "rto", label: "COD orders that come back (RTO)", unit: "%", placeholder: "20", step: "0.01", hint: { use: LEAK_DEFAULTS.rtoPct.value, text: `Not sure? Use ${LEAK_DEFAULTS.rtoPct.value}%, ${LEAK_DEFAULTS.rtoPct.source}'s FY26 average`, url: LEAK_DEFAULTS.rtoPct.url } },
  { id: "ship", label: "Shipping cost per order", unit: "₹", placeholder: "70" },
  { id: "days", label: "Days until COD is paid to you", unit: "days", placeholder: "10", hint: { use: LEAK_DEFAULTS.remitDays.value, text: `Not sure? Use ${LEAK_DEFAULTS.remitDays.value} (typical is 7–15, ${LEAK_DEFAULTS.remitDays.source})`, url: LEAK_DEFAULTS.remitDays.url } },
];

/** Estimates read in whole rupees: paise would suggest precision an estimate doesn't have. */
const inr = (minor: number) => formatMinor(Math.round(minor / 100) * 100, "INR").replace(/\.00$/, "");

export function LeakForm() {
  const [v, setV] = useState<Record<Field, string>>({ orders: "", aov: "", cod: "", rto: "", ship: "", days: "" });
  const [out, setOut] = useState<LeakCheckResult | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const run = (e: React.FormEvent) => {
    e.preventDefault();
    const n = (k: Field) => Number(v[k]);
    try {
      const r = leakCheck({
        ordersPerMonth: Math.round(n("orders")),
        aovMinor: Math.round(n("aov") * 100),
        codSharePct: n("cod"),
        rtoPct: n("rto"),
        shippingMinor: Math.round(n("ship") * 100),
        remitDays: Math.round(n("days")),
      });
      setOut(r);
      setErr(null);
      track("leak_check_run", { orders: n("orders"), cod: n("cod") });
      requestAnimationFrame(() => document.getElementById("leak-result")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch {
      setErr("Check the numbers: orders 1 to 10 lakh, percentages 0 to 100, order value ₹1 to ₹1 lakh, days up to 90.");
    }
  };

  return (
    <div>
      <form onSubmit={run} className="ui-card p-5 sm:p-8">
        <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
          {FIELDS.map((f) => (
            <div key={f.id}>
              <label htmlFor={`lk-${f.id}`} className="block text-[15px] font-semibold text-fg">{f.label}</label>
              <div className="mt-2 flex items-stretch overflow-hidden rounded-[10px] border border-hair shadow-[0_1px_2px_rgb(0_22_62/.04)] transition-[border-color,box-shadow] hover:border-fg/25 focus-within:!border-brand focus-within:shadow-[0_0_0_3px_rgb(0_119_75/.15)]">
                {f.unit === "₹" && <span className="flex items-center border-r border-hair bg-canvas px-3 text-sm text-fg-2">₹</span>}
                <input id={`lk-${f.id}`} inputMode="decimal" type="number" min="0" step={f.step ?? "1"} required placeholder={f.placeholder} value={v[f.id]} onChange={(e) => setV((x) => ({ ...x, [f.id]: e.target.value }))} className="h-12 w-full min-w-0 bg-white px-3 font-mono text-base text-fg outline-none placeholder:text-fg-2/60" />
                {f.unit !== "₹" && <span className="flex items-center border-l border-hair bg-canvas px-3 text-sm text-fg-2">{f.unit}</span>}
              </div>
              {f.hint && (
                <p className="mt-2 text-sm text-fg-2">
                  <button type="button" onClick={() => setV((x) => ({ ...x, [f.id]: String(f.hint!.use) }))} className="text-left underline decoration-hair underline-offset-4 transition-colors hover:text-brand hover:decoration-brand">{f.hint.text}</button>{" "}
                  <a href={f.hint.url} target="_blank" rel="noreferrer" className="whitespace-nowrap text-[13px] font-medium text-brand hover:underline hover:underline-offset-4">Source ↗</a>
                </p>
              )}
            </div>
          ))}
        </div>
        {err && <p role="alert" className="mt-6 text-sm text-rose">{err}</p>}
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <button type="submit" className="btn btn-lg btn-primary btn-arrow">Show my leaks <ArrowRight aria-hidden className="size-4" /></button>
          <span className="text-sm text-fg-2">Worked out in your browser. Nothing is sent or saved.</span>
        </div>
      </form>

      {out && <Result r={out} />}
    </div>
  );
}

function Result({ r }: { r: LeakCheckResult }) {
  return (
    <section id="leak-result" aria-live="polite" className="mt-12 scroll-mt-6">
      <p className="kicker">Your estimate</p>
      <h2 className="display mt-4 text-[44px] leading-[1] text-fg sm:text-[68px]">
        {inr(r.returnsCostMinor)}<sup className="ml-1 align-top text-[0.4em] text-amber" title="Estimated">≈</sup>
        <span className="mt-3 block text-[0.4em] font-medium tracking-[-0.015em] text-fg-2">a month lost to cash-on-delivery returns</span>
      </h2>

      <dl className="mt-10 border-t border-fg">
        <Row label="COD returns, shipping out and back" value={`${inr(r.returnsCostMinor)} a month`} s="estimated" why={`${r.formulas.returnsCost}. ${r.rtoOrders.toLocaleString("en-IN")} of ${r.codOrders.toLocaleString("en-IN")} COD orders.`} />
        <Row label="Each 1 point less RTO saves" value={`${inr(r.perRtoPointMinor)} a month`} s="estimated" why={r.formulas.perRtoPoint} />
        <Row label="Cash always waiting in COD payouts" value={inr(r.codWaitingMinor)} s="estimated" why={r.formulas.codWaiting} />
        <Row label="Courier weight overcharges" value="Unknown" s="missing" why="Needs your courier invoices. Once Shiprocket is connected, every parcel is checked against its packed weight." />
        <Row label="Gaps in gateway payouts" value="Unknown" s="missing" why="Needs your Razorpay settlements. Once connected, every payout line is matched to its orders." />
      </dl>
      <p className="mt-4 text-sm text-fg-2">Estimates from your numbers. Packaging and the stock tied up in returns aren&apos;t counted, so the real cost is likely higher.</p>

      <div className="mt-12 flex flex-col gap-5 rounded-[16px] bg-brand p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <p className="display text-[24px] leading-tight sm:text-[30px]">Want this found and fixed every day?</p>
        <Link href="/#early-access" className="btn btn-lg btn-onbrand btn-arrow shrink-0">Get early access <ArrowRight aria-hidden className="size-4" /></Link>
      </div>
    </section>
  );
}

function Row({ label, value, s, why }: { label: string; value: string; s: "estimated" | "missing"; why: string }) {
  return (
    <div className="grid gap-2 border-b border-line py-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-8">
      <dt>
        <span className="text-[15px] font-semibold text-fg">{label}</span>
        <span className="mt-1 block text-sm leading-relaxed text-fg-2">{why}</span>
      </dt>
      <dd className="display text-[22px] text-fg sm:text-right">
        {value}{" "}
        <span className={`tag ml-1 align-middle font-sans tracking-normal ${s === "estimated" ? "bg-amber-soft text-[#5c3b00]" : "border border-dashed border-fg/30 text-fg-2"}`}>
          {s === "estimated" ? "≈ estimated" : "∅ missing"}
        </span>
      </dd>
    </div>
  );
}
