"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PLAN_ROWS, PLANS } from "@/lib/plans";
import { track } from "./analytics";
import { WaitlistForm } from "./waitlist";

const Tick = () => (
  <svg viewBox="0 0 16 16" className="h-4 w-4 text-brand" fill="none" stroke="currentColor" strokeWidth="1.8" aria-label="Included"><path d="M3 8.5l3 3 7-7" /></svg>
);

function Cell({ v }: { v: string }) {
  if (v === "✓") return <Tick />;
  if (v === "—") return <span className="text-fg-2/50" aria-label="Not included">—</span>;
  return <>{v}</>;
}

export function PricingTable() {
  const [cur, setCur] = useState<"INR" | "USD">("INR");
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => track("pricing_view"), []);
  return (
    <div>
      <div className="inline-flex gap-1 rounded-[12px] border border-hair bg-white p-1" role="tablist" aria-label="Currency">
        {(["INR", "USD"] as const).map((c) => (
          <button key={c} role="tab" aria-selected={cur === c} onClick={() => setCur(c)} className={`h-9 rounded-[9px] px-4 text-sm font-medium transition-colors ${cur === c ? "bg-fg text-white" : "text-fg-2 hover:text-fg"}`}>
            {c === "INR" ? "₹ India" : "$ Global"}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {PLANS.map((p) => (
          <div key={p.id} className={`ui-card flex flex-col p-5 ${p.highlight ? "ring-2 ring-brand" : ""}`}>
            <p className="text-[15px] font-semibold text-fg">{p.name}</p>
            <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="display text-[34px] leading-none text-fg">{cur === "INR" ? p.inr : p.usd}</span>
              <span className="text-xs text-fg-2">{p.per ? `/ ${p.per}` : p.id === "local" ? "MIT licence" : "forever"}</span>
            </div>
            <p className="mt-3 flex-1 text-sm leading-relaxed text-fg-2">{p.blurb}</p>
            <div className="mt-6">
              {p.action.kind === "link" ? (
                <Link href={p.action.href} className="btn btn-secondary w-full">{p.action.label}</Link>
              ) : open === p.id ? (
                <WaitlistForm plan={p.action.plan} currency={cur} source="pricing" />
              ) : (
                <button onClick={() => setOpen(p.id)} className={`btn w-full ${p.highlight ? "btn-primary" : "btn-secondary"}`}>Join waitlist</button>
              )}
            </div>
          </div>
        ))}
      </div>

      <p className="mt-12 text-xs text-fg-2 lg:hidden">Swipe the table to compare →</p>
      <div className="ui-card mt-4 overflow-x-auto lg:mt-12">
        <table className="w-full min-w-[880px] table-fixed border-collapse text-left text-sm">
          <caption className="sr-only">What each plan includes</caption>
          <thead>
            <tr className="bg-canvas">
              <th scope="col" className="w-[200px] border-b border-hair px-4 py-3 text-[13px] font-medium text-fg-2">Compare plans</th>
              {PLANS.map((p) => (
                <th key={p.id} scope="col" className={`border-b border-l border-hair px-4 py-3 text-[14px] font-semibold ${p.highlight ? "bg-brand-soft text-brand" : "text-fg"}`}>{p.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PLAN_ROWS.map((r) => (
              <tr key={r.label} className="border-b border-hair last:border-b-0">
                <th scope="row" className="px-4 py-3 align-top font-normal">
                  <span className="text-[14px] font-semibold text-fg">{r.label}</span>
                  {r.note && <span className="mt-1 block text-xs font-normal leading-[1.4] text-fg-2">{r.note}</span>}
                </th>
                {r.values.map((v, i) => (
                  <td key={PLANS[i].id} className="border-l border-hair px-4 py-3 align-top text-fg"><Cell v={v} /></td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
