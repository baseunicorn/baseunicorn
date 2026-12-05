"use client";
import { Check, Eye, Lock } from "lucide-react";
import { useState } from "react";

/**
 * FIG 05: what the teams may do. Routine rows can be switched between "does it" and "asks first".
 * Consequential rows are locked to "needs your yes": that's enforced by tool risk in code
 * (CLAUDE.md rule 10), not a setting, so the page shows a lock rather than a switch.
 */
type Row = { what: string; tool: string; locked?: boolean; auto?: boolean };
const ROWS: Row[] = [
  { what: "Read orders, stock, shipments and payouts", tool: "All connected tools", auto: true },
  { what: "Write your morning brief", tool: "BaseUnicorn", auto: true },
  { what: "Match payouts to orders", tool: "Razorpay, courier", auto: true },
  { what: "Chase a stuck parcel with the courier", tool: "Shiprocket", auto: false },
  { what: "Send a message to a customer", tool: "WhatsApp", locked: true },
  { what: "Order stock from a supplier", tool: "Purchase order", locked: true },
  { what: "Change a price or create a discount", tool: "Shopify", locked: true },
  { what: "Change ad spend", tool: "Meta Ads", locked: true },
];

export function Control() {
  const [auto, setAuto] = useState<boolean[]>(ROWS.map((r) => !!r.auto));
  return (
    <div>
      <p className="fig mb-3 flex justify-between text-fg-2"><span>FIG 05 · Permissions</span><span>Demo brand</span></p>
      <div className="ui-card spot overflow-hidden">
        <div className="hidden grid-cols-[minmax(0,1fr)_120px_200px] gap-4 border-b border-hair bg-mist/70 px-5 py-2.5 text-[12px] font-medium text-fg-2 sm:grid">
          <span>What the teams can do</span><span>Can see</span><span>How it happens</span>
        </div>
        <ul className="divide-y divide-hair">
          {ROWS.map((r, i) => (
            <li key={r.what} className="grid items-center gap-2 px-5 py-3.5 sm:grid-cols-[minmax(0,1fr)_120px_200px] sm:gap-4">
              <div>
                <p className="text-[14.5px] font-medium text-fg">{r.what}</p>
                <p className="text-[12.5px] text-fg-2">{r.tool}</p>
              </div>
              <span className="hidden items-center gap-1.5 text-[13px] text-fg-2 sm:flex"><Eye aria-hidden className="size-3.5" /> Yes</span>
              {r.locked ? (
                <span className="flex h-8 w-fit items-center gap-1.5 rounded-full bg-amber-soft px-3 text-[12.5px] font-medium text-[#7a4e00]" title="Enforced in code, not a setting"><Lock aria-hidden className="size-3.5" /> Always needs your yes</span>
              ) : (
                <div className="inline-flex w-fit rounded-full border border-hair bg-mist p-0.5" role="radiogroup" aria-label={r.what}>
                  {[true, false].map((v) => (
                    <button key={String(v)} role="radio" aria-checked={auto[i] === v} onClick={() => setAuto((a) => a.map((x, j) => (j === i ? v : x)))} className={`h-7 rounded-full px-3 text-[12.5px] font-medium transition-colors ${auto[i] === v ? "bg-white text-fg shadow-[0_1px_2px_rgb(0_22_62/.12)]" : "text-fg-2 hover:text-fg"}`}>
                      {v ? "Does it" : "Asks first"}
                    </button>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
        <div className="border-t border-hair bg-mist/70 px-5 py-4 text-[13px] text-fg-2">
          <p className="flex items-start gap-2"><Check aria-hidden className="mt-0.5 size-3.5 shrink-0 text-brand" strokeWidth={3} /> Every action is written to a log: who asked, what you approved, and what the tool confirmed afterwards.</p>
          <p className="mt-2 flex items-start gap-2"><Lock aria-hidden className="mt-0.5 size-3.5 shrink-0 text-[#A86B00]" /> There is no auto-spend limit. Money, prices, orders and customer messages wait for you every time.</p>
        </div>
      </div>
    </div>
  );
}
