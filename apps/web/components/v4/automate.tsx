"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { StatusTag, type Availability } from "../status";
import { TEAM, TeamDot, type TeamId } from "./teams";

/**
 * FIG 03: what comes off the founder's plate, one team at a time. The four columns are the same for
 * every team (Reads → Works out → Does → You get), so the mechanism is learnt once. Job status comes
 * from the server (lib/availability.ts) through `jobs`.
 */
export type JobStatus = { slug: string; title: string; status: Availability };

const DEPTS: { id: TeamId; line: string; reads: string[]; understands: string[]; does: string[]; gets: string; ask: string; thread: [string, string][]; jobs: string[] }[] = [
  { id: "inventory", line: "Never run out, never over-order.", reads: ["Stock in Shopify", "Sales by day", "Supplier lead times"], understands: ["How fast each product sells", "When it runs out", "What's tied up in slow stock"], does: ["Forecasts every product", "Drafts purchase orders", "Flags dead stock"], gets: "A reorder ready before you run out.", ask: "Every purchase order waits for your yes.", thread: [["08:02", "Cold Brew 200 g runs out in 9 days"], ["08:03", "PO-0142 drafted, 1,200 units"], ["09:14", "You approved · order sent ✓"]], jobs: ["reorder"] },
  { id: "support", line: "Routine questions answered in minutes.", reads: ["Customer questions", "Orders", "Live tracking"], understands: ["Which questions are routine", "Where each parcel really is", "Who is upset"], does: ["Drafts replies from live data", "Groups similar questions", "Hands you the tricky ones"], gets: "Customers answered fast, without you typing.", ask: "Messages to customers are sent after your yes.", thread: [["10:20", "14 'where is my order' questions"], ["10:21", "14 replies drafted from tracking"], ["10:30", "You approved all · sent ✓"]], jobs: ["where-is-my-order"] },
  { id: "fulfilment", line: "Fewer parcels coming back.", reads: ["Shipments", "Courier updates", "Cash-on-delivery orders"], understands: ["Which orders are risky", "Which deliveries failed and why", "What's stuck"], does: ["Confirms risky orders before they ship", "Books re-attempts", "Chases the courier"], gets: "Fewer returns and fewer lost parcels.", ask: "Re-attempts and customer messages wait for your yes.", thread: [["07:40", "7 deliveries failed yesterday"], ["07:41", "Re-attempts drafted with reasons"], ["08:05", "You approved · Shiprocket confirmed ✓"]], jobs: ["cod-risk", "failed-deliveries", "stuck-orders"] },
  { id: "finance", line: "Every rupee matched to an order.", reads: ["Gateway payouts", "Courier bills and COD payouts", "Orders and costs"], understands: ["What doesn't add up", "Overcharges and short payouts", "Profit per product"], does: ["Matches every payout", "Drafts disputes with proof", "Writes your daily profit"], gets: "Money you were owed, back. Profit you can trust.", ask: "Disputes and claims are filed after your yes.", thread: [["06:00", "212 payouts matched to orders ✓"], ["06:01", "COD payout ₹1,480 short"], ["06:02", "Dispute drafted with parcel list"]], jobs: ["gateway-payouts", "cod-remittance", "courier-overcharges", "true-profit", "month-end"] },
  { id: "growth", line: "Ad money only where it makes profit.", reads: ["Ad spend", "Profit per product", "Stock levels"], understands: ["Ads on sold-out products", "Ads that lose money", "What's worth more budget"], does: ["Proposes pauses and shifts", "Explains each one in a line", "Checks the change happened"], gets: "Less wasted spend, every day.", ask: "Any change to spend waits for your yes.", thread: [["11:00", "Hazelnut sold out, ads still on"], ["11:01", "Pause proposed · ≈ ₹4,200/day"], ["11:20", "You approved · paused in Meta ✓"]], jobs: ["ad-spend"] },
  { id: "commerce", line: "One catalogue, right everywhere.", reads: ["Shopify listings", "Marketplace listings", "Prices across channels"], understands: ["Prices that don't match", "Missing details", "Listings that hurt sales"], does: ["Flags every mismatch", "Drafts the fix", "Keeps a change history"], gets: "The same product, the same price, on every channel.", ask: "Price and listing changes wait for your yes.", thread: [["09:00", "Amazon price ≠ Shopify on 3 items"], ["09:01", "Fixes drafted"], ["09:05", "Noted in your morning brief"]], jobs: [] },
];

export function Automate({ jobs }: { jobs: JobStatus[] }) {
  const reduce = useReducedMotion();
  const [id, setId] = useState<TeamId>("inventory");
  const d = DEPTS.find((x) => x.id === id)!;
  const linked = d.jobs.map((s) => jobs.find((j) => j.slug === s)).filter(Boolean) as JobStatus[];

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Teams">
        {DEPTS.map((x) => (
          <button key={x.id} role="tab" aria-selected={id === x.id} onClick={() => setId(x.id)} className={`relative flex h-10 items-center gap-2 rounded-full border px-4 text-[14px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${id === x.id ? "border-fg text-white" : "border-hair bg-white text-fg hover:-translate-y-px hover:border-fg/30"}`}>
            {id === x.id && <motion.span layoutId="team-pill" transition={{ type: "spring", stiffness: 420, damping: 34 }} className="absolute inset-0 rounded-full bg-fg" />}
            <span className="relative flex items-center gap-2"><TeamDot team={x.id} /> {TEAM[x.id].name}</span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.25 }} className="mt-8">
          <p className="fig mb-3 text-fg-2">FIG 03 · {TEAM[id].name} team · Demo brand</p>
          <div className="ui-card spot overflow-hidden">
            <div className="flex flex-col gap-2 border-b border-hair p-5 sm:flex-row sm:items-end sm:justify-between sm:p-7">
              <h3 className="headline text-[28px] text-fg sm:text-[34px]">{d.line}</h3>
              <p className="flex items-center gap-1.5 text-[13px] text-fg-2"><span className="size-1.5 rounded-full bg-[#A86B00]" />{d.ask}</p>
            </div>
            <div className="grid md:grid-cols-4">
              {([["Reads", d.reads], ["Works out", d.understands], ["Does", d.does]] as const).map(([h, list], i) => (
                <div key={h} className="border-b border-hair p-5 md:border-b-0 md:border-r sm:p-6">
                  <p className="fig text-fg-2"><span style={{ color: TEAM[id].color }}>0{i + 1}</span>&nbsp;&nbsp;{h}</p>
                  <ul className="mt-3 space-y-2">{list.map((x) => <li key={x} className="text-[14.5px] leading-snug text-fg">{x}</li>)}</ul>
                </div>
              ))}
              <div className="bg-mist/70 p-5 sm:p-6">
                <p className="fig text-fg-2"><span style={{ color: TEAM[id].color }}>04</span>&nbsp;&nbsp;You get</p>
                <p className="mt-3 text-[16px] font-semibold leading-snug text-fg">{d.gets}</p>
              </div>
            </div>
            <div className="grid gap-6 border-t border-hair p-5 sm:p-7 lg:grid-cols-2">
              <div>
                <p className="fig text-fg-2">Today on the floor</p>
                <ol className="mt-3 space-y-2">
                  {d.thread.map(([t, x], i) => (
                    <li key={i} className="flex gap-3 text-[13.5px]"><span className="font-mono text-fg-2">{t}</span><span className="text-fg">{x.endsWith("✓") ? <>{x.slice(0, -1)}<Check aria-hidden className="ml-1 inline size-3.5 text-brand" strokeWidth={3} /></> : x}</span></li>
                  ))}
                </ol>
              </div>
              <div>
                <p className="fig text-fg-2">Jobs this team runs</p>
                {linked.length ? (
                  <ul className="mt-3 space-y-2">
                    {linked.map((j) => (
                      <li key={j.slug}><Link href={`/workflows#${j.slug}`} className="group flex items-center justify-between gap-3 rounded-[10px] border border-hair px-3 py-2 text-[14px] transition-colors hover:border-fg/25 hover:bg-mist/60"><span className="font-medium text-fg">{j.title}</span><span className="flex items-center gap-2"><StatusTag s={j.status} /><ArrowRight aria-hidden className="size-3.5 text-fg-2 transition-transform group-hover:translate-x-0.5" /></span></Link></li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 flex items-center gap-2 text-[14px] text-fg-2"><StatusTag s="soon" /> Comes after the first twelve jobs.</p>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
