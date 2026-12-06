import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { EarlyAccess } from "@/components/kit/early-access";
import { Trace } from "@/components/kit/trace";
import { PageHero, SectionHead, SiteShell } from "@/components/page-shell";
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
    <SiteShell>
      <PageHero
        kicker="The work"
        title="Twelve jobs, done every day."
        grey="Each one checked."
        sub="They run between your tools, ask you before anything that matters, and confirm the result in the tool where it happened."
      >
        <p className="mt-8 max-w-[640px] text-[15px] leading-[1.9] text-white/70">
          <span className="font-semibold text-white">Where we are:</span> we&apos;re building these with our first brands. A job shows <StatusTag s="early" /> once every tool it needs is ready, and <StatusTag s="building" /> until then, with what it&apos;s waiting for.
        </p>
      </PageHero>

      {GROUPS.map((g, gi) => (
        <section key={g.id} aria-labelledby={`g-${g.id}`} className={`py-16 sm:py-24 ${gi % 2 ? "bg-canvas" : ""}`}>
          <div className="wrap">
            <SectionHead id={`g-${g.id}`} n={String(gi + 1).padStart(2, "0")} name={`${WORKFLOWS.filter((w) => w.group === g.id).length} jobs`} title={g.title} />
            <ul className="mt-10 space-y-4">
              {WORKFLOWS.filter((w) => w.group === g.id).map((w) => {
                const a = workflowAvailability(w.def);
                return (
                  <li key={w.key} id={w.slug} className="ui-card grid scroll-mt-24 gap-8 p-5 sm:p-8 lg:grid-cols-2 lg:gap-14">
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="display text-[22px] text-fg sm:text-[26px]">{w.title}</h3>
                        <StatusTag s={a.status} />
                      </div>
                      <p className="mt-3 max-w-md text-[17px] leading-relaxed text-fg">{w.line}</p>
                      <p className="kicker mt-4">{w.when}</p>
                      <p className="mt-5 text-sm leading-relaxed text-fg-2">
                        Needs{" "}
                        {a.needs.map((n, i) => (
                          <span key={n.key}>
                            {i > 0 && ", "}
                            <span className="font-semibold text-fg">{n.name}</span> <span className="text-[13px]">({n.label})</span>
                          </span>
                        ))}
                      </p>
                    </div>
                    <div className="border-t border-hair pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
                      <p className="kicker mb-3">Step by step</p>
                      <Trace rows={traceOf(w.def.steps, w.steps)} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      ))}

      <section className="border-t border-hair py-16 sm:py-24" aria-labelledby="wave2">
        <div className="wrap">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="wave2" className="display text-[30px] text-fg sm:text-[40px]">After these</h2>
            <StatusTag s="soon" />
          </div>
          <ul className="mt-8 grid gap-x-10 border-t border-hair sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(WAVE_2_TITLES).map(([k, t]) => <li key={k} className="border-b border-hair py-4 text-[16px] text-fg">{t}</li>)}
          </ul>
          <p className="mt-6 text-[15px] text-fg-2">Quick-commerce and marketplaces come in by report upload first. <Link href="/trust" className="inline-flex items-center gap-1 font-semibold text-brand hover:underline hover:underline-offset-4">How we connect to your tools <ArrowRight aria-hidden className="size-4" /></Link></p>
        </div>
      </section>

      <section id="early-access" className="scroll-mt-16 bg-paper-warm py-16 sm:py-24">
        <div className="wrap grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="display text-[36px] text-fg sm:text-[52px]">Run them on your brand.</h2>
            <p className="mt-5 max-w-[420px] text-[17px] leading-relaxed text-fg-2">We&apos;re inviting live Shopify brands in small groups.</p>
          </div>
          <div className="lg:col-span-7"><EarlyAccess source="workflows" /></div>
        </div>
      </section>
    </SiteShell>
  );
}
