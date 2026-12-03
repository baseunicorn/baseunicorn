import { Nubs } from "./highlight";

/**
 * Four sample brand kits. Every number below is the BaseUnicorn engine's own output for that idea
 * (generateKit with useAI:false, skipNetwork:true, country IN), not marketing copy. Re-run the engine
 * and update these if the costing model changes. Each card links to the live kit page for the same input.
 */
type Sample = {
  idea: string;
  category: string;
  name: string;
  pack: keyof typeof PACKS;
  mrp: number;
  landed: number;
  cm2: { d2c: number; marketplace: number; quick: number; retail: number };
  batch: number;
  rules: number;
  regulator: string;
  insight: string;
};

const SAMPLES: Sample[] = [
  { idea: "Protein coffee for gym-goers", category: "supplements", name: "Protora", pack: "tub", mrp: 999, landed: 206, cm2: { d2c: 35, marketplace: 35, quick: 33, retail: 43 }, batch: 971, rules: 22, regulator: "FSSAI", insight: "Margins hold on every channel. Lead with D2C, add retail once velocity is proven." },
  { idea: "Millet cookies for kids' tiffin", category: "food-beverage", name: "Millio", pack: "box", mrp: 299, landed: 108, cm2: { d2c: 3, marketplace: 0, quick: 19, retail: 30 }, batch: 1855, rules: 21, regulator: "FSSAI", insight: "At ₹299, D2C barely breaks even. Quick commerce and modern trade carry this brand." },
  { idea: "Fragrance-free sunscreen for oily skin", category: "beauty", name: "Fragio", pack: "tube", mrp: 699, landed: 173, cm2: { d2c: 26, marketplace: 26, quick: 28, retail: 39 }, batch: 1157, rules: 8, regulator: "CDSCO", insight: "Cosmetics licensing, not food. Quick commerce out-earns your own store." },
  { idea: "Ashwagandha sleep gummies", category: "wellness-ayurveda", name: "Ashwora", pack: "jar", mrp: 549, landed: 130, cm2: { d2c: 29, marketplace: 29, quick: 33, retail: 43 }, batch: 1537, rules: 22, regulator: "AYUSH", insight: "Decide AYUSH or FSSAI first: it changes the label, the claims and the maker." },
];

// 12×14 pixel packs: # white outline/body, + mint fill, . empty
const PACKS = {
  tub: ["............", "..########..", ".##########.", ".#++++++++#.", ".##########.", ".#++++++++#.", ".#+######+#.", ".#+#....#+#.", ".#+######+#.", ".#++++++++#.", ".#++++++++#.", ".#++++++++#.", ".##########.", "............"],
  box: ["............", ".##########.", ".#++++++++#.", ".#+######+#.", ".#+#.##.#+#.", ".#+#....#+#.", ".#+######+#.", ".#++++++++#.", ".#+##++##+#.", ".#++++++++#.", ".#++++++++#.", ".#++++++++#.", ".##########.", "............"],
  tube: ["....####....", "....####....", "...######...", "..########..", "..#++++++#..", "..#+####+#..", "..#+#..#+#..", "..#+####+#..", "..#++++++#..", "..#++++++#..", "..#++++++#..", "..#++++++#..", "..########..", "...######..."],
  jar: ["............", "...######...", "...######...", "..########..", ".##########.", ".#++++++++#.", ".#+######+#.", ".#+#....#+#.", ".#+######+#.", ".#++++++++#.", ".#++++++++#.", ".#++++++++#.", ".##########.", "............"],
};

function Pack({ kind }: { kind: keyof typeof PACKS }) {
  return (
    <svg viewBox="0 0 12 14" className="h-24 w-[82px]" shapeRendering="crispEdges" aria-hidden>
      {PACKS[kind].flatMap((row, y) => [...row].map((c, x) => (c === "." ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={c === "#" ? "#ffffff" : "rgba(170,255,210,0.55)"} />)))}
    </svg>
  );
}

const CHANNEL: Record<keyof Sample["cm2"], string> = { d2c: "D2C store", marketplace: "Marketplace", quick: "Quick commerce", retail: "Retail" };
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const kitHref = (s: Sample) => `/kit/s_${Buffer.from(JSON.stringify({ path: "idea", idea: s.idea, country: "IN", category: s.category })).toString("base64url")}`;

export function SampleKits() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {SAMPLES.map((s) => {
        const best = (Object.entries(s.cm2) as [keyof Sample["cm2"], number][]).sort((a, b) => b[1] - a[1])[0];
        return (
          <li key={s.name} className="hatch-card">
            <a href={kitHref(s)} className="hatch-face flex h-full flex-col border border-line bg-white">
              <div className="relative m-3 flex h-[168px] items-center justify-center overflow-hidden bg-blue">
                <div aria-hidden className="absolute inset-0 opacity-40 [background-image:radial-gradient(rgba(255,255,255,.35)_1px,transparent_1.2px)] [background-size:8px_8px]" />
                <Nubs tone="light" size={5} />
                <Pack kind={s.pack} />
                <span className="absolute bottom-2 left-3 label text-[11px] text-white/70">MRP {inr(s.mrp)}</span>
              </div>
              <div className="flex flex-1 flex-col px-5 pb-5 pt-2">
                <p className="display text-[28px] leading-none text-ink">{s.name}</p>
                <p className="mt-2 text-sm text-ink/60">{s.idea}</p>
                <dl className="mt-5 label text-[13px]">
                  {[
                    ["Landed cost", `${inr(s.landed)} / unit`],
                    ["Best channel", `${CHANNEL[best[0]]} · ${best[1]}% CM2`],
                    ["D2C margin", `${s.cm2.d2c}% CM2`],
                    ["First batch", `~${s.batch.toLocaleString("en-IN")} units`],
                    ["Compliance", `${s.rules} cited rules · ${s.regulator}`],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-3 border-b border-dashed border-line py-2">
                      <dt className="text-ink/50">{k}</dt>
                      <dd className={`text-right ${k === "D2C margin" && s.cm2.d2c < 10 ? "text-rose" : "text-ink"}`}>{v}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-4 text-[13px] leading-[1.55] text-ink/70 text-pretty">{s.insight}</p>
                <span className="mt-auto flex items-center gap-1.5 pt-5 text-sm font-semibold text-ink">
                  Open the full kit
                  <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><path d="M5 11l6-6M6 5h5v5" /></svg>
                </span>
              </div>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
