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
import { PixelField } from "./pixels";

type Meta = { key: KitSection["key"]; title: string; team: string };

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
    <div className="pb-24">
      {props.header}
      {/* Title block */}
      <section className="relative isolate overflow-hidden border-b border-line bg-paper-2 text-ink">
        <PixelField className="[mask-image:radial-gradient(ellipse_70%_90%_at_20%_20%,#000_10%,transparent_75%)]" />
        <div className="wrap relative pt-12 pb-10 sm:pt-16">
          <div className="flex flex-wrap items-center gap-2.5 text-[13px] text-ink-2">
            <span className="eyebrow text-accent-ink">{props.input.path === "idea" ? "Brand kit" : "Audit + kit"}</span>
            <span>{category.emoji} {category.name}</span>
            <span>·</span>
            <span>{country.flag} {country.name}</span>
          </div>
          <h1 className="display mt-5 text-[44px] sm:text-[72px] leading-[0.98] text-ink text-balance max-w-4xl">{props.title}</h1>
          <div className="mt-8 flex flex-wrap gap-2 no-print">
            <button onClick={hire} disabled={status !== "complete" || hireBusy || props.ownedByOther} className="btn btn-ink">
              {hireBusy ? "Setting up…" : <>Hire your company <span className="arrow">→</span></>}
            </button>
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(shareUrl);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                } catch {}
              }}
              className="btn btn-line"
            >
              {copied ? "Link copied ✓" : "Share link"}
            </button>
            <a href={`/api/kits/${props.id}/markdown`} className="btn btn-line">Download .md</a>
            <button onClick={() => window.print()} className="btn btn-line">Save PDF</button>
            {props.authEnabled && !props.signedIn && !props.stateless && (
              <Link href={`/signup?kit=${encodeURIComponent(props.id)}`} className="btn btn-line">Save to my account</Link>
            )}
          </div>
          <div className="card mt-10 p-4 sm:p-5">
            <div className="flex items-center justify-between label num text-[12px] text-muted">
              <span>Departments reporting <span className="text-ink">{status === "complete" ? props.order.length : done}</span>/{props.order.length}</span>
              <span>{status === "complete" ? "complete" : status === "error" ? "interrupted" : `${pct}%`}</span>
            </div>
            <div className="mt-3 h-1 overflow-hidden rounded-full bg-paper-3">
              <div className="h-full rounded-full bg-ink transition-all duration-500" style={{ width: `${status === "complete" ? 100 : pct}%` }} />
            </div>
            <div className="mt-3 flex gap-1.5 overflow-x-auto no-scrollbar no-print">
              {props.order.map((m, i) => (
                <a key={m.key} href={`#${m.key}`} className={`flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12px] font-medium transition-colors ${byKey[m.key] ? "border-line bg-white text-ink hover:border-line-strong" : "border-dashed border-line-strong text-muted"}`}>
                  <span className="label num text-[11px] text-muted">{String(i + 1).padStart(2, "0")}</span> {m.title}
                  {byKey[m.key] ? <svg viewBox="0 0 16 16" className="h-3 w-3 text-accent-2" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden><path d="M3.5 8.5l3 3 6-7" /></svg> : <span className="animate-blink text-accent">▍</span>}
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {props.stateless && (
        <div className="wrap mt-6">
          <p className="rounded-xl border border-amber/30 bg-amber-soft px-4 py-3 text-sm text-ink-2">
            <b>Preview mode.</b> This deployment has no database yet, so the kit lives in its link and is generated by the Mogul OS engine{props.aiEnabled ? "" : " (no AI)"}. Bookmark or share the link to keep it.
          </p>
        </div>
      )}
      {error && <div className="wrap mt-6"><p className="rounded-xl border border-rose/30 bg-rose-soft text-rose px-4 py-3 text-sm" role="alert">{error}</p></div>}

      <div className="wrap mt-8 space-y-4">
        {props.order.map((m, i) => {
          const s = byKey[m.key];
          return (
            <section key={m.key} id={m.key} className="scroll-mt-20 panel overflow-hidden">
              <header className="flex min-h-[64px] flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3 sm:px-7">
                <div className="flex items-center gap-3">
                  <span className="label num text-[12px] text-accent-ink">{String(i + 1).padStart(2, "0")}</span>
                  <h2 className="display text-[28px] leading-none text-ink">{m.title}</h2>
                </div>
                <div className="flex items-center gap-3 text-[12px] text-muted">
                  <span className="font-medium text-ink-2">{m.team}</span>
                  {s && <><span aria-hidden className="h-3 w-px bg-line-strong" /><span className="label">{s.source === "ai" ? "drafted by Claude" : "Mogul OS engine"}</span></>}
                </div>
              </header>
              <div className="px-5 sm:px-7 py-6">
                {s ? (
                  <div className="animate-rise"><SectionBody s={s} input={props.input} /></div>
                ) : (
                  <div className="space-y-3" aria-busy="true">
                    <div className="label text-sm text-muted">{m.team} is working on it<span className="animate-blink text-accent">▍</span></div>
                    <div className="h-4 w-3/4 animate-pulse rounded bg-paper-3" />
                    <div className="h-4 w-1/2 animate-pulse rounded bg-paper-3" />
                    <div className="h-4 w-2/3 animate-pulse rounded bg-paper-3" />
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {status === "complete" && (
        <div className="wrap mt-10 no-print">
          <div className="relative isolate overflow-hidden rounded-2xl bg-ink text-white">
            <div className="relative grid gap-6 px-6 py-10 sm:px-10 md:grid-cols-[1.4fr_1fr] md:items-center">
              <div>
                <p className="eyebrow text-white/50">Next</p>
                <h2 className="display mt-3 text-[36px] sm:text-[52px] leading-[1.0]">Hire the company that runs <em className="text-accent">{brandName}</em></h2>
                <p className="mt-3 text-sm text-white/65 max-w-lg">One import creates a Paperclip company with 12 teams and 34 agents, pre-filled with this kit. The Brand CEO gets its first task: execute the 30-day plan. You approve every irreversible step.</p>
              </div>
              <div className="flex md:justify-end">
                <button onClick={hire} disabled={hireBusy || props.ownedByOther} className="btn btn-lg bg-white text-ink hover:bg-paper-3">Hire your company <span className="arrow">→</span></button>
              </div>
            </div>
          </div>
        </div>
      )}

      {hireOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4 backdrop-blur-[2px]" onClick={() => setHireOpen(false)} role="dialog" aria-modal="true" aria-label="Hire your company">
          <div className="w-full max-w-xl rounded-2xl border border-line bg-white p-6 shadow-[0_40px_80px_-30px_rgba(20,19,15,0.45)] sm:p-8" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <h3 className="display text-[34px] leading-none text-ink">Run it on your machine</h3>
              <button onClick={() => setHireOpen(false)} className="grid h-8 w-8 place-items-center rounded-lg text-muted transition-colors hover:bg-paper-3 hover:text-ink" aria-label="Close">✕</button>
            </div>
            <p className="mt-3 text-muted text-sm">Hosted hiring opens with the Starter plan. Until then, it takes two commands with Paperclip (Node 20+):</p>
            <div className="mt-5 space-y-3">
              <CopyCommand agents={false} label="1 · Start Paperclip" command="npx paperclipai onboard --yes" />
              <CopyCommand agents={false} label="2 · Get the package" command={CLONE_COMMAND} />
              <CopyCommand agents={false} label="3 · Hire your company" command={hireCommand(brandName)} />
            </div>
            <p className="mt-4 text-sm">Then give the Brand CEO this kit (<a href={`/api/kits/${props.id}/markdown`} className="underline">download .md</a>) with the task <i>&ldquo;Execute the 30-day launch plan in the brand kit&rdquo;</i>.</p>
            <div className="mt-6 flex gap-2">
              <Link href="/pricing" className="btn btn-ink">Join the hosted waitlist</Link>
              <Link href="/oss" className="btn btn-line">Self-host guide</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
