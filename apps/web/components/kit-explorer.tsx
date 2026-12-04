"use client";
import Link from "next/link";
import { useState } from "react";
import { Nubs } from "./highlight";
import { MoneyBar, moneyParts, type MoneyRow } from "./money-bar";
import { StatusTag } from "./status";

type Channel = MoneyRow & { cm2Pct: number };

/** One line of a brand's day: a routine or an event, the agent that did it, and its autonomy level. */
export type OpsRow = { at: string; team: string; agent: string; what: string; mode: "ask" | "notify" | "auto"; amount?: number };

export type ExplorerKit = {
  idea: string;
  category: string;
  name: string;
  pack: string;
  unit: string;
  rules: number;
  regulator: string;
  regulatorWhat: string;
  take: string;
  href: string;
  mrp: number;
  landed: number;
  taxName: string;
  batchUnits: number;
  batchSpend: number;
  channels: Channel[];
  ops: OpsRow[];
};

// 12×14 pixel packs: # white outline/body, + mint fill, . empty
const PACKS: Record<string, string[]> = {
  tub: ["............", "..########..", ".##########.", ".#++++++++#.", ".##########.", ".#++++++++#.", ".#+######+#.", ".#+#....#+#.", ".#+######+#.", ".#++++++++#.", ".#++++++++#.", ".#++++++++#.", ".##########.", "............"],
  box: ["............", ".##########.", ".#++++++++#.", ".#+######+#.", ".#+#.##.#+#.", ".#+#....#+#.", ".#+######+#.", ".#++++++++#.", ".#+##++##+#.", ".#++++++++#.", ".#++++++++#.", ".#++++++++#.", ".##########.", "............"],
  tube: ["....####....", "....####....", "...######...", "..########..", "..#++++++#..", "..#+####+#..", "..#+#..#+#..", "..#+####+#..", "..#++++++#..", "..#++++++#..", "..#++++++#..", "..#++++++#..", "..########..", "...######..."],
  jar: ["............", "...######...", "...######...", "..########..", ".##########.", ".#++++++++#.", ".#+######+#.", ".#+#....#+#.", ".#+######+#.", ".#++++++++#.", ".#++++++++#.", ".#++++++++#.", ".##########.", "............"],
};

function Pack({ kind, className = "h-24 w-[82px]", ink = false }: { kind: string; className?: string; ink?: boolean }) {
  return (
    <svg viewBox="0 0 12 14" className={className} shapeRendering="crispEdges" aria-hidden>
      {(PACKS[kind] ?? PACKS.tub).flatMap((row, y) =>
        [...row].map((c, x) => (c === "." ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={c === "#" ? (ink ? "#010101" : "#ffffff") : ink ? "#00774b" : "rgba(170,255,210,0.55)"} />)),
      )}
    </svg>
  );
}

/** Plain names for the four channel types a founder would recognise. */
const plain = (c: Channel) => ({ d2c: "Your website", marketplace: c.channel, quick: c.channel, retail: "Shops" })[c.key] ?? c.channel;
const how = (c: Channel) =>
  ({ d2c: "You sell direct and ship it yourself", marketplace: "The marketplace takes a fee per order", quick: "The app stocks you and delivers in minutes", retail: "A distributor puts you on shop shelves" })[c.key] ?? "";
const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
/** Money kept per pack: a loss only when it rounds to at least ₹1. */
const kept = (n: number) => (Math.round(n) < 0 ? `−${inr(-n)}` : inr(Math.max(0, n)));
const lakh = (n: number) => (n >= 100000 ? `₹${(n / 100000).toFixed(1).replace(/\.0$/, "")}L` : inr(n));

const MODE: Record<OpsRow["mode"], { label: string; cls: string; what: string }> = {
  ask: { label: "Needs your OK", cls: "border-ink bg-ink text-white", what: "Spends money, changes a price or speaks for you: waits for your yes" },
  notify: { label: "Tells you", cls: "border-blue text-blue", what: "Done, and you're told. You can undo or tighten it" },
  auto: { label: "Runs itself", cls: "border-line text-ink/50", what: "Routine work that changes nothing outside" },
};

export function KitExplorer({ kits }: { kits: ExplorerKit[] }) {
  const [i, setI] = useState(0);
  const [tab, setTab] = useState<"launch" | "run">("launch");
  const k = kits[i];
  const best = [...k.channels].sort((a, b) => b.cm2 - a.cm2)[0];
  const [ch, setCh] = useState<string>(best.key);
  const c = k.channels.find((x) => x.key === ch) ?? best;

  const pick = (n: number) => {
    setI(n);
    setCh([...kits[n].channels].sort((a, z) => z.cm2 - a.cm2)[0].key);
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
      {/* Brand picker */}
      <div>
        <p className="label mb-3 text-xs uppercase text-ink/50">Pick a brand</p>
        <ul role="tablist" aria-label="Sample brands" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar sm:mx-0 sm:px-0 lg:flex-col">
          {kits.map((s, n) => {
            const on = n === i;
            return (
              <li key={s.name} className="shrink-0">
                <button
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => pick(n)}
                  className={`flex w-[210px] items-center gap-3 border p-2.5 text-left transition-colors lg:w-full ${on ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-ink"}`}
                >
                  <span className={`flex size-14 shrink-0 items-center justify-center ${on ? "bg-blue" : "bg-paper-2"}`}>
                    <Pack kind={s.pack} className="h-11 w-10" ink={!on} />
                  </span>
                  <span className="min-w-0">
                    <span className="display block text-lg leading-none">{s.name}</span>
                    <span className={`mt-1.5 block truncate text-xs ${on ? "text-white/70" : "text-ink/60"}`}>{s.idea}</span>
                    <span className={`label mt-1 block text-[11px] ${on ? "text-white/50" : "text-ink/40"}`}>{inr(s.mrp)} · {s.regulator}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Brand panel */}
      <div key={k.name} className="animate-rise min-w-0 border border-ink bg-white">
        <div className="relative isolate flex items-center gap-5 overflow-hidden bg-blue p-5 text-white sm:p-6">
          <div aria-hidden className="absolute inset-0 -z-10 opacity-40 [background-image:radial-gradient(rgba(255,255,255,.35)_1px,transparent_1.2px)] [background-size:8px_8px]" />
          <div className="relative flex size-[88px] shrink-0 items-center justify-center border border-white/30 bg-blue-card">
            <Nubs tone="light" size={5} />
            <Pack kind={k.pack} className="h-[72px] w-[62px]" />
          </div>
          <div className="min-w-0">
            <p className="display text-[32px] leading-none sm:text-[40px]">{k.name}</p>
            <p className="mt-2 text-sm text-white/80">{k.idea}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[`MRP ${inr(k.mrp)}`, k.regulator, `${k.rules} rules`].map((x) => (
                <span key={x} className="border border-white/30 bg-white/10 px-2 py-0.5 label text-[11px]">{x}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Stage tabs: the operating model in two steps */}
        <div role="tablist" aria-label="Stage" className="grid grid-cols-2 border-b border-ink">
          {([["launch", "1 · Launch it", "live"], ["run", "2 · Run it", "early"]] as const).map(([id, label, s]) => {
            const on = tab === id;
            return (
              <button key={id} type="button" role="tab" aria-selected={on} onClick={() => setTab(id)} className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-left transition-colors sm:px-6 ${on ? "bg-paper-2" : "bg-white hover:bg-paper-2/60"} ${id === "run" ? "border-l border-ink" : ""}`}>
                <span className={`display text-[17px] ${on ? "text-ink" : "text-ink/50"}`}>{label}</span>
                <StatusTag s={s} className={on ? "" : "opacity-60"} />
              </button>
            );
          })}
        </div>

        {tab === "launch" ? <Launch k={k} c={c} best={best} setCh={setCh} /> : <Run k={k} />}
      </div>
    </div>
  );
}

function Launch({ k, c, best, setCh }: { k: ExplorerKit; c: Channel; best: Channel; setCh: (s: string) => void }) {
  const max = Math.max(...k.channels.map((x) => Math.abs(x.cm2)), 1);
  const parts = moneyParts(k.mrp, c, k.taxName);
  return (
    <div className="space-y-8 p-5 sm:p-6">
      <dl className="grid grid-cols-3 border border-line">
        {([
          ["Cost to make", inr(k.landed), "Product, pack and freight to you. Replace with real factory quotes later."],
          ["First order", `${k.batchUnits.toLocaleString("en-IN")} ${k.unit}`, `About ${inr(k.batchSpend)}, leaving the rest of your budget for launch.`],
          ["Rules to follow", `${k.rules}`, k.regulatorWhat],
        ] as const).map(([l, v, note], n) => (
          <div key={l} title={note} className={`p-3 sm:p-4 ${n ? "border-l border-line" : ""}`}>
            <dt className="label text-[11px] uppercase text-ink/50">{l}</dt>
            <dd className="display mt-2 text-[17px] leading-tight text-ink sm:text-[22px] xl:text-[24px]">{v}</dd>
          </div>
        ))}
      </dl>

      <section>
        <div className="flex items-baseline justify-between gap-3">
          <p className="label text-xs uppercase text-ink/50">You keep, per pack sold</p>
          <p className="label text-[11px] text-ink/40">tap a channel</p>
        </div>
        <div role="radiogroup" aria-label="Sales channel" className="mt-3 space-y-1.5">
          {k.channels.map((x) => {
            const on = x.key === c.key;
            const w = (Math.abs(x.cm2) / max) * 100;
            const tone = Math.round(x.cm2) < 0 ? "bg-rose" : x.cm2Pct < 10 ? "bg-amber" : "bg-blue";
            return (
              <button key={x.key} type="button" role="radio" aria-checked={on} onClick={() => setCh(x.key)} className={`grid w-full grid-cols-[96px_minmax(0,1fr)_64px] items-center gap-3 border px-3 py-2 text-left transition-colors sm:grid-cols-[130px_minmax(0,1fr)_72px] ${on ? "border-ink bg-paper-2" : "border-transparent hover:border-line"}`}>
                <span className="truncate text-sm font-semibold text-ink">{plain(x)}</span>
                <span className="relative h-5 bg-ink/[0.04]">
                  <span className={`absolute inset-y-0 left-0 ${tone} transition-[width] duration-500`} style={{ width: `${Math.max(w, 2)}%` }} />
                  {x.key === best.key && <span className="absolute right-1 top-1/2 -translate-y-1/2 bg-white px-1 label text-[10px] leading-4 text-blue">BEST</span>}
                </span>
                <span className={`label text-right text-sm ${Math.round(x.cm2) < 0 ? "text-rose" : "text-ink"}`}>{kept(x.cm2)}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <p className="label text-xs uppercase text-ink/50">Where {inr(k.mrp)} goes · {plain(c)}</p>
        <p className="mt-1 text-xs text-ink/50">{how(c)}</p>
        <div className="mt-3"><MoneyBar mrp={k.mrp} row={c} fmt={inr} taxName={k.taxName} legend={false} /></div>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {parts.filter((p) => p.v > 0 || p.k === "keep").map((p) => (
            <li key={p.k} title={p.what} className={`flex items-center gap-1.5 border px-2 py-1 text-xs ${p.k === "keep" ? "border-ink font-semibold text-ink" : "border-line text-ink/70"}`}>
              <span aria-hidden className="size-2.5 border border-ink/20" style={{ background: p.c }} />
              {p.label}
              <span className="label">{p.k === "keep" ? kept(p.v) : inr(Math.max(0, p.v))}</span>
            </li>
          ))}
        </ul>
      </section>

      <p className="flex gap-3 border-l-4 border-blue bg-paper-2 px-4 py-3 text-sm leading-[1.5] text-ink text-pretty">
        <span className="label shrink-0 text-xs uppercase text-ink/50">Our take</span>
        {k.take}
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <a href={k.href} className="btn btn-ink">Open the full {k.name} kit →</a>
        <Link href="/start/idea" className="btn btn-ghost">Make one for my idea</Link>
      </div>
    </div>
  );
}

function Run({ k }: { k: ExplorerKit }) {
  const teams = [...new Set(k.ops.map((o) => o.team))];
  const waiting = k.ops.filter((o) => o.mode === "ask");
  return (
    <div className="space-y-7 p-5 sm:p-6">
      <div className="grid grid-cols-3 border border-line">
        {([
          ["Teams on", `${teams.length}`],
          ["Done today", `${k.ops.length - waiting.length}`],
          ["Waiting for you", `${waiting.length}`],
        ] as const).map(([l, v], n) => (
          <div key={l} className={`p-3 sm:p-4 ${n ? "border-l border-line" : ""} ${n === 2 ? "bg-ink text-white" : ""}`}>
            <p className={`label text-[11px] uppercase ${n === 2 ? "text-white/60" : "text-ink/50"}`}>{l}</p>
            <p className="display mt-2 text-[26px] leading-none">{v}</p>
          </div>
        ))}
      </div>

      <section>
        <p className="label text-xs uppercase text-ink/50">A day at {k.name}</p>
        <ol className="relative mt-4 space-y-2.5 before:absolute before:bottom-3 before:left-[44px] before:top-3 before:w-px before:bg-line sm:before:left-[52px]">
          {k.ops.map((o) => {
            const m = MODE[o.mode];
            return (
              <li key={o.at + o.agent} className="relative grid grid-cols-[44px_minmax(0,1fr)] items-start gap-3 sm:grid-cols-[52px_minmax(0,1fr)]">
                <span className="label pt-2.5 text-xs text-ink/50">{o.at}</span>
                <div className={`relative ml-2 flex flex-col gap-2 border bg-white p-3 sm:flex-row sm:items-center sm:justify-between ${o.mode === "ask" ? "border-ink" : "border-line"}`}>
                  <span aria-hidden className={`absolute -left-[13px] top-3.5 size-2.5 border ${o.mode === "ask" ? "border-ink bg-ink" : o.mode === "notify" ? "border-blue bg-blue" : "border-ink/30 bg-white"}`} />
                  <div className="min-w-0">
                    <p className="label text-[11px] text-ink/50">{o.team} · {o.agent}</p>
                    <p className="mt-1 text-sm leading-snug text-ink">{o.what}</p>
                  </div>
                  <span title={m.what} className={`inline-flex shrink-0 items-center gap-1.5 self-start border px-2 py-1 label text-[11px] sm:self-center ${m.cls}`}>
                    {m.label}{o.amount ? ` · ${lakh(o.amount)}` : ""}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="border border-line bg-paper-2 p-4">
        <p className="label text-xs uppercase text-ink/50">You set how much each team may do alone</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-3">
          {(["ask", "notify", "auto"] as const).map((id) => (
            <li key={id} className="flex flex-col gap-1.5">
              <span className={`w-fit border px-2 py-1 label text-[11px] ${MODE[id].cls}`}>{MODE[id].label}</span>
              <span className="text-xs leading-[1.45] text-ink/60">{MODE[id].what}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <Link href="/start/brand" className="btn btn-ink">Get early access →</Link>
        <span className="text-xs text-ink/50">An illustration of a normal day. Quantities come from the {k.name} kit.</span>
      </div>
    </div>
  );
}
