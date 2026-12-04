"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PLAN_ROWS, PLANS } from "@/lib/plans";
import { track } from "./analytics";
import { WaitlistForm } from "./waitlist";

const Tick = () => (
  <svg viewBox="0 0 16 16" className="h-4 w-4 text-blue" fill="none" stroke="currentColor" strokeWidth="1.8" aria-label="Included"><path d="M3 8.5l3 3 7-7" /></svg>
);

function Cell({ v }: { v: string }) {
  if (v === "✓") return <Tick />;
  if (v === "—") return <span className="text-ink/30" aria-label="Not included">—</span>;
  return <>{v}</>;
}

export function PricingTable() {
  const [cur, setCur] = useState<"INR" | "USD">("INR");
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => track("pricing_view"), []);
  return (
    <div>
      <div className="flex justify-center gap-2" role="tablist" aria-label="Currency">
        {(["INR", "USD"] as const).map((c) => (
          <button key={c} role="tab" aria-selected={cur === c} onClick={() => setCur(c)} className="tab">
            {c === "INR" ? "₹ India" : "$ Global"}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {PLANS.map((p) => (
          <div key={p.id} className={`flex flex-col border bg-white p-5 ${p.highlight ? "border-ink shadow-[6px_6px_0_0_#010101]" : "border-line"} ${p.id === "local" ? "bg-paper-2" : ""}`}>
            <p className="label text-xs uppercase text-ink/60">{p.name}</p>
            <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="display text-[32px] leading-none text-ink">{cur === "INR" ? p.inr : p.usd}</span>
              <span className="text-xs text-ink/60">{p.per ? `/ ${p.per}` : p.id === "local" ? "MIT licence" : "forever"}</span>
            </div>
            <p className="mt-3 flex-1 text-sm leading-[1.5] text-ink/60">{p.blurb}</p>
            <div className="mt-6">
              {p.action.kind === "link" ? (
                <Link href={p.action.href} className="btn w-full border border-line bg-white hover:border-ink">{p.action.label}</Link>
              ) : open === p.id ? (
                <WaitlistForm plan={p.action.plan} currency={cur} source="pricing" />
              ) : (
                <button onClick={() => setOpen(p.id)} className={`btn w-full ${p.highlight ? "btn-ink" : "border border-line hover:border-ink"}`}>Join waitlist</button>
              )}
            </div>
          </div>
        ))}
      </div>

      <p className="mt-10 label text-xs text-ink/60 lg:hidden">Swipe to compare →</p>
      <div className="mt-4 overflow-x-auto pb-3 lg:mt-10">
        <table className="w-full min-w-[880px] table-fixed border-collapse border border-line text-left text-sm">
          <caption className="sr-only">What each plan includes</caption>
          <thead>
            <tr className="bg-paper-2">
              <th scope="col" className="w-[200px] border-b border-line px-4 py-3 label text-xs font-normal text-ink/60">Compare plans</th>
              {PLANS.map((p) => (
                <th key={p.id} scope="col" className={`border-b border-l border-line px-4 py-3 display text-[15px] font-normal ${p.highlight ? "bg-ink text-white" : "text-ink"}`}>{p.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PLAN_ROWS.map((r) => (
              <tr key={r.label} className="border-b border-line last:border-b-0">
                <th scope="row" className="px-4 py-3 align-top font-normal">
                  <span className="display text-[15px] text-ink">{r.label}</span>
                  {r.note && <span className="mt-1 block text-xs leading-[1.4] text-ink/60">{r.note}</span>}
                </th>
                {r.values.map((v, i) => (
                  <td key={PLANS[i].id} className="border-l border-line px-4 py-3 align-top text-ink/80"><Cell v={v} /></td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
