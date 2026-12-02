import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/header";

export const metadata: Metadata = { title: "Start", description: "Get a free brand kit for your idea, or audit the brand you already run." };

export default function StartPage() {
  return (
    <>
      <Header />
      <main className="flex-1 container-x py-14 sm:py-20">
        <div className="eyebrow text-muted">Step 1 of 2</div>
        <h1 className="display mt-4 text-6xl sm:text-7xl">Which door?</h1>
        <div className="mt-10 grid md:grid-cols-2 gap-4">
          <Link href="/start/idea" className="group rounded-[1.6rem] bg-ink text-paper p-7 sm:p-9 relative overflow-hidden min-h-[20rem] flex flex-col">
            <div aria-hidden className="absolute inset-0 halftone text-saffron/20 [mask-image:linear-gradient(135deg,transparent_40%,#000)]" />
            <span className="eyebrow text-saffron relative">Door A · for aspiring founders</span>
            <h2 className="display text-5xl sm:text-6xl mt-auto relative">I have an <em className="text-saffron">idea.</em></h2>
            <p className="mt-3 text-paper/70 relative max-w-md">Names, positioning, spec, cost-to-MRP, compliance, suppliers, channels and a 30-day launch plan.</p>
            <span className="mt-6 btn btn-saffron self-start relative group-hover:translate-x-1">Build my brand kit →</span>
          </Link>
          <Link href="/start/brand" className="group rounded-[1.6rem] ledger p-7 sm:p-9 relative overflow-hidden min-h-[20rem] flex flex-col">
            <div aria-hidden className="absolute inset-0 halftone text-ink/[0.06]" />
            <span className="eyebrow text-muted relative">Door B · for running brands</span>
            <h2 className="display text-5xl sm:text-6xl mt-auto relative">I have a <em>brand.</em></h2>
            <p className="mt-3 text-muted relative max-w-md">Paste your store URL or upload a label. Get an audit: label compliance, margin, RTO risk, listing quality and growth gaps.</p>
            <span className="mt-6 btn btn-ink self-start relative group-hover:translate-x-1">Audit my brand →</span>
          </Link>
        </div>
      </main>
    </>
  );
}
