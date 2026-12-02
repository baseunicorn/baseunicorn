"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { COUNTRIES } from "@/lib/catalog";
import { track } from "./analytics";

const SAMPLES = [
  { idea: "protein coffee", category: "supplements" },
  { idea: "ashwagandha sleep gummies", category: "wellness-ayurveda" },
  { idea: "millet cookies for kids", category: "food-beverage" },
  { idea: "fragrance-free sunscreen", category: "beauty" },
];

const ROWS = [
  { dept: "Strategy", agent: "market-researcher", out: "Customer, pains, risks" },
  { dept: "Brand", agent: "creative-director", out: "3 names · domain + TM check" },
  { dept: "Brand", agent: "creative-director", out: "Positioning + pitch" },
  { dept: "Product", agent: "formulation-scientist", out: "Spec & BOM draft" },
  { dept: "Finance", agent: "pricing-analyst", out: "Cost-to-MRP · CM2 by channel" },
  { dept: "Regulatory", agent: "compliance-officer", out: "Cited licence + label checklist" },
  { dept: "Sourcing", agent: "sourcing-manager", out: "CM, lab, packaging shortlist" },
  { dept: "Commerce", agent: "commerce-lead", out: "Channel plan" },
  { dept: "Leadership", agent: "brand-ceo", out: "30-day launch plan" },
];

const X = ({ onClick, label }: { onClick?: () => void; label: string }) => (
  <button type="button" onClick={onClick} aria-label={label} className="flex h-4 w-4 items-center justify-center text-ink/60 hover:text-ink">
    <svg viewBox="0 0 12 12" className="h-3 w-3" stroke="currentColor" strokeWidth="1.3" aria-hidden><path d="M2.5 2.5l7 7M9.5 2.5l-7 7" /></svg>
  </button>
);

export function HeroDemo() {
  const router = useRouter();
  const [path, setPath] = useState<"idea" | "brand">("idea");
  const [countryIdx, setCountryIdx] = useState(0);
  const [typed, setTyped] = useState("");
  const [input, setInput] = useState("");
  const [rows, setRows] = useState(0);
  const [busy, setBusy] = useState(false);
  const [user, setUser] = useState(false); // user took over: stop autoplay
  const sample = useRef(0);
  const country = COUNTRIES[countryIdx];

  // Autoplay: type a sample idea, then let departments report row by row.
  useEffect(() => {
    if (user) return;
    let cancelled = false;
    const timers: number[] = [];
    const run = () => {
      const s = SAMPLES[sample.current % SAMPLES.length].idea;
      setTyped("");
      setRows(0);
      [...s].forEach((_, i) => timers.push(window.setTimeout(() => !cancelled && setTyped(s.slice(0, i + 1)), 400 + i * 55)));
      const t0 = 400 + s.length * 55 + 500;
      ROWS.forEach((_, i) => timers.push(window.setTimeout(() => !cancelled && setRows(i + 1), t0 + i * 380)));
      timers.push(window.setTimeout(() => {
        sample.current++;
        if (!cancelled) run();
      }, t0 + ROWS.length * 380 + 2600));
    };
    run();
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [user]);

  async function go() {
    const idea = (input || typed).trim();
    if (path === "brand") return router.push("/start/brand");
    if (idea.length < 3) return router.push("/start/idea");
    setBusy(true);
    const s = SAMPLES.find((x) => x.idea === idea);
    const res = await fetch("/api/kits", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ path: "idea", idea, country: country.code, category: s?.category ?? "supplements" }) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) {
      setBusy(false);
      return router.push(`/start/idea`);
    }
    track("kit_started", { path: "idea", from: "hero" });
    router.push(`/kit/${j.id}`);
  }

  const shown = user ? input : typed;

  return (
    <div className="flex w-full flex-col gap-5 border border-white/20 bg-white/10 p-3 backdrop-blur-[10px]">
      <div className="flex flex-col gap-4 border border-white bg-white px-1 py-3 text-ink">
        <div className="flex min-h-24 flex-wrap content-start items-center gap-2 px-2">
          <span className="label text-xs text-black/70 opacity-60">Build</span>
          <span className="flex h-8 items-center bg-black/[0.06] p-1">
            <span className="flex h-6 items-center gap-1.5 bg-white pl-1.5 pr-1">
              <span aria-hidden className="grid h-3.5 w-3.5 place-items-center bg-blue text-[8px] text-white">▦</span>
              <span className="label text-xs">{path === "idea" ? "Brand kit" : "Brand audit"}</span>
            </span>
          </span>
          <span className="label text-xs text-black/70 opacity-60">for</span>
          <span className="flex h-8 flex-wrap items-center gap-1.5 bg-black/[0.06] py-1 pl-1 pr-2.5">
            {shown && !user && (
              <span className="flex h-6 items-center gap-1.5 bg-white pl-1.5 pr-1">
                <span className="label text-xs">{shown}</span>
                <X label="Clear" onClick={() => { setUser(true); setInput(""); setRows(0); }} />
              </span>
            )}
            <input
              aria-label="Your product idea"
              value={user ? input : ""}
              onFocus={() => { if (!user) { setUser(true); setInput(""); setRows(0); } }}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && go()}
              placeholder={user ? "e.g. protein coffee" : ""}
              className={`label h-6 bg-transparent text-xs outline-none placeholder:text-black/35 ${user ? "w-44 border-l border-ink/70 pl-1" : "w-2 border-l border-ink/70 animate-blink"}`}
            />
          </span>
          <span className="label text-xs text-black/70 opacity-60">in</span>
          <span className="flex h-8 items-center bg-black/[0.06] p-1">
            <button type="button" onClick={() => setCountryIdx((i) => (i + 1) % (COUNTRIES.length - 1))} className="flex h-6 items-center gap-1.5 bg-white pl-1.5 pr-1.5" aria-label="Change country">
              <span aria-hidden className="text-xs">{country.flag}</span>
              <span className="label text-xs">{country.name}</span>
              <svg viewBox="0 0 12 12" className="h-3 w-3 opacity-60" stroke="currentColor" fill="none" strokeWidth="1.3" aria-hidden><path d="M3 4.5l3 3 3-3" /></svg>
            </button>
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 px-2">
          <div role="group" aria-label="Path" className="flex flex-wrap items-center gap-2">
            {(["idea", "brand"] as const).map((p) => (
              <button key={p} type="button" aria-pressed={path === p} onClick={() => setPath(p)} className={`h-9 border px-3 label text-xs transition-colors ${path === p ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:bg-paper-2"}`}>
                #{p === "idea" ? "I have an idea" : "I have a brand"}
              </button>
            ))}
          </div>
          <div className="flex items-center">
            <span className="hidden size-9 items-center justify-center sm:flex"><X label="Reset" onClick={() => { setUser(true); setInput(""); setRows(0); }} /></span>
            <button type="button" onClick={go} disabled={busy} aria-label="Generate brand kit" className="flex size-9 items-center justify-center bg-ink text-white transition-transform active:scale-95 disabled:opacity-60">
              {busy ? <span className="h-3 w-3 animate-spin border-2 border-white border-t-transparent" /> : <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="M10 15.5v-11M5.5 9 10 4.5 14.5 9" /></svg>}
            </button>
          </div>
        </div>
      </div>

      <div className="px-1">
        <p className="label text-sm text-white/60">Departments reporting <span className="text-white">{rows}</span><span className="text-white/40">/{ROWS.length}</span></p>
        <div className="mt-3 overflow-x-auto no-scrollbar">
          <div className="min-w-[560px] border border-white/20">
            <div className="grid grid-cols-[36px_110px_170px_1fr_64px] border-b border-white/20 bg-white/10 label text-xs text-white/70">
              {["#", "Department", "Agent", "Delivers", ""].map((h) => <div key={h} className="px-3 py-2.5 border-r border-white/15 last:border-r-0">{h}</div>)}
            </div>
            {ROWS.slice(0, 7).map((r, i) => (
              <div key={i} className="grid grid-cols-[36px_110px_170px_1fr_64px] border-b border-white/10 last:border-b-0 label text-xs text-white h-9 items-center">
                <div className="px-3 text-white/50">{i + 1}</div>
                <div className={`px-3 truncate transition-opacity duration-300 ${rows > i ? "opacity-100" : "opacity-0"}`}>{r.dept}</div>
                <div className={`px-3 truncate transition-opacity duration-300 ${rows > i ? "opacity-100" : "opacity-0"}`}>{r.agent}</div>
                <div className={`px-3 truncate transition-opacity duration-300 ${rows > i ? "opacity-100" : "opacity-0"}`}>{r.out}</div>
                <div className={`px-3 transition-opacity duration-300 ${rows > i ? "opacity-100" : "opacity-0"}`}><span className="bg-white px-1.5 py-0.5 text-[10px] text-ink">done</span></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
