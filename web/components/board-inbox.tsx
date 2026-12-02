"use client";
import { useEffect, useRef, useState } from "react";

type Req = { id: number; agent: string; team: string; ask: string; meta: string; tone: "money" | "message" | "publish" | "sign" };

const REQUESTS: Omit<Req, "id">[] = [
  { agent: "Sourcing Manager", team: "Sourcing", ask: "Send RFQ to 4 contract manufacturers for the whey isolate SKU", meta: "No money committed · replies tracked in 72 h", tone: "message" },
  { agent: "Performance Marketer", team: "Growth", ask: "Raise Meta budget ₹6,000 → ₹9,000/day on the 3 ads above 2.4× ROAS", meta: "CM2 after ads stays at 18%", tone: "money" },
  { agent: "Compliance Officer", team: "Regulatory", ask: "Release label v3 to the printer — 0 blockers, 2 minor fixes applied", meta: "Cited: FSSAI L&D 2020 · LMPC 2011", tone: "sign" },
  { agent: "Retention Marketer", team: "Growth", ask: "Publish WhatsApp replenishment flow (day 24 reminder, 30-serving tub)", meta: "Est. +6 pts 90-day repeat", tone: "publish" },
  { agent: "Logistics Coordinator", team: "Fulfilment", ask: "Switch 37 pincodes with >30% RTO to partial-prepaid ₹99", meta: "RTO −4.1 pts · conversion −2%", tone: "money" },
  { agent: "Inventory Planner", team: "Sourcing", ask: "Place PO #0042: 6,000 units, 30% advance ₹2.16L", meta: "Stock cover falls to 19 days on 14 Jan", tone: "money" },
  { agent: "Legal Counsel", team: "Regulatory", ask: "File trademark in Class 5 + 32 for 'Vitalo'", meta: "₹9,000 govt fee · knockout search clear", tone: "sign" },
];

const LOG = [
  "support-agent answered 14 WISMO tickets",
  "accountant reconciled Razorpay payouts · ₹0 mismatch",
  "logistics-coordinator saved 9 NDR orders · ₹3,780",
  "data-analyst published the morning brief",
  "qa-specialist matched COA batch VB2412 to spec ✓",
  "content-producer shipped 5 new ad variants for testing",
  "marketplace-manager fixed 3 suppressed listings",
  "inventory-planner flagged 2 SKUs under 21 days cover",
];

const TONE: Record<Req["tone"], string> = { money: "₹ spend", message: "message", publish: "publish", sign: "sign / file" };

export function BoardInbox() {
  const nextId = useRef(4);
  const [cards, setCards] = useState<Req[]>(() => REQUESTS.slice(0, 3).map((r, i) => ({ ...r, id: i + 1 })));
  const [stamped, setStamped] = useState<{ id: number; kind: "approved" | "declined" } | null>(null);
  const [approvedCount, setApprovedCount] = useState(128);
  const [logIdx, setLogIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const decide = (kind: "approved" | "declined") => {
    if (stamped) return;
    const top = cards[0];
    if (!top) return;
    setStamped({ id: top.id, kind });
    setTimeout(() => {
      setCards((c) => {
        const n = nextId.current++;
        const next = REQUESTS[(n - 1) % REQUESTS.length];
        return [...c.slice(1), { ...next, id: n }];
      });
      if (kind === "approved") setApprovedCount((x) => x + 1);
      setStamped(null);
    }, 900);
  };

  const decideRef = useRef(decide);
  decideRef.current = decide;
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => decideRef.current("approved"), 3600);
    return () => clearInterval(t);
  }, [paused]);
  useEffect(() => {
    const t = setInterval(() => setLogIdx((i) => (i + 1) % LOG.length), 2200);
    return () => clearInterval(t);
  }, []);

  return (
    <div
      className="relative w-full rounded-[1.4rem] border border-line-dark bg-ink-2/90 shadow-[0_40px_120px_-40px_rgba(255,91,20,0.45)] overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-line-dark">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-saffron animate-pulse" />
          <span className="eyebrow text-paper">Board inbox</span>
        </div>
        <span className="font-mono text-[0.7rem] text-muted-dark">{approvedCount} approved this month</span>
      </div>

      <div className="relative p-4 sm:p-5 space-y-3 min-h-[19.5rem]">
        {cards.map((c, i) => (
          <article
            key={c.id}
            className={`relative rounded-2xl border p-4 transition-all duration-500 ${i === 0 ? "bg-paper text-ink border-transparent" : "bg-ink-3/60 text-paper border-line-dark"} ${stamped?.id === c.id ? "opacity-60 -translate-x-2" : ""} animate-rise`}
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <div className="flex items-center justify-between gap-3 mb-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className={`grid place-items-center h-7 w-7 shrink-0 rounded-full font-mono text-[0.65rem] font-bold ${i === 0 ? "bg-ink text-saffron" : "bg-ink text-paper"}`}>
                  {c.agent.split(" ").map((w) => w[0]).join("").slice(0, 2)}
                </span>
                <span className="text-sm font-semibold truncate">{c.agent}</span>
                <span className={`chip !text-[0.6rem] ${i === 0 ? "" : "border-line-dark text-muted-dark"}`}>{c.team}</span>
              </div>
              <span className={`font-mono text-[0.62rem] uppercase tracking-wider ${i === 0 ? "text-saffron" : "text-muted-dark"}`}>{TONE[c.tone]}</span>
            </div>
            <p className={`text-[0.95rem] leading-snug ${i === 0 ? "" : "text-paper/80 line-clamp-1"}`}>{c.ask}</p>
            {i === 0 && (
              <>
                <p className="mt-1.5 font-mono text-[0.7rem] text-muted">{c.meta}</p>
                <div className="mt-3.5 flex gap-2">
                  <button onClick={() => decide("approved")} className="btn btn-ink !py-2 !px-3.5 text-xs">Approve</button>
                  <button onClick={() => decide("declined")} className="btn btn-ghost !py-2 !px-3.5 text-xs">Decline</button>
                  <button className="btn !py-2 !px-2 text-xs text-muted hover:text-ink" tabIndex={-1}>Ask why →</button>
                </div>
              </>
            )}
            {stamped?.id === c.id && (
              <span className={`stamp animate-stamp absolute right-4 top-1/2 -translate-y-1/2 text-lg ${stamped.kind === "approved" ? "text-mint" : "text-rose"}`}>
                {stamped.kind}
              </span>
            )}
          </article>
        ))}
      </div>

      <div className="border-t border-line-dark px-5 py-3 font-mono text-[0.72rem] text-muted-dark flex items-center gap-2 overflow-hidden">
        <span className="text-mint shrink-0">●</span>
        <span key={logIdx} className="animate-rise truncate">{LOG[logIdx]}</span>
        <span className="ml-auto shrink-0 text-paper/40">autopilot</span>
      </div>
    </div>
  );
}
