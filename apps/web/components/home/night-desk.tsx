"use client";
import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "../motion/reveal";

/**
 * 11:47 pm. A browser with six tabs, cycling the way a founder does at night: read a number in one tool,
 * carry it to the spreadsheet, watch it break. Tabs are real buttons; clicking one stops the autoplay.
 */
type Tab = { id: string; label: string; head: string[]; rows: string[][]; hot?: [number, number] };
const TABS: Tab[] = [
  { id: "shopify", label: "Shopify · Orders", head: ["Order", "Payment", "Total"], rows: [["#4471", "COD", "₹1,299"], ["#4472", "Prepaid", "₹899"], ["#4473", "COD", "₹2,150"]], hot: [2, 2] },
  { id: "shiprocket", label: "Shiprocket · NDR", head: ["AWB", "Reason", "Attempts"], rows: [["1490 2231 81", "Customer unavailable", "1"], ["1490 2232 04", "Address incomplete", "2"], ["1490 2232 19", "Refused COD", "1"]], hot: [0, 1] },
  { id: "razorpay", label: "Razorpay · Settlements", head: ["Settlement", "Amount", "Fees"], rows: [["setl_N8f2", "₹1,84,220", "₹4,312"], ["setl_N8f3", "₹62,940", "₹1,488"], ["setl_N8f4", "₹9,870", "₹233"]], hot: [0, 1] },
  { id: "zoho", label: "Zoho Books", head: ["Entry", "Account", "Amount"], rows: [["JV-0812", "Sales", "—"], ["JV-0813", "Courier", "—"], ["JV-0814", "Gateway fees", "—"]] },
  { id: "meta", label: "Meta Ads Manager", head: ["Ad set", "Spend", "ROAS"], rows: [["Cold Brew · broad", "₹3,200", "2.9×"], ["Gift box · retarget", "₹1,150", "4.1×"], ["Combo · lookalike", "₹2,480", "1.2×"]], hot: [0, 1] },
  { id: "sheet", label: "COD_remittance_final_v3.xlsx", head: ["AWB", "COD due", "Remitted", "Gap"], rows: [["1490 2231 77", "₹1,299", "₹1,299", "₹0"], ["1490 2231 81", "₹899", "—", "#REF!"], ["1490 2232 04", "₹2,150", "₹1,980", "₹170 ??"]], hot: [1, 3] },
];

export function NightDesk() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, 0.35);
  const reduce = useReducedMotion();
  const [on, setOn] = useState(5);
  const [auto, setAuto] = useState(true);

  useEffect(() => {
    if (!seen || !auto || reduce) return;
    setOn(0);
    const t = setInterval(() => setOn((x) => (x + 1) % TABS.length), 1400);
    return () => clearInterval(t);
  }, [seen, auto, reduce]);

  const tab = TABS[on];
  return (
    <div ref={ref} className="overflow-hidden rounded-2xl border border-white/15 bg-[#0a1410] shadow-[0_40px_120px_-30px_rgba(61,220,151,.25)]">
      <div role="tablist" aria-label="A founder's tabs at night" className="flex overflow-x-auto no-scrollbar border-b border-white/15 bg-[#050b08] px-2 pt-2">
        {TABS.map((t, i) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={on === i}
            onClick={() => { setAuto(false); setOn(i); }}
            className={`relative -mr-px shrink-0 rounded-t-lg border border-b-0 px-4 py-2.5 text-[13px] transition-colors ${on === i ? "z-10 -mb-px border-white/25 bg-[#0a1410] text-white" : "border-transparent text-white/70 hover:text-white"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="p-4 sm:p-6">
        <div className="grid label text-[13px]" style={{ gridTemplateColumns: `repeat(${tab.head.length}, minmax(0,1fr))` }}>
          {tab.head.map((h) => <div key={h} className="border-b border-white/15 px-2 py-2 text-white/70">{h}</div>)}
          {tab.rows.map((r, ri) =>
            r.map((c, ci) => {
              const hot = tab.hot && tab.hot[0] === ri && tab.hot[1] === ci;
              const broken = c === "#REF!" || c.includes("??");
              return (
                <div key={`${ri}-${ci}`} className={`truncate border-b border-white/10 px-2 py-2.5 ${broken ? "bg-leak/15 text-leak" : hot ? "bg-signal/15 text-signal outline outline-1 outline-dashed outline-signal/60" : "text-white/85"}`}>
                  {c}
                </div>
              );
            }),
          )}
        </div>
        <p className="mt-4 label text-[12px] text-white/70">
          {tab.id === "sheet" ? <>Copied by hand from five tabs<span className="caret">_</span></> : <>Copy <span className="text-signal">{tab.hot ? tab.rows[tab.hot[0]][tab.hot[1]] : "…"}</span> → paste into the spreadsheet<span className="caret">_</span></>}
        </p>
      </div>
    </div>
  );
}
