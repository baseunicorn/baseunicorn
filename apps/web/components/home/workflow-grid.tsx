"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { TraceRow } from "@/lib/availability";
import { Trace } from "../kit/trace";
import { StatusTag } from "../status";
import { track } from "../analytics";

/** One card per Run Pack workflow; each opens a panel with its real steps (from the catalogue). */
export type CardData = {
  key: string; slug: string; title: string; line: string; when: string; group: "orders" | "money" | "profit" | "rhythm";
  status: "early" | "building"; needs: { name: string; label: string }[]; rows: TraceRow[];
};

const mode = (rows: TraceRow[]) => (rows.some((r) => r.kind === "approve") ? "Asks you first" : rows.some((r) => r.kind === "you") ? "Prepares, you act" : "Runs on its own");

function Glyph({ g }: { g: CardData["group"] }) {
  if (g === "orders")
    return (
      <div className="relative h-full w-full overflow-hidden">
        <span className="absolute inset-x-0 top-1/2 h-px bg-white/20" />
        <span className="pulse-run absolute top-1/2 size-3 -translate-y-1/2 rounded-full bg-signal" />
      </div>
    );
  if (g === "money")
    return (
      <div className="flex h-full items-center gap-1.5">
        {[14, 22, 10, 26, 18].map((h, i) => (
          <span key={i} className="flex w-2 flex-col justify-end gap-0.5" style={{ height: 28 }}>
            <span className="w-2 rounded-sm bg-white/60 transition-colors duration-500 group-hover:bg-signal" style={{ height: h }} />
          </span>
        ))}
        <span className="ml-2 label text-[11px] text-white/70 group-hover:text-signal">= matched</span>
      </div>
    );
  if (g === "profit")
    return (
      <svg viewBox="0 0 80 28" className="h-full w-auto" aria-hidden>
        <polyline points="0,22 14,18 28,20 42,11 56,13 70,5 80,7" fill="none" stroke="currentColor" strokeWidth="1.6" className="text-white/60 transition-colors group-hover:text-signal" />
      </svg>
    );
  return (
    <svg viewBox="0 0 80 28" className="h-full w-auto" aria-hidden>
      <path d="M10 26 A30 30 0 0 1 70 26" fill="none" stroke="currentColor" strokeOpacity=".25" />
      <circle cx="40" cy="14" r="5" className="fill-white/70 transition-transform duration-700 group-hover:-translate-y-1 group-hover:fill-signal" />
    </svg>
  );
}

export function WorkflowGrid({ cards }: { cards: CardData[] }) {
  const [open, setOpen] = useState<CardData | null>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <>
      <ul className="grid gap-px overflow-hidden rounded-[18px] border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <li key={c.key} className="bg-night">
            <button
              type="button"
              onClick={() => { setOpen(c); track("funnel_next", { from: "home", to: `workflow:${c.slug}` }); }}
              className="group flex h-full w-full flex-col p-6 text-left transition-colors hover:bg-white/[0.04] focus-visible:bg-white/[0.04]"
            >
              <div className="h-8"><Glyph g={c.group} /></div>
              <p className="mt-5 display text-[20px] leading-tight text-white">{c.title}</p>
              <p className="mt-2 flex-1 text-[15px] leading-snug text-white/75">{c.line}</p>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                <span className="label text-[12px] text-white/70">{mode(c.rows)}</span>
                <StatusTag s={c.status} tone="blue" />
              </div>
              <span className="mt-4 text-sm font-semibold text-white group-hover:text-signal">See how it works →</span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dlg}
        onClose={() => setOpen(null)}
        onClick={(e) => { if (e.target === dlg.current) setOpen(null); }}
        className="m-0 ml-auto h-dvh max-h-dvh w-full max-w-[520px] rounded-l-3xl bg-white p-0 text-ink backdrop:bg-night/70 backdrop:backdrop-blur-sm open:animate-rise"
        aria-labelledby="wf-title"
      >
        {open && (
          <div className="flex h-full flex-col">
            <div className="flex items-start justify-between gap-4 border-b border-line p-6">
              <div>
                <p className="label text-xs text-ink/70">{open.when}</p>
                <h3 id="wf-title" className="mt-2 display text-[28px] leading-tight tracking-[-0.03em]">{open.title}</h3>
              </div>
              <button type="button" onClick={() => setOpen(null)} aria-label="Close" className="grid size-10 shrink-0 place-items-center rounded-full border border-line hover:border-ink">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <p className="text-lg leading-snug">{open.line}</p>
              <div className="mt-4 flex flex-wrap items-center gap-3"><StatusTag s={open.status} /><span className="label text-xs text-ink/70">{mode(open.rows)}</span></div>
              <p className="mt-8 label text-xs text-ink/70">How it works</p>
              <div className="mt-3"><Trace rows={open.rows} /></div>
              <p className="mt-8 label text-xs text-ink/70">Needs</p>
              <ul className="mt-2 space-y-1.5">
                {open.needs.map((n) => <li key={n.name} className="flex justify-between gap-4 border-b border-line py-2 text-[15px]"><span>{n.name}</span><span className="label text-[13px] text-ink/70">{n.label}</span></li>)}
              </ul>
            </div>
            <div className="border-t border-line p-6">
              <Link href={`/workflows#${open.slug}`} className="btn btn-ink btn-arrow w-full">Full details <span aria-hidden>→</span></Link>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
