"use client";
import { useState } from "react";
import { track } from "../analytics";

/**
 * The one interaction on the home page: approve a decision and watch it walk through to the provider's
 * confirmation. The reorder honestly stops at "waiting": a PO is done only when the supplier confirms.
 * Demo brand, sample numbers; nothing is sent anywhere.
 */
type Item = { id: string; title: string; why: string; steps: string[]; end: "verified" | "waiting" };

const ITEMS: Item[] = [
  { id: "ndr", title: "Re-attempt 7 failed deliveries", why: "The courier marked them “customer unavailable”. Re-attempt before they come back to you.", steps: ["Approved", "Sent to Shiprocket", "Verified in Shiprocket"], end: "verified" },
  { id: "weight", title: "Dispute ₹2,140 in courier overcharges", why: "11 parcels billed above their packed weight. Proof attached.", steps: ["Approved", "Filed with Shiprocket", "Verified: dispute open"], end: "verified" },
  { id: "po", title: "Reorder 2,000 × Cold Brew 200 g", why: "Runs out in 9 days. Your supplier needs 12. ₹3.1 lakh.", steps: ["Approved", "PO sent to your supplier", "Waiting for supplier to confirm"], end: "waiting" },
];

type State = Record<string, "approved" | "skipped" | undefined>;

export function Approvals() {
  const [state, setState] = useState<State>({});
  const decide = (id: string, d: "approved" | "skipped") => {
    setState((s) => ({ ...s, [id]: d }));
    track("approval_decided", { demo: true, item: id, decision: d });
  };
  return (
    <div className="border border-ink bg-white">
      <ul>
        {ITEMS.map((it) => {
          const d = state[it.id];
          return (
            <li key={it.id} className={`grid gap-4 border-b border-line px-5 py-6 transition-opacity sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-6 sm:px-8 sm:py-7 ${d === "skipped" ? "opacity-50" : ""}`}>
              <div>
                <h3 className="text-[19px] font-bold leading-snug tracking-[-0.01em] sm:text-xl">{it.title}</h3>
                <p className="mt-1.5 text-base text-ink/70">{it.why}</p>
              </div>
              <div aria-live="polite" className="sm:min-w-[230px] sm:text-right">
                {!d && (
                  <div className="flex items-center gap-5 sm:justify-end">
                    <button type="button" onClick={() => decide(it.id, "skipped")} className="text-[15px] font-medium text-ink/70 underline underline-offset-4 hover:text-ink">Not now</button>
                    <button type="button" onClick={() => decide(it.id, "approved")} className="btn h-11 bg-blue px-5 text-white hover:bg-blue-deep">Approve</button>
                  </div>
                )}
                {d === "skipped" && <p className="label text-sm text-ink/70">Skipped. Nothing was changed.</p>}
                {d === "approved" && (
                  <ol className="label text-sm leading-[1.75]">
                    {it.steps.map((s, i) => {
                      const last = i === it.steps.length - 1;
                      const tone = !last ? "text-ink/60" : it.end === "verified" ? "font-semibold text-blue" : "font-semibold text-amber";
                      return (
                        <li key={s} className={`animate-stamp ${tone}`} style={{ animationDelay: `${120 + i * 380}ms` }}>
                          {s}{last && it.end === "verified" && " ✓"}
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="flex items-center justify-between px-5 py-4 label text-[13px] text-ink/70 sm:px-8">
        <span>Demo brand. Sample numbers.</span>
        <button type="button" onClick={() => setState({})} className="text-ink underline underline-offset-4">Reset</button>
      </div>
    </div>
  );
}
