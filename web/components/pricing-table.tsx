"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PLANS } from "@/lib/plans";
import { track } from "./analytics";
import { WaitlistForm } from "./waitlist";

const Check = ({ on = true }: { on?: boolean }) =>
  on ? (
    <svg viewBox="0 0 16 16" className="mt-[3px] h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M3 8.5l3 3 7-7" /></svg>
  ) : (
    <svg viewBox="0 0 16 16" className="mt-[3px] h-4 w-4 shrink-0 opacity-50" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden><path d="M4 4l8 8M12 4l-8 8" /></svg>
  );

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
      <div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {PLANS.map((p) => {
          const price = cur === "INR" ? p.inr : p.usd;
          const [amt, per] = price.includes("/") ? price.split("/") : [price, ""];
          return (
            <div key={p.id} className={`flex flex-col border bg-white p-5 ${p.highlight ? "border-ink shadow-[6px_6px_0_0_#010101]" : "border-line"}`}>
              <div className="flex items-baseline gap-2">
                <span className="display text-[32px] leading-none text-ink">{amt}</span>
                <span className="text-xs text-ink/60">{per ? `/ ${per}` : p.id === "oss" ? "forever" : ""}</span>
              </div>
              <p className="mt-3 text-sm text-ink/60 min-h-[40px]">{p.blurb}</p>
              <div className="my-5 h-px bg-line" />
              <p className="label text-xs text-ink/50 uppercase">{p.name}</p>
              <ul className="mt-3 flex-1 space-y-2.5 text-sm text-ink">
                {p.features.map((f) => <li key={f} className="flex gap-2"><Check />{f}</li>)}
              </ul>
              <div className="mt-6">
                {p.id === "oss" ? (
                  <Link href="/oss" className="btn w-full border border-line hover:border-ink">Self-host</Link>
                ) : open === p.id ? (
                  <WaitlistForm plan={p.id} currency={cur} />
                ) : (
                  <button onClick={() => setOpen(p.id)} className={`btn w-full ${p.highlight ? "btn-ink" : "border border-line hover:border-ink"}`}>{p.cta}</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
