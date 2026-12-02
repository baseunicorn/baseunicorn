"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { categoryBySlug, countryByCode } from "@/lib/catalog";
import type { KitInput, KitSection } from "@/lib/schemas";
import { track } from "./analytics";
import { CopyCommand } from "./copy-command";
import { SectionBody } from "./kit-sections";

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
      {/* Title block */}
      <section className="bg-ink text-paper relative overflow-hidden">
        <div aria-hidden className="absolute inset-0 halftone text-paper/[0.06]" />
        <div className="container-x relative pt-10 pb-8">
          <div className="flex flex-wrap items-center gap-2 eyebrow text-muted-dark">
            <span className="text-saffron">{props.input.path === "idea" ? "Brand kit" : "Brand audit + kit"}</span>
            <span>· {category.emoji} {category.name}</span>
            <span>· {country.flag} {country.name}</span>
          </div>
          <h1 className="display mt-4 text-4xl sm:text-6xl text-balance max-w-4xl">{props.title}</h1>
          <div className="mt-6 flex flex-wrap gap-2 no-print">
            <button onClick={hire} disabled={status !== "complete" || hireBusy || props.ownedByOther} className="btn btn-saffron">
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
              className="btn btn-ghost"
            >
              {copied ? "Link copied ✓" : "Share link"}
            </button>
            <a href={`/api/kits/${props.id}/markdown`} className="btn btn-ghost">Download .md</a>
            <button onClick={() => window.print()} className="btn btn-ghost">Save PDF</button>
            {props.authEnabled && !props.signedIn && !props.stateless && (
              <Link href={`/signup?kit=${encodeURIComponent(props.id)}`} className="btn btn-ghost">Save to my account</Link>
            )}
          </div>
          {/* progress rail */}
          <div className="mt-8">
            <div className="flex items-center justify-between font-mono text-xs text-muted-dark">
              <span>{status === "complete" ? `${props.order.length} departments reported` : `${done}/${props.order.length} departments reported`}</span>
              <span>{status === "complete" ? "complete" : status === "error" ? "interrupted" : `${pct}%`}</span>
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-ink-3 overflow-hidden">
              <div className="h-full bg-saffron transition-all duration-500" style={{ width: `${status === "complete" ? 100 : pct}%` }} />
            </div>
            <div className="mt-4 flex gap-1.5 overflow-x-auto no-scrollbar no-print">
              {props.order.map((m, i) => (
                <a key={m.key} href={`#${m.key}`} className={`chip shrink-0 ${byKey[m.key] ? "border-saffron text-paper" : "border-line-dark text-muted-dark"}`}>
                  <span className="font-mono">{String(i + 1).padStart(2, "0")}</span> {m.title}
                  {byKey[m.key] ? <span className="text-saffron">✓</span> : <span className="animate-blink">▍</span>}
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {props.stateless && (
        <div className="container-x mt-6">
          <p className="rounded-xl bg-amber-soft px-4 py-3 text-sm">
            <b>Preview mode.</b> This deployment has no database yet, so the kit lives in its link and is generated by the Mogul OS engine{props.aiEnabled ? "" : " (no AI)"}. Bookmark or share the link to keep it.
          </p>
        </div>
      )}
      {error && <div className="container-x mt-6"><p className="rounded-xl bg-rose-soft text-rose px-4 py-3 text-sm" role="alert">{error}</p></div>}

      <div className="container-x mt-8 space-y-5">
        {props.order.map((m, i) => {
          const s = byKey[m.key];
          return (
            <section key={m.key} id={m.key} className="ledger scroll-mt-20 overflow-hidden">
              <header className="flex flex-wrap items-center justify-between gap-2 px-5 sm:px-7 py-4 border-b border-line">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-xs text-saffron">{String(i + 1).padStart(2, "0")}</span>
                  <h2 className="text-lg font-semibold">{m.title}</h2>
                </div>
                <div className="flex items-center gap-1.5">
                  {s && <span className="chip !text-[0.6rem]">{s.source === "ai" ? "drafted by Claude" : "Mogul OS engine"}</span>}
                  <span className="chip !text-[0.6rem] bg-paper-2">{m.team}</span>
                </div>
              </header>
              <div className="px-5 sm:px-7 py-6">
                {s ? (
                  <div className="animate-rise"><SectionBody s={s} input={props.input} /></div>
                ) : (
                  <div className="space-y-3" aria-busy="true">
                    <div className="font-mono text-xs text-muted">{m.team} is working on it<span className="animate-blink">▍</span></div>
                    <div className="h-4 rounded bg-paper-2 w-3/4 animate-pulse" />
                    <div className="h-4 rounded bg-paper-2 w-1/2 animate-pulse" />
                    <div className="h-4 rounded bg-paper-2 w-2/3 animate-pulse" />
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {status === "complete" && (
        <div className="container-x mt-10 no-print">
          <div className="rounded-[1.6rem] bg-ink text-paper p-7 sm:p-10 grid md:grid-cols-[1.4fr_1fr] gap-8 items-center relative overflow-hidden">
            <div aria-hidden className="absolute inset-0 halftone text-saffron/15 [mask-image:linear-gradient(90deg,transparent_40%,#000)]" />
            <div className="relative">
              <div className="eyebrow text-saffron">Next</div>
              <h2 className="display text-4xl sm:text-5xl mt-2">Hire the company that runs <em className="text-saffron">{brandName}</em>.</h2>
              <p className="mt-3 text-paper/70 text-pretty">One click creates a Paperclip company with all {12} departments, pre-filled with this kit. The Brand CEO gets its first task: execute the 30-day plan. You approve every irreversible step.</p>
            </div>
            <div className="relative flex md:justify-end">
              <button onClick={hire} disabled={hireBusy || props.ownedByOther} className="btn btn-saffron text-base !py-4 !px-7">Hire your company →</button>
            </div>
          </div>
        </div>
      )}

      {hireOpen && (
        <div className="fixed inset-0 z-50 bg-ink/70 backdrop-blur-sm grid place-items-center p-4" onClick={() => setHireOpen(false)} role="dialog" aria-modal="true" aria-label="Hire your company">
          <div className="w-full max-w-xl rounded-[1.4rem] bg-paper p-6 sm:p-8" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <h3 className="display text-4xl">Run it on your machine</h3>
              <button onClick={() => setHireOpen(false)} className="font-mono text-sm text-muted" aria-label="Close">✕</button>
            </div>
            <p className="mt-3 text-muted text-sm">Hosted hiring opens with the Starter plan. Until then, it takes two commands with Paperclip (Node 20+):</p>
            <div className="mt-5 space-y-3">
              <CopyCommand dark={false} label="1 · start Paperclip" command="npx paperclipai onboard --yes" />
              <CopyCommand dark={false} label="2 · hire your company" command={`npx paperclipai company import vr24242/mogulos/company --target new --new-company-name "${brandName.replace(/"/g, "")}" --yes`} />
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
