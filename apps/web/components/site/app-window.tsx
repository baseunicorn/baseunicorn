"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Banknote, Check, ClipboardCheck, Home, Loader2, Package, Search, ShoppingBag, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { track } from "../analytics";
import { BrandIcon } from "../brand-logo";
import { LogoMark } from "../logo";

/**
 * The hero product: a working slice of BaseUnicorn for a demo brand (docs/launch/DESIGN.md, "Product UI").
 * Every control works: the sidebar (or the tab bar on phones) switches screens, number cards open their
 * screen, and approvals go Approving… → confirmed with a toast. Sample data; nothing is sent anywhere.
 */
type View = "today" | "approvals" | "orders" | "money" | "stock";
type Decision = "approved" | "later";
type Item = { id: string; title: string; detail: string; tool: string; amount?: string; done: string; waiting?: boolean };

const ITEMS: Item[] = [
  { id: "ndr", title: "Try 7 failed deliveries again", detail: "Customers weren't home yesterday", tool: "Shiprocket", done: "Shiprocket confirmed 7 re-attempts" },
  { id: "claim", title: "Claim back a courier overcharge", detail: "11 parcels billed for extra weight", tool: "Shiprocket", amount: "₹2,140", done: "Claim filed with Shiprocket" },
  { id: "po", title: "Reorder Cold Brew 200 g", detail: "Runs out in 9 days · supplier needs 12", tool: "Supplier", amount: "₹3.1 L", done: "Order sent, waiting for the supplier", waiting: true },
];

const NAV: { id: View; icon: LucideIcon; label: string }[] = [
  { id: "today", icon: Home, label: "Today" },
  { id: "approvals", icon: ClipboardCheck, label: "Approvals" },
  { id: "orders", icon: ShoppingBag, label: "Orders" },
  { id: "money", icon: Banknote, label: "Money" },
  { id: "stock", icon: Package, label: "Stock" },
];

const KPIS: { label: string; value: string; s: "ok" | "est"; note: string; line: number[]; go: View }[] = [
  { label: "Orders yesterday", value: "214", s: "ok", note: "+12% vs last Tue", line: [9, 11, 10, 13, 12, 15, 17], go: "orders" },
  { label: "Profit after ads", value: "₹38,200", s: "est", note: "2 costs missing", line: [12, 10, 13, 12, 14, 13, 16], go: "money" },
  { label: "Returns", value: "11%", s: "ok", note: "down from 14%", line: [16, 15, 15, 13, 12, 12, 10], go: "orders" },
  { label: "Payouts due", value: "₹1.9 L", s: "ok", note: "Razorpay, Thu", line: [8, 9, 12, 11, 13, 14, 14], go: "money" },
];

const ORDERS: [string, string, string, string, "ok" | "warn" | "bad"][] = [
  ["#4478", "Ananya · Pune", "₹1,299", "Delivered", "ok"],
  ["#4477", "Rohit · Jaipur", "₹899", "Out for delivery", "ok"],
  ["#4476", "Meera · Lucknow", "₹2,150", "Failed, retry booked", "warn"],
  ["#4475", "Kabir · Indore", "₹1,598", "In transit", "ok"],
  ["#4471", "New customer · Patna", "₹2,150", "COD risk, confirming", "bad"],
];
const PAYOUTS: [string, string, string, "ok" | "warn"][] = [
  ["Razorpay · Mon", "212 orders", "₹84,220", "ok"],
  ["Razorpay · Tue", "158 orders", "₹61,940", "ok"],
  ["COD · Delhivery", "96 parcels", "₹42,870", "ok"],
  ["COD · Ecom Express", "₹1,480 short", "₹18,310", "warn"],
];
const STOCK: [string, number, string][] = [
  ["Cold Brew 200 g", 28, "9 days left"],
  ["Hazelnut 200 g", 64, "21 days left"],
  ["Gift box (3)", 82, "34 days left"],
];

const chip = { ok: "bg-brand-soft text-brand", warn: "bg-amber-soft text-amber", bad: "bg-rose-soft text-rose" } as const;

function Spark({ pts, tone }: { pts: number[]; tone: string }) {
  const max = Math.max(...pts), min = Math.min(...pts);
  const d = pts.map((v, i) => `${(i / (pts.length - 1)) * 100},${22 - ((v - min) / (max - min || 1)) * 18}`).join(" ");
  return <svg viewBox="0 0 100 24" preserveAspectRatio="none" className="mt-2 h-6 w-full" aria-hidden><polyline points={d} fill="none" stroke={tone} strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" /></svg>;
}

function Title({ t, s, icon }: { t: string; s: string; icon?: React.ReactNode }) {
  return (
    <div className="mb-4">
      <p className="flex items-center gap-2 text-[18px] font-semibold tracking-[-0.01em]">{icon}{t}</p>
      <p className="mt-0.5 text-[12.5px] text-fg-2">{s}</p>
    </div>
  );
}

export function AppWindow() {
  const reduce = useReducedMotion();
  const [view, setView] = useState<View>("today");
  const [d, setD] = useState<Record<string, Decision | "busy" | undefined>>({});
  const [toast, setToast] = useState<Item | null>(null);
  const [why, setWhy] = useState(false);
  const open = ITEMS.filter((i) => !d[i.id] || d[i.id] === "busy").length;

  const go = (v: View) => { setView(v); setWhy(false); track("funnel_next", { from: "hero-app", to: v }); };
  const approve = (it: Item) => {
    setD((x) => ({ ...x, [it.id]: "busy" }));
    track("approval_decided", { demo: true, item: it.id, decision: "approved", where: "hero" });
    setTimeout(() => {
      setD((x) => ({ ...x, [it.id]: "approved" }));
      setToast(it);
      setTimeout(() => setToast((t) => (t?.id === it.id ? null : t)), 3200);
    }, reduce ? 0 : 650);
  };

  const list = (all: boolean) => (
    <ul className="divide-y divide-hair rounded-xl border border-hair">
      {ITEMS.map((it) => {
        const s = d[it.id];
        const settled = s === "approved" || s === "later";
        return (
          <li key={it.id} className="flex items-center gap-3 px-3.5 py-3">
            <div className="min-w-0 flex-1">
              <p className={`truncate text-[14px] font-medium ${settled ? "text-fg-2" : ""}`}>{it.title}</p>
              <p className="truncate text-[12px] text-fg-2">
                {s === "approved" ? <span className={it.waiting ? "text-amber" : "text-brand"}>{it.done}{!it.waiting && " ✓"}</span> : s === "later" ? "Saved for later · nothing changed" : <>{it.detail} · {it.tool}</>}
              </p>
            </div>
            {it.amount && <span className="hidden text-[13px] font-medium tabular-nums sm:block">{it.amount}</span>}
            {s === "approved" ? (
              <span className={`grid size-8 shrink-0 place-items-center rounded-full ${it.waiting ? "bg-amber-soft text-amber" : "bg-brand-soft text-brand"}`}><Check className="size-4" strokeWidth={2.5} /></span>
            ) : s === "later" ? (
              <button type="button" onClick={() => setD((x) => ({ ...x, [it.id]: undefined }))} className="ui-btn-ghost">Undo</button>
            ) : (
              <div className="flex shrink-0 items-center gap-1.5">
                {all && <button type="button" onClick={() => setD((x) => ({ ...x, [it.id]: "later" }))} className="ui-btn-ghost">Not now</button>}
                <button type="button" disabled={s === "busy"} onClick={() => approve(it)} className="ui-btn-dark min-w-[92px]">
                  {s === "busy" ? <><Loader2 className="size-3.5 animate-spin" />Approving</> : "Approve"}
                </button>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="relative">
      <div className="ui-card overflow-hidden rounded-[16px] text-left text-fg">
        {/* window chrome */}
        <div className="flex items-center gap-3 border-b border-hair bg-canvas px-4 py-2.5">
          <span className="flex gap-1.5"><span className="size-2.5 rounded-full bg-[#ff5f57]/80" /><span className="size-2.5 rounded-full bg-[#febc2e]/80" /><span className="size-2.5 rounded-full bg-[#28c840]/80" /></span>
          <span className="mx-auto hidden w-[320px] items-center gap-2 rounded-md border border-hair bg-white px-2.5 py-1 text-[12px] text-fg-2 sm:flex"><Search className="size-3.5" strokeWidth={2} />Search orders, payouts, products</span>
          <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-fg-2 shadow-[0_0_0_1px_rgba(0,22,62,.06)] sm:ml-0">Sample data</span>
        </div>

        {/* phone tab bar */}
        <div role="tablist" aria-label="Screens" className="flex gap-1 overflow-x-auto border-b border-hair px-3 py-2 no-scrollbar md:hidden">
          {NAV.map((n) => (
            <button key={n.id} type="button" role="tab" aria-selected={view === n.id} onClick={() => go(n.id)} className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors ${view === n.id ? "bg-fg text-white" : "text-fg-2 hover:bg-canvas"}`}>
              <n.icon className="size-3.5" strokeWidth={1.8} />{n.label}{n.id === "approvals" && open > 0 && <span className="text-[11px] opacity-80">{open}</span>}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-[200px_minmax(0,1fr)]">
          {/* sidebar */}
          <nav aria-label="Screens" className="hidden border-r border-hair bg-canvas p-3 md:block">
            <div className="flex items-center gap-2 px-2 py-1.5 text-[13px] font-semibold"><span className="grid size-6 place-items-center rounded-md bg-brand text-white"><LogoMark className="h-3.5 w-3.5" /></span>Cold Brew Co.</div>
            <ul className="mt-3 space-y-0.5">
              {NAV.map((n) => (
                <li key={n.id}>
                  <button type="button" onClick={() => go(n.id)} aria-current={view === n.id ? "page" : undefined} className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-[13px] transition-colors ${view === n.id ? "bg-white font-medium text-fg shadow-[0_0_0_1px_rgba(0,22,62,.06),0_1px_2px_rgba(0,22,62,.06)]" : "text-fg-2 hover:bg-white/70 hover:text-fg"}`}>
                    <n.icon className="size-4" strokeWidth={1.8} />{n.label}
                    {n.id === "approvals" && open > 0 && <span className="ml-auto rounded-full bg-brand-soft px-1.5 text-[11px] font-semibold text-brand">{open}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          {/* screens */}
          <div className="min-h-[440px] p-4 sm:p-6">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={view} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                {view === "today" && (
                  <>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-[18px] font-semibold tracking-[-0.01em]">Good morning, Priya</p>
                      <p className="flex items-center gap-2 text-[12px] text-fg-2">Tuesday, 8:00 am <span className="grid size-6 place-items-center rounded-full bg-[#f1d9b8] text-[11px] font-semibold text-[#6b4a1f]">P</span></p>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
                      {KPIS.map((k) => (
                        <button
                          key={k.label}
                          type="button"
                          onClick={() => (k.s === "est" ? setWhy((w) => !w) : go(k.go))}
                          aria-expanded={k.s === "est" ? why : undefined}
                          className={`group rounded-xl border p-3 text-left transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-[0_6px_16px_-6px_rgba(0,22,62,.15)] ${k.s === "est" && why ? "border-amber" : "border-hair hover:border-fg/20"}`}
                        >
                          <p className="flex items-center justify-between gap-2 text-[12px] text-fg-2">{k.label}<span className="hidden text-fg opacity-0 transition-opacity group-hover:opacity-100 sm:inline">{k.s === "est" ? "Why?" : "→"}</span></p>
                          <p className="mt-1 flex items-baseline gap-1.5 text-[20px] font-semibold tracking-[-0.02em]">
                            {k.value}
                            <span className={`text-[12px] ${k.s === "ok" ? "text-brand" : "text-amber"}`}>{k.s === "ok" ? "✓" : "≈"}</span>
                          </p>
                          <p className="mt-0.5 text-[11.5px] text-fg-2">{k.note}</p>
                          <Spark pts={k.line} tone={k.s === "ok" ? "#00774b" : "#a86b00"} />
                        </button>
                      ))}
                    </div>
                    <AnimatePresence initial={false}>
                      {why && (
                        <motion.div initial={reduce ? false : { opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                          <div className="mt-2.5 flex flex-wrap items-center gap-3 rounded-xl bg-amber-soft px-3.5 py-3 text-[13px] text-[#5c3b00]">
                            <span className="flex-1"><b className="font-semibold">Estimated:</b> packaging cost is missing for Cold Brew 200 g and Gift box (3). Add them and this number is checked.</span>
                            <button type="button" onClick={() => setWhy(false)} className="ui-btn-ghost bg-white">Got it</button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                    <div className="mt-5 flex items-center justify-between">
                      <p className="flex items-center gap-2 text-[13px] font-semibold"><span className="size-1.5 rounded-full bg-brand" />Waiting for you</p>
                      <button type="button" onClick={() => go("approvals")} className="text-[12px] font-medium text-fg-2 transition-colors hover:text-fg">{open ? `${open} to approve →` : "All done ✓"}</button>
                    </div>
                    <div className="mt-2.5">{list(false)}</div>
                  </>
                )}

                {view === "approvals" && (
                  <>
                    <Title t="Approvals" s={open ? `${open} waiting for your yes` : "Nothing waiting. Nice."} />
                    {list(true)}
                    <p className="mt-3 text-[12px] text-fg-2">Anything that spends money or messages a customer lands here first.</p>
                  </>
                )}

                {view === "orders" && (
                  <>
                    <Title t="Orders" s="Yesterday · 214 orders · returns 11%" icon={<BrandIcon slug="shopify" color className="h-4 w-4" />} />
                    <ul className="divide-y divide-hair rounded-xl border border-hair text-[13px]">
                      {ORDERS.map(([id, who, amt, st, tone]) => (
                        <li key={id} className="flex items-center gap-3 px-3.5 py-2.5">
                          <span className="w-12 shrink-0 font-medium tabular-nums">{id}</span>
                          <span className="min-w-0 flex-1 truncate text-fg-2">{who}</span>
                          <span className="hidden tabular-nums sm:block">{amt}</span>
                          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-medium ${chip[tone]}`}>{st}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                )}

                {view === "money" && (
                  <>
                    <Title t="Money" s="This week · 3 of 4 payouts matched" icon={<BrandIcon slug="razorpay" color className="h-4 w-4" />} />
                    <ul className="divide-y divide-hair rounded-xl border border-hair text-[13px]">
                      {PAYOUTS.map(([a, b, c, tone]) => (
                        <li key={a} className="flex items-center gap-3 px-3.5 py-2.5">
                          <span className={`grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${chip[tone]}`}>{tone === "ok" ? <Check className="size-3" strokeWidth={3} /> : "!"}</span>
                          <span className="min-w-0 flex-1 truncate">{a}</span><span className={`hidden sm:block ${tone === "warn" ? "text-amber" : "text-fg-2"}`}>{b}</span><span className="w-[72px] text-right font-medium tabular-nums">{c}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 rounded-xl border border-hair p-3.5 text-[13px]">
                      <p className="flex items-baseline justify-between gap-3"><span className="text-fg-2">Profit after ads, yesterday</span><span className="text-[16px] font-semibold">₹38,200 <span className="text-[12px] text-amber">≈</span></span></p>
                      <p className="mt-1 text-[12px] text-fg-2">Estimated until 2 packaging costs are added.</p>
                    </div>
                  </>
                )}

                {view === "stock" && (
                  <>
                    <Title t="Stock" s="Watched against sales and supplier lead time" />
                    <ul className="space-y-3">
                      {STOCK.map(([name, pct, left]) => (
                        <li key={name} className="rounded-xl border border-hair p-3.5 text-[13px]">
                          <p className="flex justify-between"><span className="font-medium">{name}</span><span className={pct < 40 ? "text-amber" : "text-fg-2"}>{left}</span></p>
                          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-canvas"><motion.div className={`h-full rounded-full ${pct < 40 ? "bg-amber" : "bg-brand"}`} initial={reduce ? false : { width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8 }} /></div>
                        </li>
                      ))}
                    </ul>
                    <button type="button" onClick={() => go("approvals")} className="ui-btn-dark mt-4">Review the reorder</button>
                  </>
                )}
              </motion.div>
            </AnimatePresence>

            <div className="mt-4 flex items-center justify-between text-[11.5px] text-fg-2">
              <span>Click around. Approve one.</span>
              {Object.keys(d).length > 0 && <button type="button" onClick={() => { setD({}); setToast(null); }} className="font-medium text-fg underline underline-offset-2">Reset</button>}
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
            className="ui-card absolute -bottom-5 right-4 z-10 flex max-w-[300px] items-center gap-3 px-4 py-3 sm:-right-6"
          >
            <span className={`grid size-8 shrink-0 place-items-center rounded-full ${toast.waiting ? "bg-amber-soft text-amber" : "bg-brand-soft text-brand"}`}><Check className="size-4" strokeWidth={2.5} /></span>
            <span className="text-[13px] leading-snug text-fg"><b className="font-semibold">{toast.waiting ? "Sent" : "Done, and checked"}</b><br /><span className="text-fg-2">{toast.done}</span></span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
