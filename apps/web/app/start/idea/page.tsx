import type { Metadata } from "next";
import { IdeaForm } from "@/components/idea-form";
import { PageHero, SiteShell } from "@/components/page-shell";

export const metadata: Metadata = { title: "Brand kit for your idea" };

const GETS = ["Who buys it and why", "3 names · web address + trademark check", "Your one-line pitch", "Product spec a factory can quote", "Where every rupee goes, by channel", "Licences & label rules, with sources", "Factories, labs & packaging to call", "Where to sell first", "30-day launch plan"];

export default function IdeaPage() {
  return (
    <SiteShell>
      <PageHero kicker="Starting a brand" title="Tell us the idea." grey="We'll build the kit." sub="One line is enough, like “protein coffee for gym-goers”. We turn it into a brand kit you can share, in about two minutes." />
      <div className="wrap grid gap-6 py-12 sm:py-16 lg:grid-cols-12 lg:gap-10">
        <div className="ui-card p-5 sm:p-8 lg:col-span-8"><IdeaForm /></div>
        <aside className="self-start lg:sticky lg:top-24 lg:col-span-4">
          <p className="kicker">What you&apos;ll get</p>
          <ol className="mt-4 divide-y divide-hair border-y border-hair">
            {GETS.map((x, i) => (
              <li key={x} className="flex items-center gap-4 py-3 text-[15px] text-fg">
                <span className="kicker w-5 shrink-0 text-brand">{String(i + 1).padStart(2, "0")}</span>
                <span>{x}</span>
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </SiteShell>
  );
}
