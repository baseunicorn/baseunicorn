"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check, Loader2, Minus, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { track } from "../analytics";
import { TeamDot } from "./teams";

/**
 * FIG 02: one real operating story, step by step (design/landing-page-architecture.md §2).
 * The panel on the right changes with the step. Quantity is editable and the total is plain
 * arithmetic in paise, never a model. Sample data.
 */
const STEPS = [
  { t: "Notices the problem", d: "Stock is read from Shopify every hour. Cold Brew 200 g is dropping faster than usual." },
  { t: "Works out why", d: "The inventory team looks at the last 30 days of sales and how long your supplier takes." },
  { t: "Does the maths", d: "At this pace you run out in 9 days. The supplier needs 12. Ordering today avoids a gap." },
  { t: "Prepares the order", d: "A purchase order is drafted with your usual supplier, quantity and price." },
  { t: "You check it", d: "Supplier, quantity and cost in one card. Change the quantity if you like." },
  { t: "You approve", d: "One tap. Nothing is ordered until you say yes." },
  { t: "Done, and logged", d: "The order goes out, the result is checked, and every step is written down." },
] as const;

const UNIT_PAISE = 25_800; // ₹258 per unit, demo price
const inr = (paise: number) => "₹" + Math.round(paise / 100).toLocaleString("en-IN");
const SALES = [31, 34, 33, 36, 35, 38, 40, 39, 41, 43, 42, 44, 46, 45, 47, 46];

export function Scenario() {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(true);
  const [qty, setQty] = useState(1200);
  const [approving, setApproving] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!auto || reduce || !seen || step >= 5) return;
    const t = setTimeout(() => setStep((s) => s + 1), 3200);
    return () => clearTimeout(t);
  }, [auto, reduce, seen, step]);

  const go = (i: number) => { setAuto(false); setStep(i); };
  const approve = () => {
    setApproving(true);
    track("approval_decided", { demo: true, where: "scenario", decision: "approved" });
    setTimeout(() => { setApproving(false); setStep(6); }, 1000);
  };

  return (
    <div ref={ref} className="grid gap-8 lg:grid-cols-12 lg:gap-12">
      <ol className="hidden lg:col-span-5 lg:block">
        {STEPS.map((s, i) => {
          const on = i === step;
          const past = i < step;
          return (
            <li key={s.t} className="relative">
              {i < STEPS.length - 1 && <span aria-hidden className={`absolute left-[15px] top-9 h-[calc(100%-20px)] w-px ${past ? "bg-brand" : "bg-hair"}`} />}
              <button onClick={() => go(i)} aria-current={on ? "step" : undefined} className={`group flex w-full gap-4 rounded-[12px] p-2 text-left transition-colors ${on ? "bg-mist" : "hover:bg-mist/60"}`}>
                <span className={`relative z-10 flex size-[30px] shrink-0 items-center justify-center rounded-full border font-mono text-[12px] transition-colors ${on ? "border-fg bg-fg text-white" : past ? "border-brand bg-brand text-white" : "border-hair bg-white text-fg-2"}`}>
                  {past ? <Check aria-hidden className="size-3.5" strokeWidth={3} /> : i + 1}
                </span>
                <span className="pt-1">
                  <span className={`block text-[16px] font-semibold ${on ? "text-fg" : "text-fg/80"}`}>{s.t}{i >= 4 && <span className="ml-2 rounded-full bg-amber-soft px-2 py-0.5 align-middle text-[11px] font-medium text-[#7a4e00]">{i === 6 ? "after your yes" : "you"}</span>}</span>
                  <AnimatePresence initial={false}>
                    {on && (
                      <motion.span initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: reduce ? 0 : 0.25 }} className="block overflow-hidden">
                        <span className="block pt-1.5 text-[15px] leading-relaxed text-fg-2">{s.d}</span>
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="lg:col-span-7">
        <div className="lg:sticky lg:top-28">
          <div className="mb-5 lg:hidden">
            <div className="flex gap-1.5" aria-hidden>{STEPS.map((_, i) => <span key={i} className={`h-1 flex-1 rounded-full ${i <= step ? "bg-brand" : "bg-hair"}`} />)}</div>
            <p className="mt-4 text-[17px] font-semibold text-fg">{step + 1}. {STEPS[step].t}</p>
            <p className="mt-1 text-[15px] leading-relaxed text-fg-2">{STEPS[step].d}</p>
          </div>
          <p className="fig mb-3 flex items-center justify-between text-fg-2"><span>FIG 02 · Low stock, start to finish</span><span>Demo brand</span></p>
          <div className="ui-card spot overflow-hidden">
            <div className="flex items-center justify-between border-b border-hair px-5 py-3">
              <p className="flex items-center gap-2 text-[13px] font-semibold text-fg"><TeamDot team="inventory" /> Inventory team</p>
              <p className="fig text-fg-2">Step {step + 1} of 7</p>
            </div>
            <div className="min-h-[340px] p-5 sm:p-7">
              <AnimatePresence mode="wait">
                <motion.div key={step} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: reduce ? 0 : 0.25 }}>
                  {step === 0 && <Panel0 />}
                  {step === 1 && <Panel1 />}
                  {step === 2 && <Panel2 />}
                  {(step === 3 || step === 4 || step === 5) && <Order qty={qty} setQty={step >= 4 ? setQty : undefined} />}
                  {step === 6 && <Logged qty={qty} />}
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-hair bg-mist/60 px-5 py-3">
              <button onClick={() => go(Math.max(0, step - 1))} disabled={step === 0} className="ui-btn-ghost bg-white disabled:opacity-40">Back</button>
              {step === 5 ? (
                <button onClick={approve} disabled={approving} className="btn btn-primary h-10 px-4 text-[14px]">{approving ? <><Loader2 aria-hidden className="size-4 animate-spin" /> Sending order…</> : <>Approve {inr(qty * UNIT_PAISE)} order</>}</button>
              ) : step === 6 ? (
                <button onClick={() => { setStep(0); setAuto(true); }} className="ui-btn-dark">Replay</button>
              ) : (
                <button onClick={() => go(step + 1)} className="ui-btn-dark">Next <ArrowRight aria-hidden className="size-3.5" /></button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ k, v, strong }: { k: string; v: React.ReactNode; strong?: boolean }) {
  return <div className="flex items-baseline justify-between gap-4 border-b border-hair py-2.5 text-[14px] last:border-0"><span className="text-fg-2">{k}</span><span className={`text-right ${strong ? "font-semibold text-fg" : "text-fg"}`}>{v}</span></div>;
}

function Panel0() {
  return (
    <div>
      <p className="text-[13px] text-fg-2">Stock alert · read from Shopify 08:02</p>
      <p className="headline mt-2 text-[30px] text-fg">Cold Brew 200 g</p>
      <div className="mt-5 grid grid-cols-3 gap-3">
        {[["In stock", "412"], ["Sold yesterday", "47"], ["Usual a day", "38"]].map(([k, v]) => (
          <div key={k} className="rounded-[10px] bg-mist p-3"><p className="text-[12px] text-fg-2">{k}</p><p className="mt-1 font-mono text-[20px] font-semibold text-fg">{v}</p></div>
        ))}
      </div>
      <p className="mt-5 flex items-center gap-2 rounded-[10px] bg-amber-soft px-3 py-2.5 text-[13.5px] text-[#5c3b00]">Selling 24% faster than its 30-day average.</p>
    </div>
  );
}

function Panel1() {
  const max = Math.max(...SALES);
  return (
    <div>
      <p className="text-[13px] text-fg-2">Units sold a day, last 16 days</p>
      <div className="mt-4 flex h-[140px] items-end gap-1.5" role="img" aria-label="Daily sales rising from 31 to 46 units">
        {SALES.map((v, i) => <span key={i} className="flex-1 rounded-t-[4px] bg-t-inventory/80" style={{ height: `${(v / max) * 100}%` }} />)}
      </div>
      <div className="mt-5">
        <Row k="Average, last 7 days" v="44 a day" />
        <Row k="Supplier lead time" v="12 days · Sahyadri Roasters" />
        <Row k="Usual order size" v="1,200 units" />
      </div>
    </div>
  );
}

function Panel2() {
  return (
    <div>
      <p className="text-[13px] text-fg-2">When do you run out?</p>
      <div className="mt-5 space-y-4">
        {[["Stock lasts", 9, "bg-t-inventory"], ["Supplier needs", 12, "bg-fg/25"]].map(([k, d, c]) => (
          <div key={k as string}>
            <div className="flex justify-between text-[13px]"><span className="text-fg-2">{k}</span><span className="font-mono font-semibold text-fg">{d} days</span></div>
            <div className="mt-1.5 h-3 rounded-full bg-mist"><div className={`h-3 rounded-full ${c}`} style={{ width: `${((d as number) / 14) * 100}%` }} /></div>
          </div>
        ))}
      </div>
      <p className="mt-6 rounded-[10px] bg-rose-soft px-3 py-2.5 text-[13.5px] text-rose">3 days without stock if you wait. Order today.</p>
      <p className="mt-3 text-[12px] text-fg-2">412 units ÷ 44 a day = 9 days. Worked out by code, not guessed.</p>
    </div>
  );
}

function Order({ qty, setQty }: { qty: number; setQty?: (n: number) => void }) {
  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div><p className="text-[13px] text-fg-2">Purchase order · draft</p><p className="headline mt-2 text-[26px] text-fg">PO-0142 · Sahyadri Roasters</p></div>
        <span className="tag bg-amber-soft text-[#7a4e00]">Waiting for you</span>
      </div>
      <div className="mt-5">
        <Row k="Item" v="Cold Brew 200 g" />
        <Row k="Quantity" v={setQty ? (
          <span className="inline-flex items-center gap-2">
            <button aria-label="Less" onClick={() => setQty(Math.max(600, qty - 100))} className="ui-btn-ghost !h-7 !px-1.5"><Minus className="size-3.5" /></button>
            <span className="w-14 text-center font-mono">{qty.toLocaleString("en-IN")}</span>
            <button aria-label="More" onClick={() => setQty(Math.min(2400, qty + 100))} className="ui-btn-ghost !h-7 !px-1.5"><Plus className="size-3.5" /></button>
          </span>
        ) : <span className="font-mono">{qty.toLocaleString("en-IN")}</span>} />
        <Row k="Price a unit" v={<span className="font-mono">{inr(UNIT_PAISE)}</span>} />
        <Row k="Arrives" v="17 Dec, before you run out" />
        <Row k="Total" v={<span className="font-mono">{inr(qty * UNIT_PAISE)}</span>} strong />
      </div>
    </div>
  );
}

function Logged({ qty }: { qty: number }) {
  const log = [
    ["08:02", "Stock read from Shopify: 412 left"],
    ["08:02", "Run-out worked out: 9 days, supplier needs 12"],
    ["08:03", `PO-0142 drafted: ${qty.toLocaleString("en-IN")} units, ${inr(qty * UNIT_PAISE)}`],
    ["09:14", "Approved by you"],
    ["09:14", "Order sent to Sahyadri Roasters"],
    ["09:15", "Supplier confirmed receipt ✓"],
  ];
  return (
    <div>
      <p className="flex items-center gap-2 text-[15px] font-semibold text-brand"><Check aria-hidden className="size-4" strokeWidth={3} /> Order placed and checked</p>
      <ol className="mt-4 divide-y divide-hair rounded-[10px] border border-hair">
        {log.map(([t, x], i) => <li key={i} className="flex gap-4 px-4 py-2.5 text-[13.5px]"><span className="font-mono text-fg-2">{t}</span><span className="text-fg">{x}</span></li>)}
      </ol>
    </div>
  );
}
