"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { StatusTag, type Availability } from "../status";
import { TEAM, TeamDot, type TeamId } from "./teams";

/**
 * FIG 03: what comes off the founder's plate, one team at a time. Each team shows the chores it takes
 * over (crossed off), a feed of a demo day on the floor, and the same Reads → Works out → Does strip,
 * so the mechanism is learnt once. Teams cycle on their own while the section is on screen, until the
 * visitor picks one. Job status comes from the server (lib/availability.ts) through `jobs`.
 */
export type JobStatus = { slug: string; title: string; status: Availability };

const DEPTS: { id: TeamId; line: string; reads: string[]; understands: string[]; does: string[]; gets: string; chores: string[]; ask: string; thread: [string, string][]; jobs: string[] }[] = [
  { id: "inventory", line: "Never run out, never over‑order.", reads: ["Stock in Shopify", "Sales by day", "Supplier lead times"], understands: ["How fast each product sells", "When it runs out", "What's tied up in slow stock"], does: ["Forecasts every product", "Drafts purchase orders", "Flags dead stock"], gets: "A reorder ready before you run out.", chores: ["Checking stock every morning", "Guessing when to reorder", "Chasing suppliers for dates"], ask: "Every purchase order waits for your yes.", thread: [["08:02", "Cold Brew 200 g runs out in 9 days"], ["08:03", "PO-0142 drafted, 1,200 units"], ["09:14", "You approved · order sent ✓"]], jobs: ["reorder"] },
  { id: "support", line: "Routine questions answered in minutes.", reads: ["Customer questions", "Orders", "Live tracking"], understands: ["Which questions are routine", "Where each parcel really is", "Who is upset"], does: ["Drafts replies from live data", "Groups similar questions", "Hands you the tricky ones"], gets: "Customers answered fast, without you typing.", chores: ["Answering \u201cwhere is my order?\u201d all day", "Looking up tracking for each customer", "Typing the same reply again"], ask: "Messages to customers are sent after your yes.", thread: [["10:20", "14 'where is my order' questions"], ["10:21", "14 replies drafted from tracking"], ["10:30", "You approved all · 14 replies sent ✓"]], jobs: ["where-is-my-order"] },
  { id: "fulfilment", line: "Fewer parcels coming back.", reads: ["Shipments", "Courier updates", "Cash-on-delivery orders"], understands: ["Which orders are risky", "Which deliveries failed and why", "What's stuck"], does: ["Confirms risky orders before they ship", "Books re-attempts", "Chases the courier"], gets: "Fewer returns and fewer lost parcels.", chores: ["Calling COD customers before shipping", "Finding out which deliveries failed", "Chasing the courier on stuck parcels"], ask: "Re-attempts and customer messages wait for your yes.", thread: [["07:40", "7 deliveries failed yesterday"], ["07:41", "Re-attempts drafted with reasons"], ["08:05", "You approved · Shiprocket confirmed ✓"]], jobs: ["cod-risk", "failed-deliveries", "stuck-orders"] },
  { id: "finance", line: "Every rupee matched to an order.", reads: ["Gateway payouts", "Courier bills and COD payouts", "Orders and costs"], understands: ["What doesn't add up", "Overcharges and short payouts", "Profit per product"], does: ["Matches every payout", "Drafts disputes with proof", "Writes your daily profit"], gets: "Money you were owed, back. Profit you can trust.", chores: ["Matching payouts to orders in a spreadsheet", "Spotting courier overcharges", "Working out real profit at month end"], ask: "Disputes and claims are filed after your yes.", thread: [["06:00", "212 payouts matched to orders ✓"], ["06:01", "COD payout ₹1,480 short"], ["06:02", "Dispute drafted with parcel list"]], jobs: ["gateway-payouts", "cod-remittance", "courier-overcharges", "true-profit", "month-end"] },
  { id: "growth", line: "Ad money only where it makes profit.", reads: ["Ad spend", "Profit per product", "Stock levels"], understands: ["Ads on sold-out products", "Ads that lose money", "What's worth more budget"], does: ["Proposes pauses and shifts", "Explains each one in a line", "Checks the change happened"], gets: "Less wasted spend, every day.", chores: ["Checking ads against stock", "Hunting for ads that lose money", "Pausing campaigns by hand"], ask: "Any change to spend waits for your yes.", thread: [["11:00", "Hazelnut sold out, ads still on"], ["11:01", "Pause proposed · ≈ ₹4,200/day"], ["11:20", "You approved · paused in Meta ✓"]], jobs: ["ad-spend"] },
  { id: "commerce", line: "One catalogue, right everywhere.", reads: ["Shopify listings", "Marketplace listings", "Prices across channels"], understands: ["Prices that don't match", "Missing details", "Listings that hurt sales"], does: ["Flags every mismatch", "Drafts the fix", "Keeps a change history"], gets: "The same product, the same price, on every channel.", chores: ["Comparing prices across channels", "Fixing listings one by one", "Remembering what changed where"], ask: "Price and listing changes wait for your yes.", thread: [["09:00", "Amazon price ≠ Shopify on 3 items"], ["09:01", "Fixes drafted"], ["09:05", "Noted in your morning brief"]], jobs: [] },
];

const CYCLE_MS = 7000;
const ease = [0.2, 0.7, 0.2, 1] as const;

export function Automate({ jobs }: { jobs: JobStatus[] }) {
  const reduce = useReducedMotion();
  const [id, setId] = useState<TeamId>("inventory");
  const [auto, setAuto] = useState(true);
  const [hover, setHover] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const d = DEPTS.find((x) => x.id === id)!;
  const linked = d.jobs.map((s) => jobs.find((j) => j.slug === s)).filter(Boolean) as JobStatus[];

  // Cycle only on wide screens (on phones the tall card would change under the reader's thumb), and only
  // while at least a third of the section is on screen.
  const [wide, setWide] = useState(false);
  useEffect(() => setWide(window.matchMedia("(min-width: 1024px)").matches), []);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const playing = auto && wide && onScreen && !hover && !reduce;
  const next = () => setId((cur) => DEPTS[(DEPTS.findIndex((x) => x.id === cur) + 1) % DEPTS.length].id);
  const pick = (t: TeamId) => { setAuto(false); setId(t); };

  return (
    <div ref={ref}>
      <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
        <div className="flex w-max gap-2 sm:w-auto sm:flex-wrap" role="tablist" aria-label="Teams">
          {DEPTS.map((x) => {
            const on = id === x.id;
            return (
              <button key={x.id} role="tab" aria-selected={on} onClick={() => pick(x.id)} className={`relative flex h-10 shrink-0 items-center gap-2 overflow-hidden rounded-full border px-4 text-[14px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${on ? "border-fg text-white" : "border-hair bg-white text-fg hover:-translate-y-px hover:border-fg/30"}`}>
                {on && <motion.span layoutId="team-pill" transition={{ type: "spring", stiffness: 420, damping: 34 }} className="absolute inset-0 rounded-full bg-fg" />}
                {on && playing && (
                  <motion.span key={`${x.id}-timer`} aria-hidden initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: CYCLE_MS / 1000, ease: "linear" }} onAnimationComplete={next} className="absolute inset-x-3 bottom-[5px] h-[2px] origin-left rounded-full bg-signal/80" />
                )}
                <span className="relative flex items-center gap-2"><TeamDot team={x.id} /> {TEAM[x.id].name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} className="mt-8">
        <p className="fig mb-3 flex justify-between text-fg-2"><span>FIG 03 · {TEAM[id].name} team</span><span>Demo brand</span></p>
        <div className="ui-card spot overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: reduce ? 0 : 0.25, ease }}>
              <div className="grid lg:grid-cols-12">
                {/* Off your plate */}
                <div className="p-5 sm:p-7 lg:col-span-6">
                  <h3 className="headline text-[28px] text-fg sm:text-[34px]">{d.line}</h3>
                  <p className="fig mt-6 text-fg-2">Off your plate</p>
                  <ul className="mt-3 space-y-2.5">
                    {d.chores.map((c, i) => (
                      <li key={c} className="flex items-center gap-3 text-[15px]">
                        <motion.span initial={{ scale: reduce ? 1 : 0.4, opacity: reduce ? 1 : 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.3, delay: reduce ? 0 : 0.35 + i * 0.35, ease }} className="flex size-5 shrink-0 items-center justify-center rounded-full bg-brand text-white">
                          <Check aria-hidden className="size-3" strokeWidth={3} />
                        </motion.span>
                        <span className="relative text-fg-2">
                          {c}
                          <motion.span aria-hidden initial={{ scaleX: reduce ? 1 : 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.35, delay: reduce ? 0 : 0.4 + i * 0.35, ease }} className="absolute inset-x-0 top-1/2 h-px origin-left bg-fg-2/70" />
                        </span>
                      </li>
                    ))}
                  </ul>
                  <motion.div initial={{ opacity: reduce ? 1 : 0, y: reduce ? 0 : 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: reduce ? 0 : 0.5 + d.chores.length * 0.35 }} className="mt-6 rounded-[12px] border-l-[3px] bg-mist/80 px-4 py-3" style={{ borderColor: TEAM[id].color }}>
                    <p className="fig text-fg-2">You get</p>
                    <p className="mt-1 text-[16px] font-semibold leading-snug text-fg">{d.gets}</p>
                  </motion.div>
                </div>

                {/* Today on the floor */}
                <div className="border-t border-hair bg-mist/50 p-5 sm:p-7 lg:col-span-6 lg:border-l lg:border-t-0">
                  <p className="fig flex items-center gap-2 text-fg-2"><span className="relative flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-brand/50" /><span className="relative size-2 rounded-full bg-brand" /></span> Today on the floor</p>
                  <ol className="relative mt-4 space-y-3 before:absolute before:bottom-2 before:left-[5px] before:top-2 before:w-px before:bg-hair">
                    {d.thread.map(([t, x], i) => {
                      const yes = x.startsWith("You approved");
                      const done = x.endsWith("✓");
                      const base = done ? x.slice(0, -1).trim() : x;
                      // The "Your yes" chip already says who approved; drop the repeat.
                      const rest = yes ? base.replace(/^You approved( all)?\s*·\s*/, "") : base;
                      const text = yes ? rest.charAt(0).toUpperCase() + rest.slice(1) : rest;
                      return (
                        <motion.li key={i} initial={{ opacity: reduce ? 1 : 0, x: reduce ? 0 : -8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3, delay: reduce ? 0 : 0.3 + i * 0.6, ease }} className="relative flex gap-3 pl-6">
                          <span aria-hidden className="absolute left-0 top-[7px] size-[11px] rounded-full border-2 border-white" style={{ background: yes ? "var(--color-brand)" : TEAM[id].color }} />
                          <div className={`flex-1 rounded-[10px] px-3 py-2 text-[14px] ${yes ? "bg-brand-soft text-fg" : "bg-white text-fg shadow-[0_0_0_1px_rgb(0_22_62/.05)]"}`}>
                            <span className="mr-2 font-mono text-[12px] text-fg-2">{t}</span>
                            {yes && <span className="mr-1.5 rounded-full bg-brand px-1.5 py-0.5 text-[11px] font-semibold text-white">Your yes</span>}
                            {text}
                            {done && <Check aria-hidden className="ml-1 inline size-3.5 text-brand" strokeWidth={3} />}
                          </div>
                        </motion.li>
                      );
                    })}
                  </ol>
                  <p className="mt-5 flex items-center gap-1.5 text-[13px] text-fg-2"><span className="size-1.5 rounded-full bg-[#A86B00]" />{d.ask}</p>
                </div>
              </div>

              {/* How it works, same for every team */}
              <div className="grid items-start gap-4 border-t border-hair p-5 sm:p-7 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
                {([["Reads", d.reads], ["Works out", d.understands], ["Does", d.does]] as const).map(([h, list], i) => (
                  <Fragment key={h}>
                    <div>
                      <p className="fig text-fg-2"><span style={{ color: TEAM[id].color }}>0{i + 1}</span>&nbsp;&nbsp;{h}</p>
                      <ul className="mt-2.5 flex flex-wrap gap-1.5">{list.map((x) => <li key={x} className="rounded-full border border-hair bg-white px-2.5 py-1 text-[13px] text-fg">{x}</li>)}</ul>
                    </div>
                    {i < 2 && <ChevronRight aria-hidden className="mt-7 hidden size-4 text-fg-2/60 md:block" />}
                  </Fragment>
                ))}
              </div>

              {/* Jobs */}
              <div className="flex flex-col gap-3 border-t border-hair bg-mist/40 px-5 py-4 sm:flex-row sm:items-center sm:px-7">
                <p className="fig shrink-0 text-fg-2">Jobs this team runs</p>
                {linked.length ? (
                  <ul className="flex flex-wrap gap-2">
                    {linked.map((j) => (
                      <li key={j.slug}><Link href={`/workflows#${j.slug}`} className="group flex items-center gap-2 rounded-full border border-hair bg-white py-1 pl-3 pr-2 text-[13.5px] transition-colors hover:border-fg/25"><span className="font-medium text-fg">{j.title}</span><StatusTag s={j.status} /><ArrowRight aria-hidden className="size-3.5 text-fg-2 transition-transform group-hover:translate-x-0.5" /></Link></li>
                    ))}
                  </ul>
                ) : (
                  <p className="flex items-center gap-2 text-[14px] text-fg-2"><StatusTag s="soon" /> Comes after the first twelve jobs.</p>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
