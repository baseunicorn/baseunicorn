"use client";
import { useState } from "react";

/**
 * Home-page demo of a founder's morning: a brief from the departments and the approval inbox.
 * Illustrative numbers for a demo brand (clearly labelled). Every item here is the kind of
 * irreversible step the agents must route to a human: spend, publish, purchase, price, reply.
 */
const BRIEF: [string, string, string][] = [
  ["Revenue yesterday", "₹1.84L", "+12% vs 7-day avg"],
  ["Contribution margin", "34%", "after ads and RTO"],
  ["RTO rate", "17%", "COD orders, last 7 days"],
  ["Stock cover", "11 days", "reorder point: 14"],
];

type Item = { id: string; agent: string; kind: string; title: string; why: string };
const ITEMS: Item[] = [
  { id: "a", agent: "inventory-planner", kind: "Purchase", title: "Reorder 2,000 tubs from your contract manufacturer", why: "Cover falls below 14 days on Friday. Quote ₹1.38L, 12-day lead time." },
  { id: "b", agent: "performance-marketer", kind: "Spend", title: "Raise Meta budget ₹6k → ₹9k/day on 3 ads above 2.4× ROAS", why: "Capped at ₹63k for the week. Auto-pauses if ROAS drops under 1.8×." },
  { id: "c", agent: "pricing-analyst", kind: "Price", title: "Move Blinkit price ₹999 → ₹949 for the Diwali window", why: "Keeps quick-commerce CM2 at 29%. Reverts on 5 Nov." },
  { id: "d", agent: "social-and-creator-manager", kind: "Publish", title: "Post the 'gym bag essentials' reel with 2 creator collabs", why: "Claims checked by compliance-officer: no medical claims, #ad tags added." },
];

export function MorningBoard() {
  const [done, setDone] = useState<Record<string, "approved" | "declined">>({});
  const waiting = ITEMS.filter((i) => !done[i.id]).length;
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="flex flex-col border border-line bg-white">
        <div className="flex items-center justify-between border-b border-line bg-paper-2 px-5 py-3">
          <span className="label text-sm text-ink">Morning brief</span>
          <span className="label text-xs text-ink/50">demo brand · 9:00 am</span>
        </div>
        <dl className="grid grid-cols-2">
          {BRIEF.map(([k, v, note], i) => (
            <div key={k} className={`flex flex-col gap-5 p-5 ${i % 2 === 0 ? "border-r border-line" : ""} ${i < 2 ? "border-b border-line" : ""}`}>
              <dt className="label text-xs text-ink/50">{k}</dt>
              <dd>
                <span className="display text-[34px] leading-none text-ink">{v}</span>
                <span className="mt-2 block text-xs text-ink/55">{note}</span>
              </dd>
            </div>
          ))}
        </dl>
        <p className="border-t border-line px-5 py-4 text-[13px] leading-[1.55] text-ink/70">
          <span className="font-semibold text-ink">brand-ceo:</span> Diwali traffic starts Thursday. Three decisions keep us in stock and on budget; one post is ready to go.
        </p>
      </div>

      <div className="border border-line bg-white">
        <div className="flex items-center justify-between border-b border-line bg-paper-2 px-5 py-3">
          <span className="label text-sm text-ink">Approval inbox</span>
          <span className="label text-xs text-ink/50">{waiting ? `${waiting} waiting for you` : "inbox zero"}</span>
        </div>
        <ul>
          {ITEMS.map((i) => {
            const d = done[i.id];
            return (
              <li key={i.id} className="flex flex-col gap-3 border-b border-line px-5 py-4 last:border-b-0 sm:flex-row sm:items-center sm:gap-5">
                <div className="min-w-0 flex-1">
                  <p className="label text-xs text-ink/50">{i.agent} · {i.kind.toLowerCase()}</p>
                  <p className={`mt-1 text-[15px] leading-snug text-ink transition-opacity ${d ? "opacity-50" : ""}`}>{i.title}</p>
                  <p className="mt-1 text-xs text-ink/55">{i.why}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  {d ? (
                    <span className={`label animate-stamp text-sm ${d === "approved" ? "text-blue" : "text-rose"}`}>{d === "approved" ? "✓ Approved" : "✕ Declined"}</span>
                  ) : (
                    <>
                      <button type="button" onClick={() => setDone((x) => ({ ...x, [i.id]: "approved" }))} className="btn btn-ink btn-sm !h-9">Approve</button>
                      <button type="button" onClick={() => setDone((x) => ({ ...x, [i.id]: "declined" }))} className="btn btn-sm !h-9 border border-line hover:border-ink">Decline</button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        {Object.keys(done).length > 0 && (
          <div className="flex items-center justify-between border-t border-line bg-paper-2 px-5 py-3">
            <span className="label text-xs text-ink/60">Every decision is logged with who, when and why.</span>
            <button type="button" onClick={() => setDone({})} className="label text-xs text-ink underline">reset demo</button>
          </div>
        )}
      </div>
    </div>
  );
}
