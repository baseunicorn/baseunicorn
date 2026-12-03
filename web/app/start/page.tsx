import type { Metadata } from "next";
import Link from "next/link";
import { PageHero, Shell } from "@/components/page-shell";

export const metadata: Metadata = { title: "Start", description: "Get a free brand kit for your idea, or audit the brand you already run." };

const DOORS = [
  { href: "/start/idea", tag: "Door A · Aspiring founders", title: "I have an idea", desc: "Names with trademark and domain checks, positioning, spec, cost-to-MRP, cited compliance, suppliers, channels and a 30-day launch plan.", cta: "Build my brand kit", lines: ["$ idea: protein coffee", "→ 9 departments briefed", "→ kit ready in ~2 min"] },
  { href: "/start/brand", tag: "Door B · Running brands", title: "I have a brand", desc: "Paste your store URL or upload a label. Get an audit: label compliance, margin, RTO risk, listing quality and growth gaps.", cta: "Audit my brand", lines: ["$ audit: calmora.in", "→ label check: FIX REQUIRED", "→ RTO 28% · CM2 29%"] },
];

export default function StartPage() {
  return (
    <Shell>
      <PageHero lead="Pick Your" hl="Door" sub="Both are free. Neither needs a card. Sign up only when you want to save the kit." />
      <div className="wrap grid gap-4 pb-24 md:grid-cols-2">
        {DOORS.map((d) => (
          <Link key={d.href} href={d.href} className="glow-card group flex h-full flex-col gap-3 p-3">
            <>
              <div className="relative isolate flex h-[220px] items-center justify-center overflow-hidden rounded-xl border border-line bg-paper-2">
                <div aria-hidden className="absolute inset-0 -z-10 [background-image:radial-gradient(rgba(20,19,15,.12)_1px,transparent_1.2px)] [background-size:14px_14px]" />
                <div className="rounded-xl border border-line bg-white px-5 py-4 label text-[13px] leading-6 text-ink shadow-[0_18px_40px_-24px_rgba(20,19,15,0.35)]">
                  {d.lines.map((l, i) => <div key={l} className={i === 0 ? "text-ink" : "text-ink-2"}>{i === 0 ? <><span className="text-accent">$</span>{l.slice(1)}</> : <><span className="text-accent-2">→</span>{l.slice(1)}</>}</div>)}
                </div>
              </div>
              <div className="flex flex-1 flex-col gap-4 p-3">
                <p className="eyebrow text-accent-ink">{d.tag}</p>
                <h2 className="display text-[38px] leading-[1.05] text-ink">{d.title}</h2>
                <p className="text-[15px] leading-[1.6] text-ink-2">{d.desc}</p>
                <span className="btn btn-ink mt-auto self-start">{d.cta} <span className="arrow">→</span></span>
              </div>
            </>
          </Link>
        ))}
      </div>
    </Shell>
  );
}
