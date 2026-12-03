"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { categoryBySlug, countryByCode } from "@/lib/catalog";
import type { KitInput, KitSection } from "@/lib/schemas";
import { track } from "./analytics";
import { CopyCommand } from "./copy-command";
import { CLONE_COMMAND, hireCommand } from "@/lib/commands";
import { SectionBody } from "./kit-sections";
import { PixelBand, PixelField, Rails } from "./pixels";

type Meta = { key: KitSection["key"]; title: string; team: string };

/** One plain-language line per section: what it is and what to do with it. */
const HELP: Record<KitSection["key"], string> = {
  summary: "Who will buy this, what bugs them today, and the honest risks. Read the risks first.",
  names: "Three name ideas. Green means the web address looks free. Run the trademark check before you print anything.",
  positioning: "How you describe the brand in one line, and the proof customers will need to believe it.",
  spec: "What a factory needs to quote you: format, pack size, shelf life, ingredients and tests.",
  costing: "Where every rupee of your shelf price goes on each sales channel, and what you keep. Change the numbers to try your own.",
  compliance: "The licences you need and what your label must say, each linked to the official rule. Not legal advice: check with an expert before you print.",
  suppliers: "Where to find manufacturers, labs and packaging, and exactly what to ask them.",
  channels: "Where to sell first and what to add later, with the reason for each.",
  launch: "Your next four weeks, task by task. Anything marked \u201cneeds your OK\u201d waits for your approval.",
  audit: "A health score for the brand you already run, and the fixes that matter most.",
};

export function KitView(props: {
  id: string;
  title: string;
  input: KitInput;
  initial: KitSection[];
  initialStatus: string;
  order: Meta[];
  stateless: boolean;
  authEnabled: boolean;
  signedIn: boolean;
  ownedByOther: boolean;
  aiEnabled: boolean;
  header?: React.ReactNode;
}) {
  const router = useRouter();
  const [sections, setSections] = useState<KitSection[]>(props.initial);
  const [status, setStatus] = useState(props.initialStatus === "complete" ? "complete" : "streaming");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [hireOpen, setHireOpen] = useState(false);
  const [hireBusy, setHireBusy] = useState(false);
  const started = useRef(Date.now());
  const country = countryByCode(props.input.country);
  const category = categoryBySlug(props.input.category);

  useEffect(() => {
    if (props.initialStatus === "complete" || props.initialStatus === "failed") return;
    const es = new EventSource(`/api/kits/${props.id}/stream`);
    es.addEventListener("section", (e) => {
      const s = JSON.parse((e as MessageEvent).data) as KitSection;
      setSections((xs) => (xs.some((x) => x.key === s.key) ? xs : [...xs, s]));
    });
    es.addEventListener("done", (e) => {
      const { status: st } = JSON.parse((e as MessageEvent).data);
      setStatus(st === "complete" ? "complete" : st);
      if (st === "complete") track("kit_completed", { path: props.input.path, seconds: Math.round((Date.now() - started.current) / 1000) });
      es.close();
    });
    es.addEventListener("error", (e) => {
      const data = (e as MessageEvent).data;
      if (data) setError(JSON.parse(data).message);
      setStatus((s) => (s === "complete" ? s : "error"));
      es.close();
    });
    return () => es.close();
  }, [props.id, props.initialStatus, props.input.path]);

  const byKey = Object.fromEntries(sections.map((s) => [s.key, s]));
  const done = props.order.filter((m) => byKey[m.key]).length;
  const pct = Math.round((done / props.order.length) * 100);
  const brandName =
    props.input.path === "brand"
      ? props.input.brandName || props.input.productName
      : ((byKey.names?.data as { options?: { name: string }[] } | undefined)?.options?.[0]?.name ?? "My brand");
  const shareUrl = typeof window !== "undefined" ? window.location.href : "";

  async function hire() {
    if (props.stateless || !props.authEnabled) return setHireOpen(true);
    if (!props.signedIn) return router.push(`/signup?kit=${encodeURIComponent(props.id)}`);
    setHireBusy(true);
    const res = await fetch("/api/brands", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kitId: props.id }) });
    const j = await res.json().catch(() => ({}));
    setHireBusy(false);
    if (!res.ok) return setError(j.error ?? "Couldn't create the brand");
    track("hire_company", { path: props.input.path });
    router.push(`/app/brand/${j.id}?hire=1`);
  }

  return (
    <div className="pb-24 bg-white">
      {/* Title block */}
      <section className="relative isolate overflow-hidden bg-blue text-white">
        <PixelField seed={3} />
        <Rails />
        {props.header}
        <div className="wrap relative pt-6 pb-10">
          <div className="flex flex-wrap items-center gap-2 label text-sm text-white/60">
            <span className="bg-white px-1.5 py-0.5 text-xs text-ink">{props.input.path === "idea" ? "BRAND KIT" : "AUDIT + KIT"}</span>
            <span>{category.emoji} {category.name}</span>
            <span>·</span>
            <span>{country.flag} {country.name}</span>
          </div>
          <h1 className="display mt-5 text-[32px] sm:text-[52px] leading-[1.02] text-white text-balance max-w-4xl">{props.title}</h1>
          <div className="mt-8 flex flex-wrap gap-2 no-print">
            <button onClick={hire} disabled={status !== "complete" || hireBusy || props.ownedByOther} className="btn btn-white">
              {hireBusy ? "Setting up…" : "Hire your company →"}
            </button>
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(shareUrl);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                } catch {}
              }}
              className="btn btn-glass"
            >
              {copied ? "Link copied ✓" : "Share link"}
            </button>
            <a href={`/api/kits/${props.id}/markdown`} className="btn btn-glass">Download .md</a>
            <button onClick={() => window.print()} className="btn btn-glass">Save PDF</button>
            {props.authEnabled && !props.signedIn && !props.stateless && (
              <Link href={`/signup?kit=${encodeURIComponent(props.id)}`} className="btn btn-glass">Save to my account</Link>
            )}
          </div>
          <div className="mt-10 border border-white/20 bg-white/10 p-3 backdrop-blur-[6px]">
            <div className="flex items-center justify-between label text-sm text-white/70">
              <span>Departments reporting <span className="text-white">{status === "complete" ? props.order.length : done}</span>/{props.order.length}</span>
              <span>{status === "complete" ? "complete" : status === "error" ? "interrupted" : `${pct}%`}</span>
            </div>
            <div className="mt-3 h-1.5 bg-white/15">
              <div className="h-full bg-white transition-all duration-500" style={{ width: `${status === "complete" ? 100 : pct}%` }} />
            </div>
            <div className="mt-3 flex gap-1.5 overflow-x-auto no-scrollbar no-print">
              {props.order.map((m, i) => (
                <a key={m.key} href={`#${m.key}`} className={`flex h-8 shrink-0 items-center gap-1.5 border px-2.5 label text-xs ${byKey[m.key] ? "border-white bg-white text-ink" : "border-white/20 text-white/60"}`}>
                  <span className="opacity-50">{String(i + 1).padStart(2, "0")}</span> {m.title}
                  {!byKey[m.key] && <span className="animate-blink">▍</span>}
                </a>
              ))}
            </div>
          </div>
        </div>
        <PixelBand top="#00774b" bottom="#ffffff" seed={12} />
      </section>

      {props.stateless && (
        <div className="wrap mt-6">
          <p className="border border-amber/30 bg-amber-soft px-4 py-3 text-sm">
            <b>Preview mode.</b> This deployment has no database yet, so the kit lives in its link and is generated by the BaseUnicorn engine{props.aiEnabled ? "" : " (no AI)"}. Bookmark or share the link to keep it.
          </p>
        </div>
      )}
      {error && <div className="wrap mt-6"><p className="bg-rose-soft text-rose px-4 py-3 text-sm" role="alert">{error}</p></div>}

      <div className="wrap mt-2 space-y-4">
        {props.order.map((m, i) => {
          const s = byKey[m.key];
          return (
            <section key={m.key} id={m.key} className="scroll-mt-6 border border-line bg-white">
              <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-paper-2 px-5 sm:px-7 h-[60px]">
                <div className="flex items-center gap-3">
                  <span className="label text-sm text-ink/40">{String(i + 1).padStart(2, "0")}</span>
                  <h2 className="display text-xl text-ink">{m.title}</h2>
                </div>
                <div className="flex items-center gap-1.5">
                  {s && <span className="chip">{s.source === "ai" ? "drafted by Claude" : "BaseUnicorn engine"}</span>}
                  <span className="chip !bg-ink !text-white">{m.team}</span>
                </div>
              </header>
              <p className="flex gap-2 border-b border-line px-5 py-3 text-sm text-ink/70 sm:px-7">
                <span className="label shrink-0 text-xs uppercase leading-5 text-blue">What this is</span>
                <span className="text-pretty">{HELP[m.key]}</span>
              </p>
              <div className="px-5 sm:px-7 py-6">
                {s ? (
                  <div className="animate-rise"><SectionBody s={s} input={props.input} /></div>
                ) : (
                  <div className="space-y-3" aria-busy="true">
                    <div className="label text-sm text-ink/50">{m.team} is working on it<span className="animate-blink">▍</span></div>
                    <div className="h-4 bg-paper-3 w-3/4 animate-pulse" />
                    <div className="h-4 bg-paper-3 w-1/2 animate-pulse" />
                    <div className="h-4 bg-paper-3 w-2/3 animate-pulse" />
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {status === "complete" && (
        <div className="wrap mt-10 no-print">
          <div className="relative isolate overflow-hidden bg-blue text-white">
            <PixelField seed={15} crown={false} />
            <div className="relative grid gap-6 px-6 py-10 sm:px-10 md:grid-cols-[1.4fr_1fr] md:items-center">
              <div>
                <p className="label text-sm text-white/50">NEXT</p>
                <h2 className="display mt-2 text-[30px] sm:text-[40px] leading-[1.05]">Hire the company that runs {brandName}</h2>
                <p className="mt-3 text-sm text-white/70 max-w-lg">One import creates a Paperclip company with 12 teams and 34 agents, pre-filled with this kit. The Brand CEO gets its first task: execute the 30-day plan. You approve every irreversible step.</p>
              </div>
              <div className="flex md:justify-end">
                <button onClick={hire} disabled={hireBusy || props.ownedByOther} className="btn btn-white btn-lg">Hire your company →</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {hireOpen && (
        <div className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-[2px] grid place-items-center p-4" onClick={() => setHireOpen(false)} role="dialog" aria-modal="true" aria-label="Hire your company">
          <div className="w-full max-w-xl border border-ink bg-white p-6 sm:p-8 shadow-[8px_8px_0_0_#010101]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <h3 className="display text-[28px] text-ink">Run it on your machine</h3>
              <button onClick={() => setHireOpen(false)} className="label text-sm text-ink/50 hover:text-ink" aria-label="Close">✕</button>
            </div>
            <p className="mt-3 text-muted text-sm">Hosted hiring opens with the Starter plan. Until then, it takes two commands with Paperclip (Node 20+):</p>
            <div className="mt-5 space-y-3">
              <CopyCommand tone="light" agents={false} label="1 · Start Paperclip" command="npx paperclipai onboard --yes" />
              <CopyCommand tone="light" agents={false} label="2 · Get the package" command={CLONE_COMMAND} />
              <CopyCommand tone="light" agents={false} label="3 · Hire your company" command={hireCommand(brandName)} />
            </div>
            <p className="mt-4 text-sm">Then give the Brand CEO this kit (<a href={`/api/kits/${props.id}/markdown`} className="underline">download .md</a>) with the task <i>&ldquo;Execute the 30-day launch plan in the brand kit&rdquo;</i>.</p>
            <div className="mt-6 flex gap-2">
              <Link href="/pricing" className="btn btn-ink">Join the hosted waitlist</Link>
              <Link href="/oss" className="btn btn-ghost">Self-host guide</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
