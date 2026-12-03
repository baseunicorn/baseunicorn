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
  <button type="button" onClick={onClick} aria-label={label} className="flex h-4 w-4 items-center justify-center text-white/45 hover:text-white">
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
    <div className="relative">
      <div aria-hidden className="absolute -inset-px -z-10 rounded-[20px] bg-[linear-gradient(160deg,rgba(139,123,255,0.7),rgba(62,230,255,0.25)_45%,rgba(255,255,255,0.04)_80%)] blur-[1px]" />
      <div aria-hidden className="absolute -inset-10 -z-20 rounded-full bg-[radial-gradient(closest-side,rgba(139,123,255,0.25),transparent)] blur-2xl" />
      <div className="flex w-full flex-col gap-5 rounded-[19px] bg-void-2/90 p-3 backdrop-blur-xl">
        {/* window chrome */}
        <div className="flex items-center justify-between px-2 pt-1">
          <div className="flex gap-1.5" aria-hidden>
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" /><span className="h-2.5 w-2.5 rounded-full bg-white/15" /><span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          </div>
          <span className="label text-[11px] text-white/35">board · live</span>
          <span className="flex items-center gap-1.5 label text-[11px] text-accent-2"><span className="h-1.5 w-1.5 rounded-full bg-accent-2 shadow-[0_0_8px_#3ee6ff] [animation:pulse-dot_1.6s_ease-in-out_infinite]" />running</span>
        </div>

        <div className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/[0.03] px-1 py-3 text-white">
          <div className="flex min-h-20 flex-wrap content-start items-center gap-2 px-3">
            <span className="label text-xs text-white/40">Build</span>
            <span className="flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.06] px-2.5">
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-accent" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><rect x="2" y="2" width="12" height="12" rx="3" /><path d="M5 8h6M8 5v6" /></svg>
              <span className="label text-xs">{path === "idea" ? "Brand kit" : "Brand audit"}</span>
            </span>
            <span className="label text-xs text-white/40">for</span>
            <span className="flex h-8 flex-wrap items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.06] py-1 pl-2.5 pr-2">
              {shown && !user && (
                <span className="flex items-center gap-1.5">
                  <span className="label text-xs text-white">{shown}</span>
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
                className={`label h-6 bg-transparent text-xs text-white outline-none placeholder:text-white/30 ${user ? "w-44 border-l border-accent-2 pl-1" : "w-2 border-l border-accent-2 animate-blink"}`}
              />
            </span>
            <span className="label text-xs text-white/40">in</span>
            <button type="button" onClick={() => setCountryIdx((i) => (i + 1) % (COUNTRIES.length - 1))} className="flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.06] px-2.5 transition-colors hover:border-white/25" aria-label="Change country">
              <span aria-hidden className="text-xs">{country.flag}</span>
              <span className="label text-xs">{country.name}</span>
              <svg viewBox="0 0 12 12" className="h-3 w-3 opacity-60" stroke="currentColor" fill="none" strokeWidth="1.3" aria-hidden><path d="M3 4.5l3 3 3-3" /></svg>
            </button>
          </div>
          <div className="flex items-center justify-between gap-3 px-3">
            <div role="group" aria-label="Path" className="flex items-center rounded-lg border border-white/10 bg-white/[0.03] p-0.5">
              {(["idea", "brand"] as const).map((p) => (
                <button key={p} type="button" aria-pressed={path === p} onClick={() => setPath(p)} className={`h-8 rounded-md px-3 text-xs font-semibold transition-all ${path === p ? "bg-white text-void shadow-[0_0_20px_-4px_rgba(139,123,255,0.8)]" : "text-white/55 hover:text-white"}`}>
                  {p === "idea" ? "I have an idea" : "I have a brand"}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1">
              <span className="hidden size-9 items-center justify-center sm:flex"><X label="Reset" onClick={() => { setUser(true); setInput(""); setRows(0); }} /></span>
              <button type="button" onClick={go} disabled={busy} aria-label="Generate brand kit" className="btn-signal flex size-9 items-center justify-center rounded-lg text-white transition-transform active:scale-95 disabled:opacity-60">
                {busy ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="M10 15.5v-11M5.5 9 10 4.5 14.5 9" /></svg>}
              </button>
            </div>
          </div>
        </div>

        <div className="px-1 pb-1">
          <div className="flex items-center justify-between px-1">
            <p className="label text-xs text-white/45">Departments reporting</p>
            <p className="label text-xs text-white/45"><span className="text-white">{rows}</span>/{ROWS.length}</p>
          </div>
          <div className="mt-2 h-px overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-gradient-to-r from-accent to-accent-2 shadow-[0_0_12px_#3ee6ff] transition-[width] duration-500 ease-out" style={{ width: `${(rows / ROWS.length) * 100}%` }} />
          </div>
          <div className="mt-3 overflow-x-auto no-scrollbar">
            <ul className="min-w-[520px]">
              {ROWS.slice(0, 7).map((r, i) => {
                const on = rows > i;
                return (
                  <li key={i} className={`grid h-9 grid-cols-[28px_100px_170px_1fr_20px] items-center rounded-lg px-2 label text-xs transition-all duration-500 ${on ? "opacity-100" : "opacity-25"} ${rows === i + 1 ? "bg-accent/10" : ""}`}>
                    <span className="text-white/35">{String(i + 1).padStart(2, "0")}</span>
                    <span className="truncate text-white/60">{r.dept}</span>
                    <span className="truncate text-accent">{r.agent}</span>
                    <span className="truncate text-white/85">{on ? r.out : "…"}</span>
                    <span className="flex justify-end">
                      {on ? (
                        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-accent-2" fill="none" stroke="currentColor" strokeWidth="2" aria-label="done"><path d="M3.5 8.5l3 3 6-7" /></svg>
                      ) : (
                        <span className="h-1.5 w-1.5 rounded-full bg-white/20" />
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
