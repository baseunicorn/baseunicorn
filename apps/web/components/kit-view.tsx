"use client";
import { ArrowRight, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { categoryBySlug, countryByCode } from "@baseunicorn/core/catalog";
import type { KitInput, KitSection } from "@baseunicorn/core/schemas";
import { track } from "./analytics";
import { SectionBody } from "./kit-sections";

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
    <div className="bg-white pb-24">
      {/* Title block: warm paper, like every page header */}
      <section className="border-b border-hair bg-paper-warm text-fg">
        {props.header}
        <div className="wrap pb-10 pt-8 sm:pb-14 sm:pt-14">
          <p className="kicker flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-brand">{props.input.path === "idea" ? "Brand kit" : "Audit + kit"}</span>
            <span aria-hidden>·</span>
            <span>{category.emoji} {category.name}</span>
            <span aria-hidden>·</span>
            <span>{country.flag} {country.name}</span>
          </p>
          <h1 className="display mt-5 max-w-4xl text-balance text-[34px] leading-[1.04] text-fg sm:text-[56px]">{props.title}</h1>
          <div className="no-print mt-8 flex flex-wrap gap-2">
            <button onClick={hire} disabled={status !== "complete" || hireBusy || props.ownedByOther} className="btn btn-primary">
              {hireBusy ? "Saving…" : <>Save as my brand <ArrowRight aria-hidden className="size-4" /></>}
            </button>
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(shareUrl);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                } catch {}
              }}
              className="btn btn-secondary"
            >
              {copied ? "Link copied ✓" : "Share link"}
            </button>
            <a href={`/api/kits/${props.id}/markdown`} className="btn btn-secondary">Download .md</a>
            <button onClick={() => window.print()} className="btn btn-secondary">Save PDF</button>
            {props.authEnabled && !props.signedIn && !props.stateless && (
              <Link href={`/signup?kit=${encodeURIComponent(props.id)}`} className="btn btn-secondary">Save to my account</Link>
            )}
          </div>
          <div className="ui-card mt-10 p-4 sm:p-5">
            <div className="flex items-center justify-between text-sm text-fg-2">
              <span>Sections ready <span className="font-semibold text-fg">{status === "complete" ? props.order.length : done}</span> of {props.order.length}</span>
              <span className="font-mono text-[13px]">{status === "complete" ? "Complete" : status === "error" ? "Interrupted" : `${pct}%`}</span>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-canvas">
              <div className="h-full rounded-full bg-brand transition-all duration-500" style={{ width: `${status === "complete" ? 100 : pct}%` }} />
            </div>
            <div className="no-scrollbar no-print mt-4 flex gap-1.5 overflow-x-auto">
              {props.order.map((m, i) => (
                <a key={m.key} href={`#${m.key}`} className={`flex h-8 shrink-0 items-center gap-1.5 rounded-[8px] border px-2.5 text-xs font-medium transition-colors ${byKey[m.key] ? "border-hair bg-white text-fg hover:border-fg/25" : "border-transparent bg-canvas text-fg-2"}`}>
                  <span className="font-mono text-fg-2">{String(i + 1).padStart(2, "0")}</span> {m.title}
                  {!byKey[m.key] && <span className="animate-pulse text-brand" aria-hidden>●</span>}
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {props.stateless && (
        <div className="wrap mt-6">
          <p className="rounded-[12px] bg-amber-soft px-4 py-3 text-sm text-fg">
            <b>Preview mode.</b> This deployment has no database yet, so the kit lives in its link and is generated by the BaseUnicorn engine{props.aiEnabled ? "" : " (no AI)"}. Bookmark or share the link to keep it.
          </p>
        </div>
      )}
      {error && <div className="wrap mt-6"><p className="rounded-[12px] bg-rose-soft px-4 py-3 text-sm text-rose" role="alert">{error}</p></div>}

      <div className="wrap mt-8 space-y-5 sm:mt-12">
        {props.order.map((m, i) => {
          const s = byKey[m.key];
          return (
            <section key={m.key} id={m.key} className="ui-card scroll-mt-24 overflow-hidden">
              <header className="flex flex-wrap items-center justify-between gap-2 border-b border-hair px-5 py-4 sm:px-7">
                <div className="flex items-center gap-3">
                  <span className="kicker text-brand">{String(i + 1).padStart(2, "0")}</span>
                  <h2 className="display text-[20px] text-fg sm:text-[22px]">{m.title}</h2>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {s && <span className="tag bg-canvas text-fg-2">{s.source === "ai" ? "Drafted by Claude" : "BaseUnicorn engine"}</span>}
                  <span className="tag border border-hair text-fg-2">{m.team}</span>
                </div>
              </header>
              <p className="flex flex-col gap-1 border-b border-hair bg-canvas px-5 py-3 text-sm text-fg-2 sm:flex-row sm:gap-3 sm:px-7">
                <span className="shrink-0 font-semibold text-fg">What this is</span>
                <span className="text-pretty">{HELP[m.key]}</span>
              </p>
              <div className="px-5 py-6 sm:px-7">
                {s ? (
                  <div className="animate-rise"><SectionBody s={s} input={props.input} /></div>
                ) : (
                  <div className="space-y-3" aria-busy="true">
                    <div className="text-sm text-fg-2">{m.team} is working on it<span className="animate-pulse text-brand"> ●</span></div>
                    <div className="h-4 w-3/4 animate-pulse rounded-full bg-canvas" />
                    <div className="h-4 w-1/2 animate-pulse rounded-full bg-canvas" />
                    <div className="h-4 w-2/3 animate-pulse rounded-full bg-canvas" />
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {status === "complete" && (
        <div className="wrap no-print mt-10">
          <div className="grid gap-6 rounded-[16px] bg-brand px-6 py-10 text-white sm:px-10 md:grid-cols-[1.4fr_1fr] md:items-center">
            <div>
              <p className="kicker !text-white/80">Next</p>
              <h2 className="display mt-3 text-[30px] leading-[1.05] sm:text-[40px]">Save {brandName} as your brand</h2>
              <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-white/90">Keep this kit in a free account. The daily jobs are in early access: when they are switched on for your brand, the 30-day plan turns into work, and you approve every step that spends money or speaks for you.</p>
            </div>
            <div className="flex md:justify-end">
              <button onClick={hire} disabled={hireBusy || props.ownedByOther} className="btn btn-lg btn-onbrand">Save as my brand <ArrowRight aria-hidden className="size-4" /></button>
            </div>
          </div>
        </div>
      )}

      {hireOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-fg/50 p-4 backdrop-blur-[2px]" onClick={() => setHireOpen(false)} role="dialog" aria-modal="true" aria-label="Save as my brand">
          <div className="ui-card w-full max-w-xl p-6 sm:p-8" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <h3 className="display text-[28px] text-fg">Coming soon</h3>
              <button onClick={() => setHireOpen(false)} className="ui-btn-ghost !px-2" aria-label="Close"><X aria-hidden className="size-4" /></button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-fg-2">Saving kits as a brand is coming soon. Sign in to save this kit as your brand, and we&apos;ll switch the daily jobs on for it when they&apos;re ready. Meanwhile, keep the kit (<a href={`/api/kits/${props.id}/markdown`} className="font-medium text-brand underline underline-offset-4">download .md</a>).</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href="/pricing" className="btn btn-primary">Join the hosted waitlist</Link>
              <Link href="/oss" className="btn btn-secondary">Self-host guide</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
