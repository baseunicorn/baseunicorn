"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, CircleAlert } from "lucide-react";
import { useState } from "react";
import { track } from "../analytics";
import { BrandIcon } from "../brand-logo";
import { LogoMark } from "../logo";

/** Small pieces of the product for the feature rows. Every button works; demo brand, sample numbers. */
const ease = [0.2, 0.7, 0.2, 1] as const;

function Shell({ title, meta, icon, children }: { title: string; meta?: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="ui-card p-5 text-fg sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-[14px] font-semibold">{icon}{title}</p>
        {meta && <p className="text-[12px] text-fg-2">{meta}</p>}
      </div>
      <div className="mt-4">{children}</div>
    </div>
  );
}

function Swap({ k, children }: { k: string; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={k} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25, ease }}>
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

/** Returns: a risky cash-on-delivery order, confirmed before it ships. */
export function ReturnsCard() {
  const [s, setS] = useState<"idle" | "asked" | "shipped">("idle");
  const go = (v: "asked" | "shipped") => { setS(v); track("approval_decided", { demo: true, item: "cod-risk", decision: v }); };
  return (
    <Shell title="New cash-on-delivery order" meta="Order #4471 · ₹2,150" icon={<BrandIcon slug="shopify" color className="h-4 w-4" />}>
      <div className="flex items-start gap-3 rounded-xl bg-rose-soft/60 p-3.5">
        <CircleAlert className="mt-0.5 size-4 shrink-0 text-rose" strokeWidth={2} />
        <p className="text-[13.5px] leading-snug"><b className="font-semibold">Likely to come back.</b> <span className="text-fg-2">First order, and 4 of the last 9 COD parcels to this pincode were returned.</span></p>
      </div>
      <div className="mt-4 min-h-[44px]">
        <Swap k={s}>
          {s === "idle" && (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => go("asked")} className="btn h-10 bg-brand px-4 text-[13px] text-white shadow-[0_1px_2px_rgba(0,0,0,.15),inset_0_1px_0_rgba(255,255,255,.12)] hover:bg-blue-deep hover:shadow-[0_6px_16px_-6px_rgba(0,119,75,.6)]"><BrandIcon slug="whatsapp" className="h-4 w-4" />Ask them to confirm on WhatsApp</button>
              <button type="button" onClick={() => go("shipped")} className="btn h-10 border border-hair bg-white px-4 text-[13px] text-fg hover:border-fg/30 hover:bg-canvas">Ship anyway</button>
            </div>
          )}
          {s === "asked" && <p className="flex items-center gap-2 text-[13.5px]"><span className="grid size-6 place-items-center rounded-full bg-brand-soft text-brand"><Check className="size-3.5" strokeWidth={2.5} /></span>Message sent. <span className="text-fg-2">The order ships once they reply yes.</span></p>}
          {s === "shipped" && <p className="text-[13.5px] text-fg-2">Shipping as normal. We&apos;ll tell you if it comes back.</p>}
        </Swap>
      </div>
      {s !== "idle" && <button type="button" onClick={() => setS("idle")} className="ui-btn-ghost mt-3">Replay</button>}
    </Shell>
  );
}

/** Payouts: every line matched, the odd one out raised. */
const LINES: [string, string, string][] = [
  ["Razorpay · Mon", "₹84,220", "212 orders"],
  ["Razorpay · Tue", "₹61,940", "158 orders"],
  ["COD · Delhivery", "₹42,870", "96 parcels"],
  ["COD · Blue Dart", "₹18,310", "41 parcels"],
];
export function PayoutsCard() {
  const [raised, setRaised] = useState(false);
  return (
    <Shell title="Payouts this week" meta="5 of 6 matched">
      <ul className="divide-y divide-hair rounded-xl border border-hair text-[13px]">
        {LINES.map(([a, b, c]) => (
          <li key={a} className="flex items-center gap-3 px-3.5 py-2.5">
            <span className="grid size-5 place-items-center rounded-full bg-brand-soft text-brand"><Check className="size-3" strokeWidth={3} /></span>
            <span className="flex flex-1 items-center gap-2">{a.startsWith("Razorpay") && <BrandIcon slug="razorpay" color className="h-3.5 w-3.5" />}{a}</span><span className="text-fg-2">{c}</span><span className="w-[72px] text-right font-medium tabular-nums">{b}</span>
          </li>
        ))}
        <li className="flex flex-wrap items-center gap-3 bg-amber-soft/50 px-3.5 py-3">
          <span className="grid size-5 place-items-center rounded-full bg-amber-soft text-amber">!</span>
          <span className="flex-1">COD · Ecom Express <span className="text-fg-2">· ₹1,480 short on 3 parcels</span></span>
          <Swap k={String(raised)}>
            {raised ? (
              <span className="text-[12.5px] font-medium text-brand">Claim raised ✓</span>
            ) : (
              <button type="button" onClick={() => { setRaised(true); track("approval_decided", { demo: true, item: "cod-short", decision: "approved" }); }} className="ui-btn-dark">Raise it</button>
            )}
          </Swap>
        </li>
      </ul>
      {raised && <button type="button" onClick={() => setRaised(false)} className="ui-btn-ghost mt-3">Replay</button>}
    </Shell>
  );
}

/** Stock: a reorder ready before you run out. */
export function StockCard() {
  const [s, setS] = useState<"idle" | "sent">("idle");
  const reduce = useReducedMotion();
  return (
    <Shell title="Cold Brew 200 g" meta="Running low">
      <div className="flex items-baseline justify-between text-[13px]"><span className="text-fg-2">Stock left</span><span className="font-medium">9 days</span></div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-canvas">
        <motion.div className="h-full rounded-full bg-amber" initial={reduce ? false : { width: "100%" }} whileInView={{ width: "28%" }} viewport={{ once: true, amount: 0.8 }} transition={{ duration: 1.2, ease }} />
      </div>
      <div className="mt-1.5 flex justify-between text-[12px] text-fg-2"><span>Today</span><span>Supplier needs 12 days</span></div>
      <div className="mt-4 rounded-xl border border-hair p-3.5 text-[13.5px]">
        <p className="font-medium">Reorder 2,000 packs · ₹3.1 L</p>
        <p className="mt-0.5 text-fg-2">From Shree Foods, your usual supplier. Arrives before you run out.</p>
      </div>
      <div className="mt-4 min-h-[40px]">
        <Swap k={s}>
          {s === "idle" ? (
            <button type="button" onClick={() => { setS("sent"); track("approval_decided", { demo: true, item: "reorder", decision: "approved" }); }} className="btn h-10 bg-brand px-4 text-[13px] text-white shadow-[0_1px_2px_rgba(0,0,0,.15),inset_0_1px_0_rgba(255,255,255,.12)] hover:bg-blue-deep hover:shadow-[0_6px_16px_-6px_rgba(0,119,75,.6)]">Approve reorder</button>
          ) : (
            <div className="flex items-center gap-3">
              <p className="text-[13.5px]"><span className="font-medium text-amber">Sent to the supplier.</span> <span className="text-fg-2">Done when they confirm.</span></p>
              <button type="button" onClick={() => setS("idle")} className="ui-btn-ghost">Replay</button>
            </div>
          )}
        </Swap>
      </div>
    </Shell>
  );
}

/** Plain-style thread: BaseUnicorn drafts, you approve, the tool confirms. Plays once in view. */
const THREAD = [
  { who: "BaseUnicorn", tone: "bot", text: "7 deliveries failed yesterday because customers weren't home. I've drafted a WhatsApp asking each one for a better time." },
  { who: "You", tone: "you", text: "Approved." },
  { who: "Shiprocket", tone: "tool", text: "7 re-attempts scheduled for tomorrow." },
  { who: "BaseUnicorn", tone: "bot", text: "Checked in Shiprocket ✓ 5 delivered so far, 2 out for delivery." },
];
export function Thread() {
  const reduce = useReducedMotion();
  return (
    <div className="ui-card p-5 sm:p-6">
      <ol className="space-y-4">
        {THREAD.map((m, i) => (
          <motion.li key={i} className="flex gap-3" initial={reduce ? false : { opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.6 }} transition={{ duration: 0.4, delay: 0.2 + i * 0.6, ease }}>
            <span className={`grid size-8 shrink-0 place-items-center rounded-full text-[12px] font-semibold ${m.tone === "bot" ? "bg-brand text-white" : m.tone === "you" ? "bg-[#f1d9b8] text-[#6b4a1f]" : "border border-hair bg-white text-fg"}`}>{m.tone === "bot" ? <LogoMark className="h-3.5 w-3.5" /> : m.tone === "you" ? "P" : m.who[0]}</span>
            <div className={`rounded-xl px-3.5 py-2.5 text-[14px] leading-snug ${m.tone === "you" ? "bg-fg text-white" : m.tone === "bot" ? "bg-brand-soft text-fg" : "border border-hair bg-white text-fg"}`}>
              <p className={`text-[12px] font-semibold ${m.tone === "you" ? "text-white/80" : "text-fg-2"}`}>{m.who}</p>
              <p className="mt-0.5">{m.text}</p>
            </div>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}
