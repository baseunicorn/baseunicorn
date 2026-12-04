"use client";
import { useRef, useState } from "react";
import { track } from "../analytics";
import { StatusGlyph } from "../kit/phone";
import { useReducedMotion } from "../motion/reveal";

/**
 * 8:00 am: the phone and the approval inbox share one state. Tap a task on the phone to open it; approve
 * it and the phone updates. The reorder stops at "waiting" because a PO is done only when the supplier
 * confirms. Demo brand, sample numbers, nothing is sent.
 */
type Item = { id: string; short: string; title: string; why: string; amount?: string; steps: string[]; end: "verified" | "waiting"; flow: string };
const ITEMS: Item[] = [
  { id: "ndr", short: "Re-attempt 7 failed deliveries", title: "Re-attempt 7 failed deliveries", why: "The customers weren’t home. Try again before the parcels come back to you.", steps: ["Approved", "Sent to Shiprocket", "Shiprocket confirmed"], end: "verified", flow: "Failed deliveries" },
  { id: "weight", short: "Claim back ₹2,140 overcharge", title: "Claim back ₹2,140 from your courier", why: "11 parcels were charged for more weight than you shipped. Proof is attached.", amount: "₹2,140", steps: ["Approved", "Claim filed with Shiprocket", "Claim confirmed open"], end: "verified", flow: "Courier overcharges" },
  { id: "po", short: "Reorder Cold Brew", title: "Reorder 2,000 Cold Brew packs", why: "You’ll run out in 9 days. Your supplier needs 12.", amount: "₹3.1 lakh", steps: ["Approved", "Order sent to your supplier", "Waiting for them to confirm"], end: "waiting", flow: "Reorder on time" },
];
type D = "approved" | "skipped";

export function MorningDemo() {
  const reduce = useReducedMotion();
  const [d, setD] = useState<Record<string, D | undefined>>({});
  const [focus, setFocus] = useState<string | null>(null);
  const refs = useRef<Record<string, HTMLLIElement | null>>({});
  const left = ITEMS.filter((i) => !d[i.id]).length;

  const open = (id: string) => {
    setFocus(id);
    refs.current[id]?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    refs.current[id]?.querySelector<HTMLButtonElement>("button[data-approve]")?.focus({ preventScroll: true });
    setTimeout(() => setFocus(null), 1600);
  };
  const decide = (id: string, v: D) => {
    setD((x) => ({ ...x, [id]: v }));
    track("approval_decided", { demo: true, item: id, decision: v });
  };

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-16">
      {/* phone */}
      <figure className="mx-auto w-full max-w-[340px] rounded-[44px] border-[10px] border-[#1a1f1c] bg-[#1a1f1c] shadow-[0_40px_100px_-30px_rgba(61,220,151,.35)] lg:sticky lg:top-28">
        <div className="flex min-h-[560px] flex-col rounded-[34px] bg-white px-5 pb-6 pt-4 text-ink">
          <div aria-hidden className="flex justify-between label text-xs text-ink/60"><span>8:00</span><span>●●● ▮</span></div>
          <p className="mt-6 display text-[28px] tracking-[-0.04em]">Good morning.</p>
          <p className="mt-1 text-[13px] text-ink/60">Tuesday · Demo brand</p>
          <dl className="mt-5 border-t border-line">
            {([["Orders yesterday", "214", "verified"], ["Profit after ads", "₹38,200", "estimated"], ["Returns (RTO)", "11%", "verified"]] as const).map(([k, v, s]) => (
              <div key={k} className="flex items-baseline justify-between border-b border-line py-3.5">
                <dt className="text-sm text-ink/70">{k}</dt>
                <dd className="display text-[22px] tracking-[-0.03em]">{v}<StatusGlyph s={s} /></dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 label text-[13px] text-ink/70" aria-live="polite">{left ? `${left} need${left === 1 ? "s" : ""} you` : "All done for today ✓"}</p>
          <ul>
            {ITEMS.map((it) => {
              const s = d[it.id];
              return (
                <li key={it.id}>
                  <button type="button" onClick={() => open(it.id)} className="flex w-full items-center justify-between gap-3 border-b border-line py-3 text-left text-[14.5px] font-semibold leading-snug hover:text-blue">
                    <span className={s ? "text-ink/60 line-through decoration-ink/30" : ""}>{it.short}</span>
                    {s === "approved" ? <span className="text-xs text-blue">✓</span> : s === "skipped" ? <span className="text-xs text-ink/60">later</span> : <span aria-hidden className="size-2 shrink-0 rounded-full bg-blue" />}
                  </button>
                </li>
              );
            })}
          </ul>
          <figcaption className="mt-auto pt-5 label text-[11px] text-ink/60">Demo brand. Sample numbers.</figcaption>
        </div>
      </figure>

      {/* inbox */}
      <div>
        <ul className="space-y-4">
          {ITEMS.map((it) => {
            const s = d[it.id];
            return (
              <li
                key={it.id}
                ref={(el) => { refs.current[it.id] = el; }}
                className={`rounded-2xl border bg-white p-6 text-ink transition-[box-shadow,border-color,opacity] duration-300 sm:p-7 ${focus === it.id ? "border-signal shadow-[0_0_0_4px_rgba(61,220,151,.35)]" : "border-transparent"} ${s === "skipped" ? "opacity-60" : ""}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="label text-xs text-ink/70">{it.flow}</p>
                  {it.amount && <p className="label text-sm">{it.amount}</p>}
                </div>
                <h3 className="mt-2 display text-[22px] leading-snug">{it.title}</h3>
                <p className="mt-1.5 text-base text-ink/70">{it.why}</p>
                <div className="mt-5 min-h-[44px]" aria-live="polite">
                  {!s && (
                    <div className="flex items-center gap-5">
                      <button type="button" data-approve onClick={() => decide(it.id, "approved")} className="btn h-11 bg-blue px-6 text-white hover:bg-blue-deep">Approve</button>
                      <button type="button" onClick={() => decide(it.id, "skipped")} className="text-[15px] font-medium text-ink/70 underline underline-offset-4 hover:text-ink">Not now</button>
                    </div>
                  )}
                  {s === "skipped" && <p className="label text-sm text-ink/70">Skipped. Nothing was changed.</p>}
                  {s === "approved" && (
                    <ol className="flex flex-wrap items-center gap-x-3 gap-y-1 label text-sm">
                      {it.steps.map((st, i) => {
                        const last = i === it.steps.length - 1;
                        const tone = !last ? "text-ink/60" : it.end === "verified" ? "font-semibold text-blue" : "font-semibold text-amber";
                        return (
                          <li key={st} className={`animate-stamp ${tone}`} style={{ animationDelay: `${120 + i * 420}ms` }}>
                            {i > 0 && <span aria-hidden className="mr-3 text-ink/30">→</span>}
                            {st}{last && it.end === "verified" && " ✓"}
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        <div className="mt-4 flex items-center justify-between label text-[13px] text-white/75">
          <span>Every decision is logged: who, when, why.</span>
          <button type="button" onClick={() => setD({})} className="text-white underline underline-offset-4">Reset</button>
        </div>
      </div>
    </div>
  );
}
