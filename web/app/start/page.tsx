import type { Metadata } from "next";
import Link from "next/link";
import { PageHero, Shell } from "@/components/page-shell";
import { PixelField } from "@/components/pixels";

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
              <div className="relative isolate flex h-[220px] items-center justify-center overflow-hidden rounded-xl border border-white/[0.06] bg-[radial-gradient(120%_90%_at_50%_0%,rgba(139,123,255,0.18),transparent_70%)]">
                <PixelField aurora={false} />
                <div className="rounded-xl border border-white/10 bg-void-2/80 px-5 py-4 label text-sm text-white shadow-[0_20px_50px_-20px_rgba(139,123,255,0.6)] backdrop-blur">
                  {d.lines.map((l, i) => <div key={l} className={i === 0 ? "text-accent-2" : "text-white/70"}>{l}</div>)}
                </div>
              </div>
              <div className="flex flex-1 flex-col gap-4 p-3">
                <p className="eyebrow text-ink/40">{d.tag}</p>
                <h2 className="display text-[32px] leading-[1.15] text-ink">{d.title}</h2>
                <p className="text-sm leading-[1.5] text-ink/60">{d.desc}</p>
                <span className="btn btn-ink mt-auto self-start">{d.cta} →</span>
              </div>
            </>
          </Link>
        ))}
      </div>
    </Shell>
  );
}
