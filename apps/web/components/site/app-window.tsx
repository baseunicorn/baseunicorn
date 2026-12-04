"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Banknote, Check, ClipboardCheck, Home, Package, Search, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { track } from "../analytics";
import { LogoMark } from "../logo";

/**
 * The hero product: BaseUnicorn's Today screen for a demo brand (docs/launch/DESIGN.md, "Product UI").
 * Every button works: approving an item walks it to its confirmation and a toast slides in.
 * Demo brand, sample numbers; nothing is sent anywhere.
 */
type Item = { id: string; title: string; detail: string; tool: string; amount?: string; done: string; waiting?: boolean };
const ITEMS: Item[] = [
  { id: "ndr", title: "Try 7 failed deliveries again", detail: "Customers weren't home yesterday", tool: "Shiprocket", done: "Shiprocket confirmed 7 re-attempts" },
  { id: "claim", title: "Claim back a courier overcharge", detail: "11 parcels billed for extra weight", tool: "Shiprocket", amount: "₹2,140", done: "Claim filed with Shiprocket" },
  { id: "po", title: "Reorder Cold Brew 200 g", detail: "Runs out in 9 days · supplier needs 12", tool: "Supplier", amount: "₹3.1 L", done: "Order sent, waiting for the supplier", waiting: true },
];
const KPIS: { label: string; value: string; s: "ok" | "est"; note: string; line: number[] }[] = [
  { label: "Orders yesterday", value: "214", s: "ok", note: "+12% vs last Tue", line: [9, 11, 10, 13, 12, 15, 17] },
  { label: "Profit after ads", value: "₹38,200", s: "est", note: "2 costs missing", line: [12, 10, 13, 12, 14, 13, 16] },
  { label: "Returns", value: "11%", s: "ok", note: "down from 14%", line: [16, 15, 15, 13, 12, 12, 10] },
  { label: "Payouts due", value: "₹1.9 L", s: "ok", note: "Razorpay, Thu", line: [8, 9, 12, 11, 13, 14, 14] },
];

function Spark({ pts, tone }: { pts: number[]; tone: string }) {
  const max = Math.max(...pts), min = Math.min(...pts);
  const d = pts.map((v, i) => `${(i / (pts.length - 1)) * 100},${22 - ((v - min) / (max - min || 1)) * 18}`).join(" ");
  return <svg viewBox="0 0 100 24" preserveAspectRatio="none" className="mt-2 h-6 w-full" aria-hidden><polyline points={d} fill="none" stroke={tone} strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" /></svg>;
}
const NAV = [
  { icon: Home, label: "Today", on: true },
  { icon: ClipboardCheck, label: "Approvals", count: 3 },
  { icon: ShoppingBag, label: "Orders" },
  { icon: Banknote, label: "Money" },
  { icon: Package, label: "Stock" },
];

export function AppWindow() {
  const reduce = useReducedMotion();
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<Item | null>(null);
  const left = ITEMS.filter((i) => !done[i.id]).length;

  const approve = (it: Item) => {
    setDone((d) => ({ ...d, [it.id]: true }));
    setToast(it);
    track("approval_decided", { demo: true, item: it.id, decision: "approved", where: "hero" });
    setTimeout(() => setToast((t) => (t?.id === it.id ? null : t)), 3200);
  };

  return (
    <div className="relative">
      <div className="ui-card overflow-hidden rounded-[16px] text-left text-fg">
        {/* window chrome */}
        <div className="flex items-center gap-3 border-b border-hair bg-canvas px-4 py-2.5">
          <span className="flex gap-1.5"><span className="size-2.5 rounded-full bg-[#e2e5e3]" /><span className="size-2.5 rounded-full bg-[#e2e5e3]" /><span className="size-2.5 rounded-full bg-[#e2e5e3]" /></span>
          <span className="mx-auto hidden w-[320px] items-center gap-2 rounded-md border border-hair bg-white px-2.5 py-1 text-[12px] text-fg-2 sm:flex"><Search className="size-3.5" strokeWidth={2} />Search orders, payouts, products</span>
          <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-fg-2 shadow-[0_0_0_1px_rgba(0,22,62,.06)] sm:ml-0">Sample data</span>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-[200px_minmax(0,1fr)]">
          {/* sidebar */}
          <aside className="hidden border-r border-hair bg-canvas p-3 md:block">
            <div className="flex items-center gap-2 px-2 py-1.5 text-[13px] font-semibold"><span className="grid size-6 place-items-center rounded-md bg-brand text-white"><LogoMark className="h-3.5 w-3.5" /></span>Cold Brew Co.</div>
            <ul className="mt-3 space-y-0.5">
              {NAV.map((n) => (
                <li key={n.label} className={`flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px] ${n.on ? "bg-white font-medium shadow-[0_0_0_1px_rgba(0,22,62,.05)]" : "text-fg-2"}`}>
                  <n.icon className="size-4" strokeWidth={1.8} />{n.label}
                  {n.count != null && <span className="ml-auto rounded-full bg-brand-soft px-1.5 text-[11px] font-semibold text-brand">{left}</span>}
                </li>
              ))}
            </ul>
          </aside>

          {/* today */}
          <div className="p-4 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-[18px] font-semibold tracking-[-0.01em]">Good morning, Priya</p>
              <p className="flex items-center gap-2 text-[12px] text-fg-2">Tuesday, 8:00 am <span className="grid size-6 place-items-center rounded-full bg-[#f1d9b8] text-[11px] font-semibold text-[#6b4a1f]">P</span></p>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
              {KPIS.map((k) => (
                <div key={k.label} className="rounded-xl border border-hair p-3">
                  <p className="text-[12px] text-fg-2">{k.label}</p>
                  <p className="mt-1 flex items-baseline gap-1.5 text-[20px] font-semibold tracking-[-0.02em]">
                    {k.value}
                    <span className={`text-[12px] ${k.s === "ok" ? "text-brand" : "text-amber"}`} title={k.s === "ok" ? "Checked" : "Estimated"}>{k.s === "ok" ? "✓" : "≈"}</span>
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-fg-2">{k.note}</p>
                  <Spark pts={k.line} tone={k.s === "ok" ? "#00774b" : "#a86b00"} />
                </div>
              ))}
            </div>

            <div className="mt-5 flex items-center justify-between">
              <p className="flex items-center gap-2 text-[13px] font-semibold"><span className="size-1.5 rounded-full bg-brand" />Waiting for you</p>
              <p className="text-[12px] text-fg-2" aria-live="polite">{left ? `${left} to approve` : "All done ✓"}</p>
            </div>
            <ul className="mt-2.5 divide-y divide-hair rounded-xl border border-hair">
              {ITEMS.map((it) => {
                const d = done[it.id];
                return (
                  <li key={it.id} className="flex items-center gap-3 px-3.5 py-3">
                    <div className="min-w-0 flex-1">
                      <p className={`truncate text-[14px] font-medium ${d ? "text-fg-2" : ""}`}>{it.title}</p>
                      <p className="truncate text-[12px] text-fg-2">{d ? <span className={it.waiting ? "text-amber" : "text-brand"}>{it.done}{!it.waiting && " ✓"}</span> : <>{it.detail} · {it.tool}</>}</p>
                    </div>
                    {it.amount && <span className="hidden text-[13px] font-medium tabular-nums sm:block">{it.amount}</span>}
                    {d ? (
                      <span className={`grid size-8 shrink-0 place-items-center rounded-full ${it.waiting ? "bg-amber-soft text-amber" : "bg-brand-soft text-brand"}`}><Check className="size-4" strokeWidth={2.5} /></span>
                    ) : (
                      <button type="button" onClick={() => approve(it)} className="h-8 shrink-0 rounded-lg bg-fg px-3 text-[12.5px] font-semibold text-white transition-colors hover:bg-brand">Approve</button>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="mt-3 flex items-center justify-between text-[11.5px] text-fg-2">
              <span>Try it: approve one</span>
              {Object.keys(done).length > 0 && <button type="button" onClick={() => { setDone({}); setToast(null); }} className="font-medium text-fg underline underline-offset-2">Reset</button>}
            </div>
          </div>
        </div>
      </div>

      {/* confirmation toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            initial={reduce ? false : { opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}
            className="ui-card absolute -bottom-5 right-4 flex max-w-[300px] items-center gap-3 px-4 py-3 sm:-right-6"
          >
            <span className={`grid size-8 shrink-0 place-items-center rounded-full ${toast.waiting ? "bg-amber-soft text-amber" : "bg-brand-soft text-brand"}`}><Check className="size-4" strokeWidth={2.5} /></span>
            <span className="text-[13px] leading-snug text-fg"><b className="font-semibold">{toast.waiting ? "Sent" : "Done, and checked"}</b><br /><span className="text-fg-2">{toast.done}</span></span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
