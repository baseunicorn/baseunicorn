import type { Metadata } from "next";
import Link from "next/link";
import { costOverview } from "@baseunicorn/core/costs";
import { db } from "@baseunicorn/core/db";
import { inventory, localDay, OPS_FRESH_MS } from "@baseunicorn/core/ops";
import { currentStatus, type MetricValue } from "@baseunicorn/core/provenance";
import { ApprovalCard } from "@/components/cockpit/approval-card";
import { BriefCard } from "@/components/workflows/cards/brief";
import { ago, DataChip, Empty, money, Prose, Section, Status, Tile, Tiles } from "@/components/cockpit/ui";
import { pendingApprovals } from "@/lib/approvals";
import { canManage, pageAccess } from "@/lib/cockpit";
import { demoData, hireAction } from "./actions";

export const metadata: Metadata = { title: "Today" };
export const dynamic = "force-dynamic";

type Kpis = { revenue?: number; orders?: number; aov?: number; cm2?: number; cm3?: number; ad_spend?: number; rto_pct?: number | null; cod_share_pct?: number | null; metrics?: Record<string, MetricValue> };

export default async function Today({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { brand, role } = await pageAccess(id);
  const manage = canManage(role);
  const [agents, orders, integrations] = await Promise.all([
    db().agent.count({ where: { brandId: id, enabled: true } }),
    db().order.count({ where: { brandId: id } }),
    db().integration.count({ where: { brandId: id, status: "connected" } }),
  ]);

  if (!agents || !orders) {
    const costs = orders ? (await costOverview(id)) : null;
    return <Setup brandId={id} hasData={orders > 0} connected={integrations > 0} hired={agents > 0} manage={manage} missingCosts={costs?.missing ?? null} />;
  }

  const yesterday = localDay(new Date(Date.now() - 86_400_000), brand.timezone);
  const since30 = new Date(Date.now() - 30 * 86_400_000);
  const [snap, brief, wfBrief, approvals, recent, stock, rto30, closed30] = await Promise.all([
    db().kpiSnapshot.findUnique({ where: { brandId_period: { brandId: id, period: yesterday } } }),
    db().task.findFirst({ where: { brandId: id, title: "Morning brief", status: "done" }, orderBy: { updatedAt: "desc" } }),
    db().workflowRun.findFirst({ where: { brandId: id, workflowKey: "brief.morning" }, orderBy: { startedAt: "desc" }, select: { startedAt: true } }),
    pendingApprovals(id),
    db().task.findMany({ where: { brandId: id }, orderBy: { updatedAt: "desc" }, take: 8, include: { agent: { select: { slug: true } } } }),
    inventory(id, new Date(), { lowOnly: true }),
    db().shipment.count({ where: { brandId: id, rto: true, order: { placedAt: { gte: since30 } } } }),
    db().shipment.count({ where: { brandId: id, OR: [{ rto: true }, { status: "delivered" }], order: { placedAt: { gte: since30 } } } }),
  ]);
  // Yesterday's orders haven't been delivered or returned yet, so RTO is shown over 30 days.
  const rtoPct30 = closed30 ? Math.round((1000 * rto30) / closed30) / 10 : null;
  const k = (snap?.data ?? {}) as Kpis;
  const cur = brand.currency;
  // Status is re-checked now, so a number that was fresh at sync time shows stale once its data ages.
  const chip = (key: string) => {
    const m = k.metrics?.[key];
    if (!m) return <DataChip status="missing" why="Snapshot written before numbers carried their sources; the next sync adds them." href={`/app/brand/${id}/data`} />;
    const status = currentStatus(m, OPS_FRESH_MS);
    const weak = m.inputs.filter((i) => i.kind !== "actual_provider_value" && i.kind !== "actual_manual_verified");
    const why = status === "verified" ? `Verified from your connected data · formula ${m.formulaVersion}` : status === "stale" ? `Stale: no sync in over a day · formula ${m.formulaVersion}` : `${weak.map((i) => i.note ?? i.key).join("; ")} · formula ${m.formulaVersion}`;
    // Send the founder to where the weakest input gets fixed.
    const fix = weak.some((i) => i.key === "unit_cost") ? "costs" : weak.some((i) => i.key === "ad_spend") || status === "stale" ? "connections" : weak.length ? "settings" : "data";
    return <DataChip status={status} why={why} href={`/app/brand/${id}/${fix}`} />;
  };
  const questions = approvals.filter((a) => a.tool === "ask_founder");
  const decisions = approvals.filter((a) => a.tool !== "ask_founder");

  return (
    <div>
      <Section title={`Yesterday · ${yesterday}`} aside={<Link href={`/app/brand/${id}/data`} className="label text-xs text-ink/60 hover:text-ink">All numbers →</Link>}>
        {snap ? (
          <Tiles>
            <Tile label="Net revenue" chip={chip("revenue")} value={money(k.revenue, cur)} hint={`${k.orders ?? 0} orders · AOV ${money(k.aov, cur)}`} />
            <Tile label="CM2" chip={chip("cm2")} value={money(k.cm2, cur)} hint={k.revenue ? `${Math.round(((k.cm2 ?? 0) / k.revenue) * 100)}% of revenue` : undefined} />
            <Tile label="Ad spend · CM3" chip={chip("cm3")} value={money(k.ad_spend, cur)} hint={`CM3 ${money(k.cm3, cur)}`} />
            <Tile label="RTO · last 30 days" chip={<DataChip status={closed30 ? "verified" : "missing"} why={closed30 ? `${closed30} closed shipments from your courier data` : "No delivered or returned shipments in 30 days"} />} value={rtoPct30 == null ? "—" : `${rtoPct30}%`} hint={`${rto30} returned of ${closed30} closed${k.cod_share_pct == null ? "" : ` · COD ${k.cod_share_pct}% yesterday`}`} />
          </Tiles>
        ) : (
          <Empty>No snapshot for yesterday yet. It is written after every store sync.</Empty>
        )}
      </Section>

      <Section title={`Waiting for you (${approvals.length})`}>
        {approvals.length === 0 ? (
          <Empty>Nothing to decide. Anything that spends money, messages someone outside the company or changes the store will show up here first.</Empty>
        ) : (
          <div className="grid gap-4">
            {[...questions, ...decisions].map((a) => (
              <ApprovalCard key={a.id} a={a} currency={cur} canDecide={manage} />
            ))}
          </div>
        )}
      </Section>

      <div className="mt-12 grid items-start gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {/* W01 (workflow) once it has run for this brand; until then the Chief of Staff's routine brief. */}
        {wfBrief && (!brief || wfBrief.startedAt >= brief.updatedAt) ? (
          <Section title="Morning brief" aside={<Link href={`/app/brand/${id}/workflows`} className="label text-xs text-ink/60 hover:text-ink">Workflows →</Link>}>
            <BriefCard brandId={id} currency={cur} timezone={brand.timezone} workflowKey="brief.morning" />
          </Section>
        ) : (
          <Section title="Morning brief" aside={brief && <span className="label text-xs text-ink/50">{ago(brief.updatedAt)} · chief of staff</span>}>
            <div className="border border-line bg-white p-6">{brief?.result ? <Prose text={brief.result} /> : <p className="text-sm text-ink/60">It arrives at 08:00 ({brand.timezone}) on WhatsApp or by email, and shows here.</p>}</div>
          </Section>
        )}
        <div>
          <Section title="Stock alerts">
            {stock.rows.length === 0 ? (
              <Empty>Every SKU has more than {stock.lowCoverDays} days of cover.</Empty>
            ) : (
              <ul className="border border-line bg-white">
                {stock.rows.map((r) => (
                  <li key={r.variantId} className="flex justify-between gap-3 border-b border-line px-4 py-3 text-sm last:border-b-0">
                    <span className="min-w-0 truncate">{r.sku || r.name}</span>
                    <span className="label shrink-0 text-rose">{r.daysOfCover} days · {r.available} left</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
          <Section title="Latest work" aside={<Link href={`/app/brand/${id}/tasks`} className="label text-xs text-ink/60 hover:text-ink">All tasks →</Link>}>
            <ul className="border border-line bg-white">
              {recent.map((t) => (
                <li key={t.id} className="border-b border-line last:border-b-0">
                  <Link href={`/app/brand/${id}/tasks/${t.id}`} className="flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-paper-2">
                    <span className="min-w-0">
                      <span className="block truncate text-ink">{t.title}</span>
                      <span className="label text-xs text-ink/50">{t.agent?.slug ?? "—"} · {ago(t.updatedAt)}</span>
                    </span>
                    <Status s={t.status} />
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </div>
    </div>
  );
}

function Setup({ brandId, hasData, connected, hired, manage, missingCosts }: { brandId: string; hasData: boolean; connected: boolean; hired: boolean; manage: boolean; missingCosts: number | null }) {
  const step = (n: number, done: boolean, title: string, body: React.ReactNode) => (
    <li className="flex gap-5 border-b border-line bg-white p-6 last:border-b-0">
      <span className={`display flex size-9 shrink-0 items-center justify-center text-sm ${done ? "bg-mint text-white" : "border border-ink text-ink"}`}>{done ? "✓" : n}</span>
      <div className="min-w-0 flex-1">
        <h3 className="text-[17px] font-semibold text-ink">{title}</h3>
        <div className="mt-2 text-sm text-ink/70">{body}</div>
      </div>
    </li>
  );
  return (
    <Section title="Set up your brand">
      <ol className="border border-line">
        {step(1, hasData, "Bring in your store's data", hasData ? (connected ? "Shopify is connected and synced." : "Demo data is loaded (90 days).") : (
          <div className="flex flex-wrap items-center gap-3">
            <Link href={`/app/brand/${brandId}/connections`} className="btn btn-ink btn-sm">Connect Shopify</Link>
            {manage && (
              <form action={demoData}>
                <input type="hidden" name="brandId" value={brandId} />
                <button className="btn btn-ghost btn-sm">Use demo data instead</button>
              </form>
            )}
          </div>
        ))}
        {step(2, missingCosts === 0, "Tell us what each product costs", missingCosts === 0 ? "Every product has a unit cost, so margins are real." : (
          <>
            <p>Your margins are only as true as your costs. Add what one unit costs you (product, packaging, freight), or import a sheet.{missingCosts ? ` ${missingCosts} product${missingCosts === 1 ? " has" : "s have"} no cost yet.` : ""}</p>
            <Link href={`/app/brand/${brandId}/costs`} className="btn btn-ghost btn-sm mt-3">Add costs</Link>
          </>
        ))}
        {step(3, hired, "Hire your team", hired ? "Your agents are on the job. The Brand CEO has a kickoff task." : (
          <>
            <p>Creates the agents your plan includes, their daily routines and the Brand CEO&apos;s kickoff task. Nothing irreversible happens without your approval.</p>
            {manage ? (
              <form action={hireAction} className="mt-3">
                <input type="hidden" name="brandId" value={brandId} />
                <button className="btn btn-blue btn-sm" disabled={!hasData}>Hire the team</button>
                {!hasData && <span className="ml-3 text-xs text-ink/50">Bring in data first.</span>}
              </form>
            ) : (
              <p className="mt-2">Ask the brand&apos;s owner to hire the team.</p>
            )}
          </>
        ))}
        {step(4, false, "Run it from here", "Your morning brief, approvals and questions land on this page. Approvals also reach you by email.")}
      </ol>
    </Section>
  );
}
