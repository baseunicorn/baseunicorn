import type { Metadata } from "next";
import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { PageHero, SiteShell } from "@/components/page-shell";

export const metadata: Metadata = { title: "Start", description: "Already selling? Check your leaks, audit your store and get early access. Starting a brand? Get a free brand kit." };

const DOORS = [
  { href: "/start/brand", n: "01", tag: "Already selling", title: "I already sell", desc: "See what cash-on-delivery returns cost you, audit your store, and get early access to the daily work between your tools.", cta: "Start here", lines: ["Leak check, free", "Store audit, free", "Early access to the daily jobs"] },
  { href: "/start/idea", n: "02", tag: "Starting a brand", title: "I have an idea", desc: "Get names, a price that leaves you a margin, the label rules you need, factories to call and a 30-day plan.", cta: "Build my brand kit", lines: ["Names and a price", "Label rules, with sources", "Your kit in about two minutes"] },
];

export default function StartPage() {
  return (
    <SiteShell>
      <PageHero kicker="Start" title="Pick where you are." grey="Both are free." sub="Neither needs a card." />
      <div className="wrap grid gap-4 py-12 sm:py-16 md:grid-cols-2 md:gap-6">
        {DOORS.map((d) => (
          <Link key={d.href} href={d.href} className="ui-card card-link group flex flex-col p-6 sm:p-8">
            <p className="kicker"><span className="text-brand">{d.n}</span>&nbsp;&nbsp;{d.tag}</p>
            <h2 className="display mt-5 text-[30px] text-fg sm:text-[36px]">{d.title}</h2>
            <p className="mt-3 text-[16px] leading-relaxed text-fg-2">{d.desc}</p>
            <ul className="mt-6 space-y-2.5 border-t border-hair pt-6">
              {d.lines.map((l) => <li key={l} className="flex items-center gap-2.5 text-[15px] text-fg"><Check aria-hidden className="size-4 text-brand" strokeWidth={2.5} />{l}</li>)}
            </ul>
            <span className="btn btn-primary mt-8 self-start">{d.cta} <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" /></span>
          </Link>
        ))}
      </div>
    </SiteShell>
  );
}
