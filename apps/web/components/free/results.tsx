import Link from "next/link";
import type { AuditOutput } from "@baseunicorn/core/audit/schemas";
import type { DomainOutput, NamesOutput, TrademarkOutput } from "@baseunicorn/core/free/schemas";
import { formatMinor } from "@baseunicorn/core/money";
import { workflowAvailability } from "@/lib/availability";
import { WORKFLOWS } from "@/lib/workflow-copy";
import { FunnelLink } from "./funnel";

/** Audit areas a Run Pack workflow keeps fixed. Listing and label work stays with the founder (and Shopify's own tools). */
const AREA_WORKFLOW: Record<string, string> = { returns: "orders.cod-risk", pricing: "finance.daily-pnl" };

function AreaNext({ area }: { area: string }) {
  const w = WORKFLOWS.find((x) => x.key === AREA_WORKFLOW[area]);
  if (!w) return null;
  const early = workflowAvailability(w.def).status === "early";
  return (
    <p className="mt-3 text-sm text-ink/70">
      Kept in check every day by <Link href={`/workflows#${w.slug}`} className="font-semibold text-ink underline underline-offset-4">{w.title}</Link>{" "}
      <span className="label text-[13px]">({early ? "early access" : "building"})</span>
    </p>
  );
}

const q = (o: Record<string, string>) => new URLSearchParams(o).toString();

const STATUS = {
  available: { text: "Available", cls: "bg-mint-soft text-mint" },
  taken: { text: "Taken", cls: "bg-rose-soft text-rose" },
  unknown: { text: "Check by hand", cls: "bg-amber-soft text-amber" },
} as const;
const RISK = { low: "bg-mint-soft text-mint", medium: "bg-amber-soft text-amber", high: "bg-rose-soft text-rose" } as const;
const SEV = { high: "bg-rose-soft text-rose", medium: "bg-amber-soft text-amber", low: "bg-paper-3 text-ink" } as const;

export function NamesResult({ out, input }: { out: NamesOutput; input: { country: string; category: string } }) {
  return (
    <div className="space-y-6">
      <ol className="grid gap-3 sm:grid-cols-2">
        {out.candidates.map((c, i) => (
          <li key={c.name} className="ui-card flex flex-col gap-3 p-5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="display text-[24px] text-ink">{c.name}</span>
              <span className="label text-xs text-ink/60">{String(i + 1).padStart(2, "0")}</span>
            </div>
            <p className="text-sm text-muted">{c.rationale}</p>
            <div className="mt-auto flex flex-wrap gap-1.5 text-xs">
              <FunnelLink from="names" to="domain" className="tab !h-8 !text-xs" href={`/tools/domain-name-checker?${q({ name: c.name, country: input.country })}`}>Domains</FunnelLink>
              <FunnelLink from="names" to="trademark" className="tab !h-8 !text-xs" href={`/tools/trademark-check?${q({ name: c.name, country: input.country, category: input.category })}`}>Trademark</FunnelLink>
              <FunnelLink from="names" to="identity" className="tab !h-8 !text-xs" href={`/tools/brand-identity-generator?${q({ name: c.name, category: input.category, country: input.country })}`}>Colours &amp; fonts</FunnelLink>
            </div>
          </li>
        ))}
      </ol>
      {out.rejected.length > 0 && (
        <details className="rounded-[14px] border border-hair bg-canvas px-5 py-3 text-sm">
          <summary className="cursor-pointer font-semibold">Names we filtered out ({out.rejected.length})</summary>
          <ul className="mt-2 space-y-1 text-muted">{out.rejected.map((r) => <li key={r.name}><span className="text-ink">{r.name}</span> · {r.reason}</li>)}</ul>
        </details>
      )}
    </div>
  );
}

export function DomainResult({ out, input }: { out: DomainOutput; input: { country: string } }) {
  return (
    <div className="space-y-6">
      <div className="ui-card overflow-hidden">
        {out.checks.map((c) => (
          <div key={c.domain} className="flex flex-col gap-2 border-b border-line px-5 py-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="display break-all text-[20px] text-ink">{c.domain}</p>
              <p className="mt-1 text-sm text-muted">{c.note}{c.registrar ? ` Registrar: ${c.registrar.replace(/\.$/, "")}.` : ""}</p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <span className={`chip ${STATUS[c.status].cls}`}>{STATUS[c.status].text}</span>
              <a className="text-sm underline" href={c.checkUrl} target="_blank" rel="noopener noreferrer">Verify</a>
            </div>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted">Live lookups over RDAP, the registries&apos; official data service, cached for 24 hours. &quot;Available&quot; means not registered right now; buy it from any registrar before you print anything.</p>
      <FunnelLink from="domain" to="trademark" className="btn btn-secondary !h-auto min-h-11 max-w-full !whitespace-normal py-2.5 text-left" href={`/tools/trademark-check?${q({ name: out.name, country: input.country })}`}>Next: trademark knockout for {out.name} →</FunnelLink>
    </div>
  );
}

export function TrademarkResult({ out, input }: { out: TrademarkOutput; input: { country: string; category: string } }) {
  return (
    <div className="space-y-6">
      <div className="ui-card p-5">
        <div className="flex flex-wrap items-center gap-3">
          <span className={`chip !text-sm ${RISK[out.risk]}`}>{out.risk} risk</span>
          <span className="label text-sm text-muted">{out.label}</span>
        </div>
        <p className="mt-3 text-sm">
          Closest known brand in this category: {out.matches[0] ? <><strong>{out.matches[0].brand}</strong> ({out.matches[0].score}/100, {out.matches[0].why.toLowerCase()})</> : "none above 55/100"}. Classes to search: <strong>{out.classes}</strong>.
        </p>
        {out.matches.length > 1 && <ul className="mt-3 flex flex-wrap gap-1.5">{out.matches.slice(1).map((m) => <li key={m.brand} className="chip">{m.brand} · {m.score}</li>)}</ul>}
        {out.descriptive.map((d) => <p key={d} className="mt-3 text-sm text-amber">{d}</p>)}
      </div>
      <div className="ui-card overflow-hidden">
        <div className="border-b border-hair px-5 py-3 text-[13px] font-semibold text-fg">Search the official registries</div>
        {out.registries.map((r) => (
          <a key={r.url} href={r.url} target="_blank" rel="noopener noreferrer" className="block border-b border-line px-5 py-4 transition-colors last:border-b-0 hover:bg-canvas">
            <span className="display text-[17px] text-ink">{r.registry} ↗</span>
            <span className="mt-1 block text-sm text-muted">{r.how}</span>
          </a>
        ))}
      </div>
      <ol className="list-decimal space-y-2 pl-5 text-sm">{out.nextSteps.map((s) => <li key={s}>{s}</li>)}</ol>
      <p className="text-xs text-muted">We compare against a short list of well-known brands only. This is a first screen to drop obvious clashes, not legal advice or a clearance search.</p>
      <FunnelLink from="trademark" to="identity" className="btn btn-secondary !h-auto min-h-11 max-w-full !whitespace-normal py-2.5 text-left" href={`/tools/brand-identity-generator?${q({ name: out.name, category: input.category, country: input.country })}`}>Next: colours, fonts and a wordmark for {out.name} →</FunnelLink>
    </div>
  );
}

export function AuditResult({ out }: { out: AuditOutput }) {
  const by = (a: string) => out.findings.filter((f) => f.area === a);
  const AREAS: [string, string][] = [["listing", "Listing quality"], ["pricing", "Price and margin"], ["compliance", "Label and claims"], ["returns", "Returns and RTO risk"], ["growth", "Growth gaps"]];
  return (
    <div className="space-y-8">
      <div className="grid gap-3 sm:grid-cols-[200px_1fr]">
        <div className="ui-card flex flex-col items-center justify-center p-6">
          <span className="display text-[56px] leading-none text-ink">{out.score}</span>
          <span className="mt-2 text-xs text-fg-2">out of 100</span>
        </div>
        <div className="ui-card p-6">
          <p className="display text-[22px] leading-snug text-ink">{out.summary.headline}</p>
          <p className="mt-2 text-sm text-muted">{out.summary.body}</p>
          {out.summary.firstFixes.length > 0 && (
            <ol className="mt-4 space-y-1.5 text-sm">{out.summary.firstFixes.map((f, i) => <li key={f} className="flex gap-3"><span className="label text-ink/60">{i + 1}</span><span>{f}</span></li>)}</ol>
          )}
        </div>
      </div>

      {out.margin && (
        <div className="ui-card p-5">
          <p className="text-[13px] font-medium text-amber">≈ Margin estimate · {out.margin.channel}</p>
          <p className="mt-2 text-sm">
            Median price <strong>{formatMinor(out.margin.medianPriceMinor, out.margin.currency)}</strong> → about <strong>{out.margin.cm2Pct}%</strong> left after product, packaging, fees, shipping, returns and ads{" "}
            <span className={`chip ${out.margin.verdict === "healthy" ? "bg-mint-soft text-mint" : out.margin.verdict === "thin" ? "bg-amber-soft text-amber" : "bg-rose-soft text-rose"}`}>{out.margin.verdict}</span>
          </p>
          <p className="mt-2 text-xs text-muted">{out.margin.assumptions}</p>
        </div>
      )}

      {AREAS.map(([key, title]) => {
        const list = by(key);
        if (!list.length) return null;
        return (
          <section key={key}>
            <h2 className="display mb-3 text-[22px] text-ink">{title} <span className="text-ink/60">· {list.length}</span></h2>
            <div className="ui-card overflow-hidden">
              {list.map((f) => (
                <article key={f.id} className="border-b border-line p-5 last:border-b-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`chip ${SEV[f.severity]}`}>{f.severity}</span>
                    <h3 className="font-semibold text-ink">{f.title}</h3>
                  </div>
                  <p className="mt-2 text-sm text-muted">{f.evidence}</p>
                  <p className="mt-2 text-sm"><strong>Fix:</strong> {f.fix}</p>
                </article>
              ))}
            </div>
            <AreaNext area={key} />
            {key === "compliance" && out.compliance && <p className="mt-2 text-xs text-muted">{out.compliance.note} Packs: {out.compliance.packs.join(", ")}. Automated check, not legal advice.</p>}
          </section>
        );
      })}
      {out.findings.length === 0 && <p className="text-sm">No gaps found in what we could read.</p>}
      {out.notes.length > 0 && <ul className="space-y-1 text-xs text-muted">{out.notes.map((n) => <li key={n}>· {n}</li>)}</ul>}
    </div>
  );
}
