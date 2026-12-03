import type { Metadata } from "next";
import { IdeaForm } from "@/components/idea-form";
import { PageHero, Shell } from "@/components/page-shell";

export const metadata: Metadata = { title: "Brand kit for your idea" };

const GETS = ["Who buys it and why", "3 names · web address + trademark check", "Your one-line pitch", "Product spec a factory can quote", "Where every rupee goes, by channel", "Licences & label rules, with sources", "Factories, labs & packaging to call", "Where to sell first", "30-day launch plan"];

export default function IdeaPage() {
  return (
    <Shell>
      <PageHero lead="Tell Us The" hl="Idea" sub="One line is enough, like \u201cprotein coffee for gym-goers\u201d. Nine AI departments turn it into a brand kit you can share, in about two minutes." />
      <div className="wrap grid gap-8 pb-24 pt-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="border border-line bg-white p-5 sm:p-8"><IdeaForm /></div>
        <aside className="lg:sticky lg:top-6 self-start border border-line bg-paper-2">
          <div className="border-b border-line bg-ink px-5 py-3 label text-sm text-white">What you&apos;ll get</div>
          <ol>
            {GETS.map((x, i) => (
              <li key={x} className="flex h-12 items-center gap-3 border-b border-line px-5 text-sm last:border-b-0">
                <span className="label text-xs text-ink/40 w-5">{String(i + 1).padStart(2, "0")}</span>
                <span className="display text-[15px] text-ink">{x}</span>
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </Shell>
  );
}
