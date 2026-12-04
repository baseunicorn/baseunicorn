import type { Metadata } from "next";
import Link from "next/link";
import { Nubs } from "@/components/highlight";
import { PageHero, Shell } from "@/components/page-shell";
import { PixelField } from "@/components/pixels";

export const metadata: Metadata = { title: "Start", description: "Already selling? Check your leaks, audit your store and get early access. Starting a brand? Get a free brand kit." };

const DOORS = [
  { href: "/start/brand", tag: "ALREADY SELLING", title: "I already sell", desc: "See what COD returns cost you, audit your store, and get early access to the daily work between your tools.", cta: "Start here", lines: ["Leak check · free", "Store audit · free", "Early access · workflows"] },
  { href: "/start/idea", tag: "STARTING A BRAND", title: "I have an idea", desc: "Get names, a price that leaves you a margin, the label rules you need, factories to call and a 30-day plan.", cta: "Build my brand kit", lines: ["Idea: protein coffee", "→ names, price, label rules", "→ your kit in about 2 min"] },
];

export default function StartPage() {
  return (
    <Shell>
      <PageHero lead="Pick Your" hl="Door" sub="Both are free. Neither needs a card." />
      <div className="wrap grid gap-4 pb-24 md:grid-cols-2">
        {DOORS.map((d) => (
          <Link key={d.href} href={d.href} className="hatch-card group">
            <div className="hatch-face flex h-full flex-col gap-3 border border-line bg-white p-3">
              <div className="relative isolate flex h-[220px] items-center justify-center overflow-hidden border border-white/20 bg-blue">
                <PixelField seed={d.href.length} crown={false} />
                <Nubs tone="light" size={5} />
                <div className="border border-white/20 bg-white/10 px-5 py-4 label text-sm text-white backdrop-blur-[2px]">
                  {d.lines.map((l) => <div key={l}>{l}</div>)}
                </div>
              </div>
              <div className="flex flex-1 flex-col gap-4 p-3">
                <p className="label text-sm font-medium text-ink/70">{d.tag}</p>
                <h2 className="display text-[32px] leading-[1.15] tracking-[-0.03em] text-ink">{d.title}</h2>
                <p className="text-base leading-[1.5] text-ink/70">{d.desc}</p>
                <span className="btn btn-ink mt-auto self-start">{d.cta} →</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </Shell>
  );
}
