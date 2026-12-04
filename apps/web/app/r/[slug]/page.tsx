import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { runAudit } from "@baseunicorn/core/audit/index";
import type { AuditOutput } from "@baseunicorn/core/audit/schemas";
import { runFreeTool } from "@baseunicorn/core/free/index";
import type { DomainOutput, IdentityOutput, NamesOutput, TrademarkOutput } from "@baseunicorn/core/free/schemas";
import { SaveResult, ShareBar, TrackView } from "@/components/free/funnel";
import { IdentityResult } from "@/components/free/identity-result";
import { AuditResult, DomainResult, NamesResult, TrademarkResult } from "@/components/free/results";
import { NextStep } from "@/components/free/tool-page";
import { PageHero, Shell } from "@/components/page-shell";
import { loadResult, toolCache } from "@/lib/free";

export const dynamic = "force-dynamic";

type In = { name?: string; idea?: string; url?: string; country: string; category: string; amazon?: { title: string } };

/** Stored results come back as saved; stateless-preview slugs are recomputed (no model call, no network for Amazon). */
async function resolve(slug: string) {
  const r = await loadResult(slug).catch(() => null);
  if (!r) return null;
  if (r.output) return { kind: r.kind, input: r.input as In, output: r.output };
  try {
    if (r.kind === "audit") return { kind: r.kind, input: r.input as In, output: (await runAudit(r.input, { call: null })).output as unknown };
    const x = await runFreeTool(r.kind, r.input, { call: null, cache: toolCache() });
    return { kind: r.kind, input: x.input as In, output: x.output };
  } catch {
    return null;
  }
}

const TITLE = { names: "Brand name ideas", domain: "Domain check", trademark: "Trademark knockout", identity: "Brand identity", audit: "Store audit" } as const;

function heading(kind: keyof typeof TITLE, input: In, output: unknown) {
  if (kind === "names") return { lead: "Names For", hl: input.idea ?? "your product" };
  if (kind === "audit") return { lead: "Audit Of", hl: (output as AuditOutput).store.name };
  return { lead: `${TITLE[kind]}:`, hl: input.name ?? "" };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const r = await resolve(slug);
  if (!r) return { title: "Result not found", robots: { index: false } };
  const h = heading(r.kind, r.input, r.output);
  return { title: `${h.lead} ${h.hl} · ${TITLE[r.kind]}`, description: "Made with BaseUnicorn's free tools for consumer brands.", robots: { index: false } };
}

export default async function ResultPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = await resolve(slug);
  if (!r) notFound();
  const h = heading(r.kind, r.input, r.output);
  const name = r.kind === "names" ? undefined : r.kind === "audit" ? undefined : r.input.name;
  return (
    <Shell>
      <TrackView kind={r.kind} slug={slug} />
      <PageHero eyebrow={`${TITLE[r.kind]} · free tool`} lead={h.lead} hl={h.hl} align="left" />
      <div className="wrap space-y-8 pb-24 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">Anyone with this link can see this result.</p>
          <ShareBar path={`/r/${slug}`} kind={r.kind} />
        </div>
        {r.kind === "names" && <NamesResult out={r.output as NamesOutput} input={r.input} />}
        {r.kind === "domain" && <DomainResult out={r.output as DomainOutput} input={r.input} />}
        {r.kind === "trademark" && <TrademarkResult out={r.output as TrademarkOutput} input={r.input} />}
        {r.kind === "identity" && <IdentityResult out={r.output as IdentityOutput} />}
        {r.kind === "audit" && <AuditResult out={r.output as AuditOutput} />}
        <SaveResult slug={slug} kind={r.kind} />
        <NextStep kind={r.kind} name={name} />
      </div>
    </Shell>
  );
}
