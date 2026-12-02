import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/header";
import { IdeaForm } from "@/components/idea-form";

export const metadata: Metadata = { title: "Brand kit for your idea" };

export default function IdeaPage() {
  return (
    <>
      <Header />
      <main className="flex-1 container-x py-12 sm:py-16 grid lg:grid-cols-[1.3fr_1fr] gap-12">
        <div>
          <Link href="/start" className="font-mono text-xs text-muted hover:text-ink">← back</Link>
          <div className="eyebrow text-muted mt-6">Door A · Idea</div>
          <h1 className="display mt-3 text-5xl sm:text-6xl">Tell us the idea.</h1>
          <p className="mt-3 text-muted max-w-xl">One line is enough. Nine departments will turn it into a brand kit you can share.</p>
          <div className="mt-10"><IdeaForm /></div>
        </div>
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-[1.4rem] bg-ink text-paper p-7">
            <div className="eyebrow text-saffron">What you&apos;ll get</div>
            <ol className="mt-5 space-y-3.5">
              {["Product & customer", "3 names with domain + trademark checks", "Positioning & one-line pitch", "Spec & BOM draft", "Cost-to-MRP by channel", "Cited compliance checklist", "Supplier shortlist", "Channel plan", "30-day launch plan"].map((x, i) => (
                <li key={x} className="flex gap-3 text-sm"><span className="font-mono text-saffron w-5">{String(i + 1).padStart(2, "0")}</span>{x}</li>
              ))}
            </ol>
          </div>
        </aside>
      </main>
    </>
  );
}
