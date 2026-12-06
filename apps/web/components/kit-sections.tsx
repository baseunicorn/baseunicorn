"use client";
import { useMemo, useState } from "react";
import { categoryBySlug, countryByCode, formatMoney } from "@baseunicorn/core/catalog";
import type { AuditData, ChannelPlan, ComplianceData, LaunchPlan, Positioning, Spec, Summary, SupplierData } from "@baseunicorn/core/kit/engine";
import { buildCostModel, type CostModel } from "@baseunicorn/core/kit/costing";
import type { NameOption } from "@baseunicorn/core/kit/names";
import type { KitInput, KitSection } from "@baseunicorn/core/schemas";
import { MoneyBar } from "./money-bar";

const Bullets = ({ items }: { items: string[] }) => (
  <ul className="space-y-1.5">
    {items.map((x) => (
      <li key={x} className="flex gap-2 text-[0.95rem]"><span aria-hidden className="mt-[0.55rem] size-1.5 shrink-0 rounded-full bg-brand" /><span className="text-pretty">{x}</span></li>
    ))}
  </ul>
);
const H = ({ children }: { children: React.ReactNode }) => <div className="mb-2 text-[13px] font-medium text-fg-2">{children}</div>;
const ext = (url: string | null | undefined) => (url ? { href: url, target: "_blank", rel: "noreferrer" } : {});
const host = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return u;
  }
};

export function SummaryView({ d }: { d: Summary }) {
  return (
    <div className="space-y-5">
      <p className="display text-[26px] sm:text-[32px] leading-[1.1] text-ink text-balance">{d.headline}</p>
      <p className="text-muted text-pretty">{d.product}</p>
      <div className="grid sm:grid-cols-2 gap-5">
        <div><H>Customer</H><p className="text-[0.95rem]">{d.customer}</p><div className="mt-4"><H>Where they shop</H><div className="flex flex-wrap gap-1.5">{d.whereTheyShop.map((w) => <span key={w} className="chip">{w}</span>)}</div></div></div>
        <div><H>Pains</H><Bullets items={d.pains} /></div>
      </div>
      <div className="rounded-[12px] bg-amber-soft p-4"><H>Honest risks</H><Bullets items={d.risks} /></div>
    </div>
  );
}

export function NamesView({ d }: { d: { options: NameOption[] } }) {
  const tone = { available: "bg-mint-soft text-mint", taken: "bg-rose-soft text-rose", unknown: "bg-paper-2 text-muted" } as const;
  return (
    <div className="grid md:grid-cols-3 gap-3">
      {d.options.map((n, i) => (
        <div key={n.name} className={`rounded-[12px] border p-5 ${i === 0 ? "border-brand ring-1 ring-brand/20" : "border-hair"}`}>
          <div className="flex items-start justify-between gap-2">
            <div className="display text-[28px] leading-none break-words text-ink">{n.name}</div>
            <span className="font-mono text-xs text-muted">0{i + 1}</span>
          </div>
          <p className="mt-2 text-sm text-muted text-pretty">{n.rationale}</p>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted">Domain</dt>
              <dd><a {...ext(n.domain.checkUrl)} className={`chip border-transparent ${tone[n.domain.status]}`}>{n.domain.domain} · {n.domain.status === "unknown" ? "check" : n.domain.status}</a></dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted">Trademark</dt>
              <dd><a {...ext(n.trademark.url)} className="chip transition-colors hover:border-brand">knockout ↗</a></dd>
            </div>
            <div className="text-xs text-muted">Search {n.trademark.registry}, classes {n.trademark.classes}</div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {n.handles.map((h) => <a key={h.platform} {...ext(h.url)} className="chip transition-colors hover:border-brand">{h.platform} {h.handle}</a>)}
            </div>
          </dl>
        </div>
      ))}
    </div>
  );
}

export function PositioningView({ d }: { d: Positioning }) {
  return (
    <div className="space-y-5">
      <blockquote className="display text-balance border-l-2 border-brand pl-4 text-[22px] leading-[1.2] text-fg sm:text-[26px]">{d.statement}</blockquote>
      <div className="rounded-[12px] bg-fg px-5 py-4 text-white"><span className="text-[13px] font-medium text-white/70">Pitch</span><p className="mt-1 text-xl font-semibold">{d.pitch}</p></div>
      <div className="grid sm:grid-cols-3 gap-5">
        <div><H>Pillars</H><Bullets items={d.pillars} /></div>
        <div><H>Proof points to earn</H><Bullets items={d.proofPoints} /></div>
        <div><H>Tone of voice</H><div className="flex flex-wrap gap-1.5">{d.tone.map((t) => <span key={t} className="chip">{t}</span>)}</div></div>
      </div>
    </div>
  );
}

export function SpecView({ d }: { d: Spec }) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
        {[["Format", d.format], ["Pack size", d.packSize], ["Shelf life", d.shelfLife], ["Maker", d.makerType]].map(([k, v]) => (
          <div key={k} className="rounded-[10px] bg-canvas p-3"><div className="text-[12px] font-medium text-fg-2">{k}</div><div className="mt-1 font-medium text-pretty">{v}</div></div>
        ))}
      </div>
      {d.facts && (
        <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
          {d.facts.map((f) => <div key={f.label} className="flex justify-between gap-3 border-b border-dashed border-line py-1.5"><dt className="text-muted">{f.label}</dt><dd className="text-right">{f.value}</dd></div>)}
        </dl>
      )}
      {d.components.length > 0 && (
        <div className="overflow-x-auto"><table className="table-x min-w-[32rem]"><thead><tr><th>Item</th><th>Spec</th><th>Note</th></tr></thead><tbody>{d.components.map((c) => <tr key={c.item + c.spec}><td className="font-medium">{c.item}</td><td>{c.spec}</td><td className="text-muted">{c.note}</td></tr>)}</tbody></table></div>
      )}
      <div className="grid sm:grid-cols-2 gap-5">
        <div><H>Tests & certificates</H><Bullets items={d.tests} /></div>
        <div><H>Open questions for the manufacturer</H><Bullets items={d.openQuestions} /></div>
      </div>
    </div>
  );
}

export function CostingView({ d, input }: { d: CostModel; input: KitInput }) {
  const country = countryByCode(input.country);
  const category = categoryBySlug(input.category);
  const [mrp, setMrp] = useState(String(d.mrp));
  const [product, setProduct] = useState(String(d.unit.product));
  const [pack, setPack] = useState(String(d.unit.packaging));
  const [ads, setAds] = useState(input.path === "brand" && input.adSpendShare !== undefined ? String(input.adSpendShare) : "25");
  const edited = mrp !== String(d.mrp) || product !== String(d.unit.product) || pack !== String(d.unit.packaging) || ads !== "25";
  const m = useMemo(() => {
    const n = (s: string) => (s.trim() === "" || !Number.isFinite(Number(s)) ? undefined : Number(s));
    if (!edited) return d;
    return buildCostModel({
      country, category, mrp: n(mrp), productCost: n(product), packagingCost: n(pack), adShare: n(ads),
      budget: d.firstBatch.budget,
      codShare: input.path === "brand" ? input.codShare : undefined, rtoRate: input.path === "brand" ? input.rtoRate : undefined,
    });
  }, [d, edited, mrp, product, pack, ads, country, category, input]);
  const f = (x: number) => formatMoney(x, country);
  const [pick, setPick] = useState<string | null>(null);
  const best = [...m.channels].sort((a, b) => b.cm2 - a.cm2)[0];
  const sel = m.channels.find((c) => c.key === pick) ?? best;
  const verdict = { healthy: "bg-mint-soft text-mint", thin: "bg-amber-soft text-amber", loss: "bg-rose-soft text-rose" } as const;
  const inp = (v: string, set: (s: string) => void, label: string, prefix?: string, suffix?: string) => (
    <label className="block">
      <span className="text-[12px] font-medium text-fg-2">{label}</span>
      <span className="relative mt-1 block">
        {prefix && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted text-sm">{prefix}</span>}
        <input inputMode="decimal" value={v} onChange={(e) => set(e.target.value.replace(/[^\d.]/g, ""))} className={`field !py-2 text-sm ${prefix ? "!pl-9" : ""}`} />
        {suffix && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted text-sm">{suffix}</span>}
      </span>
    </label>
  );
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 no-print">
        {inp(mrp, setMrp, "MRP / shelf price", country.symbol.trim())}
        {inp(product, setProduct, "Product cost / unit", country.symbol.trim())}
        {inp(pack, setPack, "Packaging / unit", country.symbol.trim())}
        {inp(ads, setAds, "D2C ads", undefined, "% rev")}
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
        <span>Landed cost <b>{f(m.unit.landed)}</b> <span className="text-muted">({m.landedToMrp}% of MRP)</span></span>
        <span>{m.taxName} <b>{m.taxRate}%</b> <span className="text-muted">{m.taxInclusive ? "inside MRP" : "added at checkout"}</span></span>
        {d.mrpSuggested && !edited && <span className="text-amber">MRP suggested — you didn&apos;t set one</span>}
        {edited && <button onClick={() => { setMrp(String(d.mrp)); setProduct(String(d.unit.product)); setPack(String(d.unit.packaging)); setAds("25"); }} className="no-print font-medium text-brand underline underline-offset-4">Reset</button>}
      </div>
      <div className="rounded-[12px] border border-hair p-4 sm:p-5">
        <p className="text-[13px] font-medium text-fg-2">Where your {f(m.mrp)} goes, by sales channel</p>
        <div role="radiogroup" aria-label="Sales channel" className="mt-3 flex flex-wrap gap-2 no-print">
          {m.channels.map((c) => (
            <button key={c.key} type="button" role="radio" aria-checked={c.key === sel.key} onClick={() => setPick(c.key)} className={`flex items-center gap-2 rounded-[10px] border px-3 py-2 text-sm transition-colors ${c.key === sel.key ? "border-fg bg-fg text-white" : "border-hair hover:border-fg/30"}`}>
              {c.channel}
              <span className={`label text-xs ${c.key === sel.key ? "text-white/90" : c.cm2 < 0 ? "text-rose" : "text-brand"}`}>{c.cm2 < 0 ? `−${f(-c.cm2)}` : f(c.cm2)}</span>
            </button>
          ))}
        </div>
        <p className="mt-4 text-[15px] text-pretty">
          Sell one on <b>{sel.channel}</b> and you {sel.cm2 < 0 ? <>lose <b className="text-rose">{f(-sel.cm2)}</b></> : <>keep <b className="text-brand">{f(sel.cm2)}</b></>} after the shop, the taxman, delivery, the factory and your ads are paid.
        </p>
        <div className="mt-4"><MoneyBar mrp={m.mrp} row={sel} fmt={f} taxName={m.taxName} /></div>
      </div>
      <div className="overflow-x-auto -mx-1">
        <table className="table-x min-w-[46rem]">
          <thead><tr><th>Channel</th><th>Sells at</th><th title="Selling price minus tax">After tax</th><th title="Payment gateway, marketplace, app or distributor cut">Fees</th><th title="Shipping, returns, damage">Delivery</th><th title="Landed cost: product, pack, inbound freight">Making</th><th title="CM1: contribution margin before ads">After costs</th><th>Ads</th><th title="CM2: contribution margin after ads">You keep</th><th></th></tr></thead>
          <tbody>
            {m.channels.map((c) => (
              <tr key={c.key}>
                <td className="font-medium">{c.channel}</td>
                <td>{f(c.sellingPrice)}</td>
                <td>{f(c.netRevenue)}</td>
                <td className="text-muted">−{f(c.channelFees)}</td>
                <td className="text-muted">−{f(c.fulfilment)}</td>
                <td className="text-muted">−{f(c.landed)}</td>
                <td>{f(c.cm1)} <span className="text-muted text-xs">{c.cm1Pct}%</span></td>
                <td className="text-muted">−{f(c.marketing)}</td>
                <td className="font-semibold">{f(c.cm2)} <span className="text-xs font-normal">{c.cm2Pct}%</span></td>
                <td><span className={`chip border-transparent ${verdict[c.verdict]}`}>{c.verdict}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <dl className="grid gap-x-6 gap-y-2 border-t border-dashed border-line pt-4 text-xs text-ink/60 sm:grid-cols-2">
        {[
          ["MRP", "the price printed on the pack; shoppers never pay more"],
          ["Landed cost (Making)", "what one unit costs you, delivered to your warehouse"],
          ["After costs (CM1)", "what's left after fees, delivery and making"],
          ["You keep (CM2)", "what's left after ads too; it pays rent, salaries and profit"],
        ].map(([k, v]) => <div key={k}><dt className="inline font-semibold text-ink">{k}:</dt> <dd className="inline">{v}</dd></div>)}
      </dl>
      <details className="text-sm">
        <summary className="cursor-pointer text-muted">How each channel is modelled</summary>
        <ul className="mt-2 space-y-1.5">{m.channels.map((c) => <li key={c.key}><b>{c.channel}:</b> <span className="text-muted">{c.notes}</span></li>)}</ul>
      </details>
      <div className="grid sm:grid-cols-[1fr_1.4fr] gap-4">
        <div className="rounded-[12px] bg-brand p-4 text-white">
          <div className="text-[12px] font-medium text-white/80">First batch</div>
          <div className="display text-[34px] mt-1">~{m.firstBatch.units.toLocaleString()} units</div>
          <div className="text-sm text-white/90 mt-1">for {f(m.firstBatch.batchSpend)}</div>
          <p className="text-xs text-white/90 mt-2">{m.firstBatch.note}</p>
        </div>
        <div className="rounded-[12px] bg-canvas p-4">
          <div className="mb-2 text-[12px] font-medium text-fg-2">Assumptions: replace with real quotes</div>
          <ul className="space-y-1 text-sm">{m.assumptions.map((a) => <li key={a.label}><b>{a.label}</b> {a.value} <span className="text-muted">— {a.note}</span></li>)}</ul>
        </div>
      </div>
    </div>
  );
}

const STATUS_CHIP: Record<string, string> = {
  pass: "bg-mint-soft text-mint", "pass (llm-assessed)": "bg-mint-soft text-mint", fail: "bg-rose-soft text-rose", unknown: "bg-amber-soft text-amber",
};

export function ComplianceView({ d }: { d: ComplianceData }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-1.5">
        {d.packs.map((p) => <span key={p.slug} className="chip bg-paper-2 !whitespace-normal">{p.slug} · v{p.version} · as of {p.as_of}</span>)}
      </div>
      {d.warnings.map((w) => <p key={w} className="rounded-[10px] bg-amber-soft px-4 py-3 text-sm">{w}</p>)}
      <div><H>Regulators</H><div className="flex flex-wrap gap-1.5">{d.regulators.map((r) => <span key={r} className="chip !whitespace-normal">{r}</span>)}</div></div>

      {d.labelCheck && (
        <div className="overflow-hidden rounded-[12px] border border-hair">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-paper-2">
            <div className="font-semibold">Your label check</div>
            <span className={`label text-sm font-semibold ${d.labelCheck.verdict === "PASS" ? "text-mint" : d.labelCheck.verdict === "BLOCKED" ? "text-rose" : "text-amber"}`}>{d.labelCheck.verdict}</span>
          </div>
          <div className="overflow-x-auto"><table className="table-x min-w-[44rem]"><thead><tr><th>Rule</th><th>Status</th><th>Evidence</th><th>Fix</th><th>Source</th></tr></thead><tbody>
            {d.labelCheck.findings.map((x) => (
              <tr key={x.rule_id}>
                <td><div className="font-mono text-xs">{x.rule_id}</div><div className="text-xs text-muted">{x.title}</div></td>
                <td><span className={`chip border-transparent ${STATUS_CHIP[x.status]}`}>{x.status}</span>{!x.verified && x.rule_status === "unverified" && <div className="text-[0.65rem] text-muted mt-1">unverified rule</div>}</td>
                <td className="text-xs">{x.evidence}</td>
                <td className="text-xs text-muted">{x.fix}</td>
                <td className="text-xs">{x.source ? <a {...ext(x.source)} className="underline">{host(x.source)}</a> : "baseline"}<div className="text-muted">{x.as_of ?? ""}</div></td>
              </tr>
            ))}
          </tbody></table></div>
        </div>
      )}

      <div>
        <H>Licences & registrations</H>
        {d.licences.length ? (
          <div className="overflow-x-auto"><table className="table-x min-w-[40rem]"><thead><tr><th>Requirement</th><th>Severity</th><th>Source</th><th>Status</th></tr></thead><tbody>
            {d.licences.map((l) => (
              <tr key={l.rule_id}>
                <td><div className="font-medium">{l.title}</div>{l.detail && <div className="text-xs text-muted mt-0.5 text-pretty">{l.detail}</div>}</td>
                <td><span className="chip">{l.severity}</span></td>
                <td className="text-xs">{l.source ? <a {...ext(l.source)} className="underline">{host(l.source)}</a> : "—"}<div className="text-muted">{l.as_of}</div></td>
                <td className="text-xs">{l.verified ? <span className="text-mint">verified</span> : <span className="text-amber">check with an expert</span>}</td>
              </tr>
            ))}
          </tbody></table></div>
        ) : <p className="text-sm text-muted">No country pack yet — general packaged-goods rules only.</p>}
      </div>

      <div>
        <H>Label checklist</H>
        <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2">
          {d.checklist.map((c) => (
            <li key={c.rule_id} className="flex gap-2 text-sm">
              <span className="mt-0.5 h-4 w-4 shrink-0 rounded-[4px] border border-fg/30" aria-hidden />
              <span>
                {c.title} <span className="font-mono text-[0.65rem] text-muted">{c.rule_id}</span>
                {c.source && <> · <a {...ext(c.source)} className="text-xs underline text-muted">source</a></>}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className="text-xs text-muted">{d.disclaimer}</p>
    </div>
  );
}

export function SuppliersView({ d }: { d: SupplierData }) {
  const badge: Record<string, string> = { verified: "bg-mint-soft text-mint", "official-directory": "bg-paper-2", community: "bg-amber-soft", unverified: "" };
  return (
    <div className="space-y-5">
      <p className="text-sm text-muted text-pretty">{d.note}</p>
      <div className="grid sm:grid-cols-3 gap-3">
        {d.briefs.map((b) => (
          <div key={b.need} className="rounded-[12px] bg-canvas p-4"><div className="font-semibold">{b.need}</div><p className="text-sm text-muted mt-1 text-pretty">{b.ask}</p></div>
        ))}
      </div>
      <ul className="divide-y divide-dashed divide-line">
        {d.shortlist.map((s) => (
          <li key={s.name} className="py-3 flex flex-col sm:flex-row sm:items-center gap-2 justify-between">
            <div className="min-w-0">
              <a {...ext(s.url)} className="font-medium hover:underline">{s.name}</a>
              {s.note && <div className="text-xs text-muted">{s.note}</div>}
            </div>
            <div className="flex gap-1.5 shrink-0"><span className="chip">{s.need}</span><span className={`chip border-transparent ${badge[s.verified] ?? ""}`}>{s.verified}</span></div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ChannelsView({ d }: { d: ChannelPlan }) {
  return (
    <div className="grid md:grid-cols-[1.4fr_1fr] gap-5">
      <div className="space-y-3">
        <H>Start with</H>
        {d.recommended.map((c, i) => (
          <div key={c.channel} className="flex gap-4 rounded-[12px] border border-hair p-4">
            <div className="display w-8 shrink-0 text-[34px] text-brand">{i + 1}</div>
            <div>
              <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{c.channel}</span><span className="chip">{c.start}</span></div>
              <div className="text-sm mt-0.5">{c.role}</div>
              <p className="text-sm text-muted mt-1 text-pretty">{c.why}</p>
            </div>
          </div>
        ))}
      </div>
      <div>
        <H>Later</H>
        <ul className="space-y-3">{d.later.map((c) => <li key={c.channel} className="rounded-[12px] bg-canvas p-4"><div className="font-medium">{c.channel}</div><p className="text-sm text-muted mt-1 text-pretty">{c.why}</p></li>)}</ul>
      </div>
    </div>
  );
}

export function LaunchView({ d }: { d: LaunchPlan }) {
  return (
    <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-3">
      {d.weeks.map((w) => (
        <div key={w.week} className="rounded-[12px] border border-hair p-4">
          <div className="kicker text-brand">Week {w.week}</div>
          <div className="display text-[22px] mt-1 text-ink">{w.theme}</div>
          <ul className="mt-3 space-y-3">
            {w.tasks.map((t) => (
              <li key={t.task} className="text-sm">
                <div className="text-pretty">{t.task}</div>
                <div className="mt-1 flex flex-wrap gap-1">
                  <span className="chip !text-[0.6rem]">{t.team}</span>
                  {t.approval && <span className="chip !text-[0.6rem] bg-amber-soft border-transparent">needs your OK</span>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function AuditView({ d }: { d: AuditData }) {
  const tone = { good: "bg-mint-soft text-mint", warn: "bg-amber-soft text-amber", bad: "bg-rose-soft text-rose" } as const;
  const label = { good: "good", warn: "watch", bad: "fix now" } as const;
  return (
    <div className="grid lg:grid-cols-[14rem_1fr] gap-6">
      <div className="self-start rounded-[12px] bg-brand p-6 text-center text-white">
        <div className="text-[12px] font-medium text-white/80">Brand health</div>
        <div className="display text-[88px] leading-none mt-3">{d.score}</div>
        <div className="font-mono text-xs text-muted-dark">/ 100</div>
        <div className="mt-4 flex justify-center gap-3 font-mono text-xs">
          <span className="text-rose">{d.items.filter((i) => i.status === "bad").length} fix</span>
          <span className="text-amber">{d.items.filter((i) => i.status === "warn").length} watch</span>
          <span className="text-mint">{d.items.filter((i) => i.status === "good").length} good</span>
        </div>
      </div>
      <ul className="space-y-2.5">
        {d.items.map((i) => (
          <li key={i.area} className="rounded-[12px] border border-hair p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">{i.area}</span>
              <span className={`chip border-transparent ${tone[i.status]}`}>{label[i.status]}</span>
            </div>
            <p className="text-sm mt-1.5">{i.finding}</p>
            <p className="text-sm text-muted mt-1"><b className="text-ink font-medium">Fix:</b> {i.fix} <span className="font-mono text-[0.65rem]">· {i.team}</span></p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SectionBody({ s, input }: { s: KitSection; input: KitInput }) {
  const d = s.data as never;
  switch (s.key) {
    case "summary": return <SummaryView d={d} />;
    case "names": return <NamesView d={d} />;
    case "positioning": return <PositioningView d={d} />;
    case "spec": return <SpecView d={d} />;
    case "costing": return <CostingView d={d} input={input} />;
    case "compliance": return <ComplianceView d={d} />;
    case "suppliers": return <SuppliersView d={d} />;
    case "channels": return <ChannelsView d={d} />;
    case "launch": return <LaunchView d={d} />;
    case "audit": return <AuditView d={d} />;
  }
}
