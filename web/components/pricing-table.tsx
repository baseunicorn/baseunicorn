"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PLANS } from "@/lib/plans";
import { track } from "./analytics";
import { WaitlistForm } from "./waitlist";

export function PricingTable() {
  const [cur, setCur] = useState<"INR" | "USD">("INR");
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => track("pricing_view"), []);
  return (
    <div>
      <div className="inline-flex rounded-full border border-line p-1 bg-[#fbf8f1]" role="tablist" aria-label="Currency">
        {(["INR", "USD"] as const).map((c) => (
          <button key={c} role="tab" aria-selected={cur === c} onClick={() => setCur(c)} className={`px-4 py-1.5 rounded-full font-mono text-xs transition-colors ${cur === c ? "bg-ink text-paper" : "text-muted"}`}>
            {c === "INR" ? "₹ India" : "$ Global"}
          </button>
        ))}
      </div>
      <div className="mt-8 grid md:grid-cols-2 xl:grid-cols-4 gap-3">
        {PLANS.map((p) => (
          <div key={p.id} className={`rounded-2xl p-6 border flex flex-col ${p.highlight ? "bg-ink text-paper border-ink" : "ledger"}`}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-wider opacity-70">{p.name}</span>
              {p.highlight && <span className="chip !border-saffron text-saffron">most brands</span>}
            </div>
            <div className="display text-6xl mt-4">{cur === "INR" ? p.inr : p.usd}</div>
            <p className={`mt-3 text-sm ${p.highlight ? "text-paper/75" : "text-muted"}`}>{p.blurb}</p>
            <ul className="mt-5 space-y-2 text-sm flex-1">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2"><span className="text-saffron">✓</span>{f}</li>
              ))}
            </ul>
            <div className="mt-6">
              {p.id === "oss" ? (
                <Link href="/oss" className={`btn w-full ${p.highlight ? "btn-saffron" : "btn-ink"}`}>{p.cta}</Link>
              ) : open === p.id ? (
                <WaitlistForm plan={p.id} currency={cur} />
              ) : (
                <button onClick={() => setOpen(p.id)} className={`btn w-full ${p.highlight ? "btn-saffron" : "btn-ink"}`}>{p.cta}</button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
