import type { Metadata } from "next";
import Link from "next/link";
import { Nubs } from "@/components/highlight";
import { PageHero, Shell } from "@/components/page-shell";
import { PixelField } from "@/components/pixels";

export const metadata: Metadata = { title: "Start", description: "Starting a brand? Get a free brand kit. Already selling? Get a free store audit and early access to the ops agents." };

const DOORS = [
  { href: "/start/idea", tag: "STARTING A BRAND · LIVE TODAY", title: "I have an idea", desc: "Not selling yet? Get names, a price that leaves you a margin, the licences and label rules you need, factories to call and a 30-day plan.", cta: "Build my brand kit", lines: ["Idea: protein coffee", "→ 9 departments get to work", "→ your kit is ready in ~2 min"] },
  { href: "/audit", tag: "ALREADY SELLING · LIVE TODAY", title: "I already sell", desc: "Running a store? Paste your Shopify store or Amazon listing for a free audit: what to fix first in listings, pricing, labels and returns. The ops agents that run your daily work are in early access.", cta: "Audit my store", lines: ["Store audit · free", "→ listings, pricing, margin", "→ label rules, returns risk", "→ what to fix first"] },
];

export default function StartPage() {
  return (
    <Shell>
      <PageHero lead="Pick Your" hl="Door" sub="Both are free and neither needs a card. Sign up only when you want to save your work." />
      <div className="wrap grid gap-4 pb-24 md:grid-cols-2">
        {DOORS.map((d) => (
          <Link key={d.href} href={d.href} className="hatch-card group">
            <div className="hatch-face flex h-full flex-col gap-3 border border-line bg-white p-3">
              <div className="relative isolate flex h-[220px] items-center justify-center overflow-hidden border border-white/20 bg-blue">
                <PixelField seed={d.href.length} crown={false} />
                <Nubs tone="light" size={5} />
                <div className="border border-white/20 bg-white/10 px-5 py-4 label text-sm text-white backdrop-blur-[2px]">
                  {d.lines.map((l, i) => <div key={l} className={i === 0 ? "" : "text-white/70"}>{l}</div>)}
                </div>
              </div>
              <div className="flex flex-1 flex-col gap-4 p-3">
                <p className="label text-sm font-medium text-ink/40">{d.tag}</p>
                <h2 className="display text-[32px] leading-[1.15] tracking-[-0.03em] text-ink">{d.title}</h2>
                <p className="text-sm leading-[1.5] text-ink/60">{d.desc}</p>
                <span className="btn btn-ink mt-auto self-start">{d.cta} →</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </Shell>
  );
}
