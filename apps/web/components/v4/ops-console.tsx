"use client";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { Check, Loader2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { track } from "../analytics";
import { TEAM, TeamDot, type TeamId } from "./teams";

/**
 * FIG 01, the signature: a live operations floor for a demo brand. Work cards travel
 * From your tools → A team on it → Needs your yes → Done and logged. Routine work skips your inbox;
 * anything that spends money, messages a customer or changes a price waits for Approve.
 * Sample data only. Nothing is sent anywhere.
 */
type Job = { id: string; team: TeamId; seen: string; work: string; tool: string; amount?: string; ask: boolean; done: string };
type Card = Job & { stage: 0 | 1 | 2 | 3; state?: "working" | "later" };

const JOBS: Record<string, Job[]> = {
  all: [
    { id: "a1", team: "inventory", seen: "Cold Brew 200 g runs out in 9 days", work: "Reorder 1,200 units from Sahyadri Roasters", tool: "Purchase order", amount: "₹3.1 L", ask: true, done: "Order sent to the supplier" },
    { id: "a2", team: "finance", seen: "212 Razorpay payouts arrived", work: "Matched every payout to its orders", tool: "Razorpay", ask: false, done: "All 212 matched, nothing missing" },
    { id: "a3", team: "fulfilment", seen: "7 deliveries failed yesterday", work: "Book re-attempts and tell the customers", tool: "Shiprocket", ask: true, done: "Re-attempts confirmed by Shiprocket" },
    { id: "a4", team: "growth", seen: "Ads still spending on a sold-out flavour", work: "Pause the Hazelnut ad set", tool: "Meta Ads", amount: "≈ ₹4,200/day", ask: true, done: "Ad set paused in Meta" },
    { id: "a5", team: "support", seen: "14 customers asked where their order is", work: "Replies drafted from live tracking", tool: "WhatsApp", ask: true, done: "14 replies sent" },
    { id: "a6", team: "commerce", seen: "Amazon price differs from Shopify", work: "Checked both listings, flagged the gap", tool: "Shopify", ask: false, done: "Gap noted in your morning brief" },
    { id: "a7", team: "finance", seen: "COD payout from Ecom Express is ₹1,480 short", work: "Dispute drafted with the parcel list", tool: "Courier", amount: "₹1,480", ask: true, done: "Dispute filed with the courier" },
  ],
  stock: [
    { id: "s1", team: "inventory", seen: "Cold Brew 200 g runs out in 9 days", work: "Reorder 1,200 units, supplier needs 12 days", tool: "Purchase order", amount: "₹3.1 L", ask: true, done: "Order sent to the supplier" },
    { id: "s2", team: "inventory", seen: "Gift box sells 2× faster since Monday", work: "Forecast updated, reorder date moved up", tool: "Shopify", ask: false, done: "New reorder date in your brief" },
    { id: "s3", team: "growth", seen: "Ads still spending on a sold-out flavour", work: "Pause the Hazelnut ad set", tool: "Meta Ads", amount: "≈ ₹4,200/day", ask: true, done: "Ad set paused in Meta" },
  ],
  deliveries: [
    { id: "d1", team: "fulfilment", seen: "7 deliveries failed yesterday", work: "Book re-attempts and tell the customers", tool: "Shiprocket", ask: true, done: "Re-attempts confirmed by Shiprocket" },
    { id: "d2", team: "fulfilment", seen: "3 parcels stuck for 4 days", work: "Escalation raised with the courier", tool: "Shiprocket", ask: false, done: "Courier replied, moving today" },
    { id: "d3", team: "support", seen: "14 customers asked where their order is", work: "Replies drafted from live tracking", tool: "WhatsApp", ask: true, done: "14 replies sent" },
  ],
  money: [
    { id: "m1", team: "finance", seen: "212 Razorpay payouts arrived", work: "Matched every payout to its orders", tool: "Razorpay", ask: false, done: "All 212 matched, nothing missing" },
    { id: "m2", team: "finance", seen: "COD payout from Ecom Express is ₹1,480 short", work: "Dispute drafted with the parcel list", tool: "Courier", amount: "₹1,480", ask: true, done: "Dispute filed with the courier" },
    { id: "m3", team: "finance", seen: "11 parcels billed for extra weight", work: "Claim drafted with packed weights", tool: "Shiprocket", amount: "₹2,140", ask: true, done: "Claim filed with Shiprocket" },
  ],
};
const SCENARIOS: [keyof typeof JOBS, string][] = [["all", "Everything"], ["stock", "Low stock"], ["deliveries", "Failed deliveries"], ["money", "Payouts"]];
const LANES = ["From your tools", "A team on it", "Needs your yes", "Done and logged"] as const;

function seed(key: keyof typeof JOBS): Card[] {
  const [a, b, c] = JOBS[key];
  // Start mid-shift: one waiting for you, one being worked, one just seen.
  return [{ ...a, stage: a.ask ? 2 : 3 }, { ...b, stage: 1 }, ...(c ? [{ ...c, stage: 0 as const }] : [])];
}

export function OpsConsole() {
  const reduce = useReducedMotion();
  const [scenario, setScenario] = useState<keyof typeof JOBS>("all");
  const [cards, setCards] = useState<Card[]>(() => seed("all"));
  const [next, setNext] = useState(3);
  const [done, setDone] = useState(46);
  const [paused, setPaused] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const cardsRef = useRef(cards);
  cardsRef.current = cards;
  const nextRef = useRef(next);
  nextRef.current = next;

  const tick = useCallback(() => {
    let list = [...cardsRef.current];
    let finished = 0;
    // Move one card per beat: a worked card goes to your inbox (or straight to done), else a seen card gets picked up.
    const waitingNow = list.filter((c) => c.stage === 2).length;
    // Never more than two waiting for you: an approval-needing card holds in "A team on it" until you act.
    const w = list.findIndex((c) => c.stage === 1 && !(c.ask && waitingNow >= 2));
    if (w >= 0) {
      const c = list[w];
      list[w] = { ...c, stage: c.ask ? 2 : 3 };
      if (!c.ask) finished = 1;
    } else {
      const s0 = list.findIndex((c) => c.stage === 0);
      if (s0 >= 0) list[s0] = { ...list[s0], stage: 1 };
    }
    // Keep work arriving. If two things already wait for you, only routine work arrives, so the floor never stalls.
    if (!list.some((c) => c.stage === 0)) {
      const pool = JOBS[scenario];
      const full = list.filter((c) => c.stage === 2).length >= 2;
      let n = nextRef.current;
      for (let k = 0; k < pool.length; k++, n++) {
        const job = pool[n % pool.length];
        if (full && job.ask) continue;
        list.push({ ...job, id: `${job.id}-${n}`, stage: 0 });
        n++;
        break;
      }
      setNext(n);
    }
    const done3 = list.filter((c) => c.stage === 3);
    if (done3.length > 2) {
      const drop = new Set(done3.slice(0, done3.length - 2).map((c) => c.id));
      list = list.filter((c) => !drop.has(c.id));
    }
    setCards(list);
    if (finished) setDone((d) => d + finished);
  }, [scenario]);

  useEffect(() => {
    if (reduce || paused || !onScreen) return;
    const t = setInterval(tick, 2600);
    return () => clearInterval(t);
  }, [tick, reduce, paused, onScreen]);

  const approve = (id: string) => {
    setCards((cs) => cs.map((c) => (c.id === id ? { ...c, state: "working" } : c)));
    track("approval_decided", { demo: true, where: "ops-console", decision: "approved" });
    setTimeout(() => {
      setCards((cs) => cs.map((c) => (c.id === id ? { ...c, stage: 3, state: undefined } : c)));
      setDone((d) => d + 1);
    }, 900);
  };
  const later = (id: string) => setCards((cs) => cs.filter((c) => c.id !== id));
  const pick = (k: keyof typeof JOBS) => {
    setScenario(k);
    setCards(seed(k));
    setNext(3);
    track("funnel_next", { from: "ops-console", to: k });
  };

  const waiting = cards.filter((c) => c.stage === 2).length;

  return (
    <div ref={ref} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)} onBlurCapture={() => setPaused(false)} className="panel-dark spot spot-dark overflow-hidden text-white">
      {/* Title bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-3">
          <span className="flex gap-1.5" aria-hidden><span className="size-2.5 rounded-full bg-white/15" /><span className="size-2.5 rounded-full bg-white/15" /><span className="size-2.5 rounded-full bg-white/15" /></span>
          <span className="text-[13px] font-semibold">Cold Brew Co.</span>
          <span className="fig rounded-full border border-white/15 px-2 py-0.5 text-white/60">Demo brand</span>
        </div>
        <div className="flex items-center gap-4 text-[12px] text-white/70">
          <span className="flex items-center gap-1.5"><span className="relative flex size-2"><span className={`absolute inset-0 rounded-full bg-signal ${reduce ? "" : "animate-ping"} opacity-60`} /><span className="relative size-2 rounded-full bg-signal" /></span>6 teams on shift</span>
          <span className="hidden sm:inline">Done today <b className="font-mono font-medium text-white">{done}</b></span>
          <span>Waiting for you <b className="font-mono font-medium text-signal">{waiting}</b></span>
        </div>
      </div>

      {/* Scenario chips */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-4 py-3 sm:px-5" role="tablist" aria-label="Replay a scenario">
        <span className="fig mr-1 text-white/45">Replay</span>
        {SCENARIOS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={scenario === k} onClick={() => pick(k)} className={`relative h-7 rounded-full px-3 text-[12px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal ${scenario === k ? "text-forest" : "bg-white/[.06] text-white/75 hover:bg-white/[.12] hover:text-white"}`}>
            {scenario === k && <motion.span layoutId="ops-chip" transition={{ type: "spring", stiffness: 420, damping: 34 }} className="absolute inset-0 rounded-full bg-white" />}
            <span className="relative">{label}</span>
          </button>
        ))}
      </div>

      {/* The floor */}
      <LayoutGroup>
        <div className="grid gap-px bg-white/[.07] md:grid-cols-4">
          {LANES.map((lane, i) => {
            const here = cards.filter((c) => c.stage === i);
            return (
              <div key={lane} className={`flex min-h-[84px] flex-col gap-2 bg-forest-2 p-3 sm:p-4 md:min-h-[250px] ${i === 2 ? "md:bg-[#17443a]" : ""}`}>
                <p className="fig flex items-center justify-between text-white/50">
                  <span><span className="text-white/30">0{i + 1}</span>&nbsp;&nbsp;{lane}</span>
                  {i === 2 && waiting > 0 && <span className="rounded-full bg-signal px-1.5 font-semibold text-forest">{waiting}</span>}
                </p>
                <AnimatePresence initial={false}>
                  {here.map((c) => (
                    <motion.div
                      key={c.id}
                      layoutId={c.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.97 }}
                      transition={{ duration: reduce ? 0 : 0.35, ease: [0.2, 0.7, 0.2, 1] }}
                      className={`rounded-[10px] border p-3 text-[12.5px] leading-snug ${i === 2 ? "border-signal/40 bg-white text-fg shadow-[0_10px_30px_-12px_rgb(0_0_0/.6)]" : "border-white/10 bg-white/[.04]"}`}
                    >
                      <p className={`flex items-center gap-1.5 text-[11px] font-medium ${i === 2 ? "text-fg-2" : "text-white/60"}`}>
                        <TeamDot team={c.team} />{TEAM[c.team].name}<span className="opacity-60">· {c.tool}</span>
                      </p>
                      <p className={`mt-1.5 font-medium ${i === 2 ? "text-fg" : "text-white"}`}>{i === 0 ? c.seen : i === 3 ? c.done : c.work}</p>
                      {i === 1 && <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-white/55"><Loader2 aria-hidden className={`size-3 ${reduce ? "" : "animate-spin"}`} /> Working on it</p>}
                      {i === 3 && <p className="mt-1.5 flex items-center gap-1 text-[11px] text-signal"><Check aria-hidden className="size-3" strokeWidth={3} /> Checked in {c.tool} · logged</p>}
                      {i === 2 && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          {c.amount && <span className="font-mono text-[12px] font-semibold text-fg">{c.amount}</span>}
                          <span className="flex-1" />
                          <button onClick={() => later(c.id)} disabled={c.state === "working"} className="ui-btn-ghost !h-7 !px-2 !text-[11.5px]">Not now</button>
                          <button onClick={() => approve(c.id)} disabled={c.state === "working"} className="ui-btn-dark !h-7 !text-[11.5px]">
                            {c.state === "working" ? <><Loader2 aria-hidden className="size-3 animate-spin" /> Working…</> : "Approve"}
                          </button>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>
                {here.length === 0 && <p className="mt-2 text-[12px] text-white/30">{i === 2 ? "Nothing waiting. Routine work runs on its own." : "Nothing right now."}</p>}
              </div>
            );
          })}
        </div>
      </LayoutGroup>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-2.5 text-[11.5px] text-white/45 sm:px-5">
        <span>Routine checks run on their own. Money, prices, orders and customer messages wait for your yes.</span>
        <span className="fig">Sample data · nothing is sent</span>
      </div>
    </div>
  );
}
