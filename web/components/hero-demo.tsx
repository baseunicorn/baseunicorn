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
  <button type="button" onClick={onClick} aria-label={label} className="flex h-5 w-5 items-center justify-center rounded text-muted transition-colors hover:bg-paper-3 hover:text-ink">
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
    <div className="relative rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(20,19,15,0.04),0_30px_60px_-36px_rgba(20,19,15,0.35)]">
      {/* title bar */}
      <div className="flex h-11 items-center justify-between border-b border-line px-4">
        <div className="flex items-center gap-2 label text-[12px] text-ink-2">
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-muted" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><path d="M4 1.5h5.5L13 5v9.5H4z" /><path d="M9.5 1.5V5H13" /></svg>
          board / {path === "idea" ? "brand-kit" : "brand-audit"}.md
        </div>
        <span className="flex items-center gap-1.5 label text-[11px] text-accent-2">
          <span className="h-1.5 w-1.5 rounded-full bg-accent-2 [animation:pulse-dot_1.8s_ease-in-out_infinite]" />
          {rows >= ROWS.length ? "ready" : "working"}
        </span>
      </div>

      {/* prompt */}
      <div className="border-b border-line p-4">
        <div className="flex min-h-16 flex-wrap content-start items-center gap-x-2 gap-y-2 text-[15px] text-ink-2">
          <span>Build a</span>
          <span className="inline-flex h-8 items-center rounded-md border border-line bg-paper-2 px-2.5 font-medium text-ink">{path === "idea" ? "brand kit" : "brand audit"}</span>
          <span>for</span>
          <span className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-paper-2 pl-2.5 pr-2 font-medium text-ink">
            {shown && !user && (
              <span className="flex items-center gap-1.5">
                <span>{shown}</span>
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
              className={`h-6 bg-transparent text-[15px] text-ink outline-none placeholder:text-muted ${user ? "w-44 border-l-2 border-accent pl-1.5" : "w-1.5 border-l-2 border-accent animate-blink"}`}
            />
          </span>
          <span>in</span>
          <button type="button" onClick={() => setCountryIdx((i) => (i + 1) % (COUNTRIES.length - 1))} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-paper-2 px-2.5 font-medium text-ink transition-colors hover:border-line-strong" aria-label="Change country">
            <span aria-hidden>{country.flag}</span>
            {country.name}
            <svg viewBox="0 0 12 12" className="h-3 w-3 text-muted" stroke="currentColor" fill="none" strokeWidth="1.4" aria-hidden><path d="M3 4.5l3 3 3-3" /></svg>
          </button>
        </div>
        <div className="mt-4 flex items-center justify-between gap-3">
          <div role="group" aria-label="Path" className="flex items-center rounded-lg border border-line bg-paper-2 p-0.5">
            {(["idea", "brand"] as const).map((p) => (
              <button key={p} type="button" aria-pressed={path === p} onClick={() => setPath(p)} className={`h-8 rounded-md px-3 text-[13px] font-semibold transition-all ${path === p ? "bg-white text-ink shadow-[0_1px_2px_rgba(20,19,15,0.12)]" : "text-muted hover:text-ink"}`}>
                {p === "idea" ? "I have an idea" : "I have a brand"}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden sm:flex"><X label="Reset" onClick={() => { setUser(true); setInput(""); setRows(0); }} /></span>
            <button type="button" onClick={go} disabled={busy} aria-label="Generate brand kit" className="btn btn-accent btn-sm !px-3.5">
              {busy ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <>Run <span className="arrow">→</span></>}
            </button>
          </div>
        </div>
      </div>

      {/* departments */}
      <div className="px-4 pb-3 pt-4">
        <div className="flex items-baseline justify-between">
          <p className="eyebrow text-muted">Departments reporting</p>
          <p className="label num text-[12px] text-muted"><span className="text-ink">{rows}</span> / {ROWS.length}</p>
        </div>
        <div className="mt-3 h-[3px] overflow-hidden rounded-full bg-paper-3">
          <div className="h-full rounded-full bg-ink transition-[width] duration-500 ease-out" style={{ width: `${(rows / ROWS.length) * 100}%` }} />
        </div>
        <div className="mt-2 overflow-x-auto no-scrollbar">
          <ul className="min-w-[500px] divide-y divide-line">
            {ROWS.slice(0, 7).map((r, i) => {
              const on = rows > i;
              return (
                <li key={i} className={`grid h-10 grid-cols-[26px_92px_160px_1fr_18px] items-center text-[13px] transition-opacity duration-500 ${on ? "opacity-100" : "opacity-35"}`}>
                  <span className="label num text-[11px] text-muted">{String(i + 1).padStart(2, "0")}</span>
                  <span className="truncate font-medium text-ink">{r.dept}</span>
                  <span className="truncate label text-[12px] text-accent-ink">{r.agent}</span>
                  <span className="truncate text-ink-2">{on ? r.out : "—"}</span>
                  <span className="flex justify-end">
                    {on ? (
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-accent-2" fill="none" stroke="currentColor" strokeWidth="2" aria-label="done"><path d="M3.5 8.5l3 3 6-7" /></svg>
                    ) : (
                      <span className="h-1.5 w-1.5 rounded-full bg-line-strong" />
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
