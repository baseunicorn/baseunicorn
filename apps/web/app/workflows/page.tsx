import type { Metadata } from "next";
import Link from "next/link";
import { EarlyAccess } from "@/components/kit/early-access";
import { Trace } from "@/components/kit/trace";
import { PageHero, Shell } from "@/components/page-shell";
import { StatusTag } from "@/components/status";
import { traceOf, workflowAvailability } from "@/lib/availability";
import { GROUPS, WAVE_2_TITLES, WORKFLOWS } from "@/lib/workflow-copy";

export const metadata: Metadata = {
  title: "Workflows for D2C brands: COD risk, failed deliveries, COD remittance, payouts",
  description: "The twelve daily jobs BaseUnicorn runs between Shopify, Shiprocket, Razorpay, Zoho and Meta. Each one asks before anything that matters and checks the result in the tool it touched.",
  alternates: { canonical: "/workflows" },
};

/**
 * Run Pack v1. Every label here is derived: status from core/integrations.ts, steps from
 * core/workflow-catalog.ts. Nothing on this page can claim more than the code does.
 */
export default function WorkflowsPage() {
  return (
    <Shell>
      <PageHero lead="Twelve jobs." hl="Each one checked." sub="They run between your tools, ask before anything that matters, and confirm the result where it happened." />

      <div className="wrap pb-10 pt-8">
        <p className="max-w-2xl text-base text-ink/70">
          <b className="text-ink">Where we are:</b> we&apos;re building these with our first brands. Each job shows <i>Early access</i> once every tool it needs is ready, and <i>Building</i> until then, with what it&apos;s waiting for.
        </p>
      </div>

      {GROUPS.map((g) => (
        <section key={g.id} aria-labelledby={`g-${g.id}`} className="wrap pb-16">
          <h2 id={`g-${g.id}`} className="display border-b border-ink pb-4 text-[26px] tracking-[-0.03em] sm:text-[32px]">{g.title}</h2>
          <ul>
            {WORKFLOWS.filter((w) => w.group === g.id).map((w) => {
              const a = workflowAvailability(w.def);
              return (
                <li key={w.key} id={w.slug} className="grid scroll-mt-6 gap-6 border-b border-line py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="display text-[24px] tracking-[-0.03em] sm:text-[28px]">{w.title}</h3>
                      <StatusTag s={a.status} />
                    </div>
                    <p className="mt-3 max-w-md text-lg leading-[1.5]">{w.line}</p>
                    <p className="mt-4 label text-sm text-ink/70">{w.when}</p>
                    <p className="mt-5 text-sm text-ink/70">
                      Needs{" "}
                      {a.needs.map((n, i) => (
                        <span key={n.key}>
                          {i > 0 && ", "}
                          <span className="font-semibold text-ink">{n.name}</span> <span className="label text-[13px]">({n.label})</span>
                        </span>
                      ))}
                    </p>
                  </div>
                  <Trace rows={traceOf(w.def.steps, w.steps)} />
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <section className="wrap pb-20" aria-labelledby="wave2">
        <div className="flex flex-wrap items-center gap-3 border-b border-ink pb-4">
          <h2 id="wave2" className="display text-[26px] tracking-[-0.03em] sm:text-[32px]">After these</h2>
          <StatusTag s="soon" />
        </div>
        <ul className="mt-6 grid gap-x-10 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(WAVE_2_TITLES).map(([k, t]) => <li key={k} className="text-base text-ink/80">{t}</li>)}
        </ul>
        <p className="mt-6 text-sm text-ink/70">Quick-commerce and marketplaces come in by report upload first. <Link href="/trust" className="underline underline-offset-4">How we connect to your tools →</Link></p>
      </section>

      <section id="early-access" className="bg-[#f6f6f4] py-20 lg:py-28">
        <div className="wrap max-w-[720px]">
          <h2 className="display text-[36px] leading-none tracking-[-0.045em] sm:text-[48px]">Run them on your brand.</h2>
          <p className="mb-10 mt-5 text-lg text-ink/70">We&apos;re inviting live Shopify brands in small groups.</p>
          <EarlyAccess source="workflows" />
        </div>
      </section>
    </Shell>
  );
}
