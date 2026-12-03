"use client";
import Link from "next/link";
import { useState } from "react";
import { Nubs } from "./highlight";
import { MoneyBar, type MoneyRow } from "./money-bar";

type Channel = MoneyRow & { cm2Pct: number };
export type ExplorerKit = {
  idea: string;
  category: string;
  name: string;
  pack: string;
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
  ({ d2c: "You sell direct and ship it yourself", marketplace: "You list on the marketplace; it takes a fee per order", quick: "The app stocks you and delivers in minutes", retail: "A distributor puts you on shop shelves" })[c.key] ?? "";
const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

export function KitExplorer({ kits }: { kits: ExplorerKit[] }) {
  const [i, setI] = useState(0);
  const k = kits[i];
  const best = [...k.channels].sort((a, b) => b.cm2 - a.cm2)[0];
  const [ch, setCh] = useState<string>(best.key);
  const c = k.channels.find((x) => x.key === ch) ?? best;

  const pick = (n: number) => {
    setI(n);
    const b = [...kits[n].channels].sort((a, z) => z.cm2 - a.cm2)[0];
    setCh(b.key);
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
      {/* Product picker */}
      <div>
        <p className="label mb-3 text-xs uppercase text-ink/50">1 · Pick a product idea</p>
        <ul role="tablist" aria-label="Sample product ideas" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar sm:mx-0 sm:px-0 lg:flex-col">
          {kits.map((s, n) => {
            const on = n === i;
            return (
              <li key={s.name} className="shrink-0">
                <button
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => pick(n)}
                  className={`flex w-[230px] items-center gap-3 border p-2.5 text-left transition-colors lg:w-full ${on ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-ink"}`}
                >
                  <span className={`flex size-14 shrink-0 items-center justify-center ${on ? "bg-blue" : "bg-paper-2"}`}>
                    <Pack kind={s.pack} className="h-11 w-10" ink={!on} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold leading-snug">{s.idea}</span>
                    <span className={`label mt-1 block text-xs ${on ? "text-white/60" : "text-ink/50"}`}>sells at {inr(s.mrp)}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 hidden text-sm leading-[1.6] text-ink/60 lg:block">
          These are real outputs from the free kit, with no AI and no edits. Every number comes from the same calculator your own kit uses.
        </p>
      </div>

      {/* Kit panel */}
      <div key={k.name} className="animate-rise border border-ink bg-white">
        <div className="relative isolate grid gap-5 overflow-hidden bg-blue p-5 text-white sm:grid-cols-[auto_1fr] sm:items-center sm:p-7">
          <div aria-hidden className="absolute inset-0 -z-10 opacity-40 [background-image:radial-gradient(rgba(255,255,255,.35)_1px,transparent_1.2px)] [background-size:8px_8px]" />
          <div className="relative flex size-[104px] items-center justify-center border border-white/30 bg-blue-card">
            <Nubs tone="light" size={5} />
            <Pack kind={k.pack} />
          </div>
          <div>
            <p className="label text-xs uppercase text-white/60">The idea</p>
            <p className="mt-1 text-lg leading-snug">{k.idea}</p>
            <p className="label mt-4 text-xs uppercase text-white/60">Brand name we&apos;d suggest</p>
            <p className="display mt-1 text-[36px] leading-none">{k.name}</p>
          </div>
        </div>

        <div className="space-y-8 p-5 sm:p-7">
          {/* Money */}
          <section>
            <p className="label text-xs uppercase text-ink/50">2 · Pick where you sell it</p>
            <div role="radiogroup" aria-label="Sales channel" className="mt-5 grid grid-cols-2 gap-x-2 gap-y-4 md:grid-cols-4">
              {k.channels.map((x) => {
                const on = x.key === c.key;
                const isBest = x.key === best.key;
                return (
                  <button
                    key={x.key}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setCh(x.key)}
                    className={`relative flex flex-col items-start border p-3 text-left transition-colors ${on ? "border-ink bg-paper-2" : "border-line hover:border-ink"}`}
                  >
                    {isBest && <span className="absolute -top-2.5 right-2 bg-blue px-1.5 py-0.5 label text-[10px] leading-none text-white">most per pack</span>}
                    <span className="text-sm font-semibold text-ink">{plain(x)}</span>
                    <span className={`label mt-2 text-lg leading-none ${x.cm2 < 0 ? "text-rose" : x.cm2Pct < 10 ? "text-amber" : "text-blue"}`}>
                      {x.cm2 < 0 ? `−${inr(-x.cm2)}` : inr(x.cm2)}
                    </span>
                    <span className="mt-1 text-xs text-ink/50">kept per pack</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-6">
              <p className="text-[15px] leading-[1.6] text-ink text-pretty">
                <b>{plain(c)}:</b> {how(c)}. Of every <b>{inr(k.mrp)}</b> pack sold,{" "}
                {c.cm2 < 0 ? (
                  <>you <b className="text-rose">lose {inr(-c.cm2)}</b> once everyone is paid.</>
                ) : (
                  <>you keep <b className="text-blue">{inr(c.cm2)}</b> once everyone is paid.</>
                )}
              </p>
              <div className="mt-4">
                <MoneyBar mrp={k.mrp} row={c} fmt={inr} taxName={k.taxName} />
              </div>
            </div>
          </section>

          {/* Facts */}
          <section>
            <p className="label text-xs uppercase text-ink/50">3 · What else the kit tells you</p>
            <dl className="mt-3 grid gap-3 sm:grid-cols-3">
              <Fact k="Cost to make one" v={inr(k.landed)} note="Product, pack and freight to you. Replace with real factory quotes later." />
              <Fact k="Your first order" v={`~${k.batchUnits.toLocaleString("en-IN")} packs`} note={`About ${inr(k.batchSpend)}, leaving the rest of your budget for launch.`} />
              <Fact k="Rules to follow" v={`${k.rules} rules · ${k.regulator}`} note={k.regulatorWhat} />
            </dl>
          </section>

          <section className="border-l-4 border-blue bg-paper-2 px-5 py-4">
            <p className="label text-xs uppercase text-ink/50">Our take</p>
            <p className="mt-1 text-[15px] leading-[1.6] text-ink text-pretty">{k.take}</p>
          </section>

          <div className="flex flex-wrap items-center gap-3">
            <a href={k.href} className="btn btn-ink">See the full {k.name} kit →</a>
            <Link href="/start/idea" className="btn btn-ghost">Make one for my idea</Link>
            <span className="text-xs text-ink/50">The full kit adds names with domain checks, a label checklist, suppliers and a 30-day plan.</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Fact({ k, v, note }: { k: string; v: string; note: string }) {
  return (
    <div className="border border-line p-4">
      <dt className="text-xs text-ink/50">{k}</dt>
      <dd className="display mt-2 text-[22px] leading-tight text-ink">{v}</dd>
      <dd className="mt-2 text-xs leading-[1.5] text-ink/60">{note}</dd>
    </div>
  );
}
