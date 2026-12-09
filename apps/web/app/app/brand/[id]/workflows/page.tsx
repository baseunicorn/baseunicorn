import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@baseunicorn/core/db";
import { RUN_PACK_V1 } from "@baseunicorn/core/workflow-catalog";
import { workflowStatus, type WorkflowStatus } from "@baseunicorn/core/workflows";
import { ago, Empty, money, Section } from "@/components/cockpit/ui";
import { DASHBOARD_CARDS } from "@/components/workflows/cards";
import { canManage, pageAccess } from "@/lib/cockpit";
import { WORKFLOW_COPY } from "@/lib/workflow-copy";
import { runWorkflowNowAction, saveWorkflowSettingAction } from "../actions";

export const metadata: Metadata = { title: "Workflows" };
export const dynamic = "force-dynamic";

/** Honest labels (CLAUDE.md rule 14): a workflow that isn't built says so. */
const STATUS_LABEL: Record<WorkflowStatus, { text: string; cls: string }> = {
  on: { text: "On", cls: "bg-mint-soft text-mint" },
  manual: { text: "Manual", cls: "bg-paper-3 text-ink" },
  off: { text: "Off", cls: "bg-paper-3 text-ink/60" },
  needs_connection: { text: "Needs connection", cls: "bg-amber-soft text-amber" },
  coming_soon: { text: "Coming soon", cls: "bg-paper-3 text-ink/50" },
};
const AUTONOMY_LABEL = { ask: "Asks you first", notify: "Does it, then tells you", auto: "Does it quietly" } as const;
const RUN_STATE: Record<string, string> = { succeeded: "text-mint", failed_terminal: "text-rose", failed_retryable: "text-amber", waiting_for_human: "text-amber", running: "text-blue" };

export default async function Workflows({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { brand, role } = await pageAccess(id);
  const manage = canManage(role);
  const since = new Date(Date.now() - 30 * 86_400_000);
  const [integrations, settings, runs, outcomes] = await Promise.all([
    db().integration.findMany({ where: { brandId: id, status: "connected" }, select: { key: true } }),
    db().workflowSetting.findMany({ where: { brandId: id } }),
    db().workflowRun.findMany({ where: { brandId: id }, orderBy: { startedAt: "desc" }, take: 200, select: { id: true, workflowKey: true, state: true, startedAt: true, error: true } }),
    db().outcomeLedger.groupBy({ by: ["workflowKey", "status"], where: { brandId: id, createdAt: { gte: since } }, _sum: { valueMinor: true }, _count: true }),
  ]);
  const connected = new Set(integrations.map((i) => i.key));
  const rows = RUN_PACK_V1.map((def) => ({ def, copy: WORKFLOW_COPY[def.key], s: workflowStatus(def, settings.find((x) => x.workflowKey === def.key) ?? null, connected) }));
  // Built workflows first, then the rest in catalogue order.
  rows.sort((a, b) => Number(a.s.status === "coming_soon") - Number(b.s.status === "coming_soon"));
  const cur = brand.currency;

  return (
    <div>
      <Section title="Workflows">
        <p className="mb-6 max-w-2xl text-sm text-ink/70">
          The jobs BaseUnicorn runs between your tools. Each one gathers your data, works out the numbers in code, asks you before anything that matters and checks the result. ₹ outcomes are what each run achieved in the last 30 days.
        </p>
        <div className="grid gap-4">
          {rows.map(({ def, copy, s }) => {
            const mine = runs.filter((r) => r.workflowKey === def.key);
            const o = outcomes.filter((x) => x.workflowKey === def.key);
            const valueOf = (status: string) => o.find((x) => x.status === status)?._sum.valueMinor ?? 0;
            const runsWithValue = o.reduce((n, x) => n + (x._sum.valueMinor != null ? x._count : 0), 0);
            const label = STATUS_LABEL[s.status];
            const Card = s.card ? DASHBOARD_CARDS[s.card.tell.dashboardCard] : undefined;
            const built = s.status !== "coming_soon";
            return (
              <article key={def.key} className={`border border-line bg-white ${built ? "" : "opacity-70"}`}>
                <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line p-5">
                  <div className="min-w-0">
                    <h3 className="text-[17px] font-semibold text-ink">
                      {s.card?.id && <span className="label mr-2 text-xs text-ink/45">{s.card.id}</span>}
                      {copy?.title ?? s.card?.title ?? def.key}
                    </h3>
                    <p className="mt-1 text-sm text-ink/70">{copy?.line ?? def.outcome}</p>
                    <p className="label mt-2 text-xs text-ink/50">{copy?.when}</p>
                  </div>
                  <span className={`label inline-block whitespace-nowrap px-2 py-0.5 text-xs ${label.cls}`}>{label.text}</span>
                </header>

                {built && (
                  <div className="grid gap-5 p-5 md:grid-cols-3">
                    <div>
                      <p className="label text-xs uppercase text-ink/45">Autonomy</p>
                      <p className="mt-1 text-sm text-ink">{AUTONOMY_LABEL[s.autonomy]}</p>
                      {s.status === "needs_connection" && (
                        <p className="mt-2 text-sm text-amber">
                          Needs {s.missing.join(", ")}. <Link href={`/app/brand/${id}/connections`} className="underline">Connect</Link>
                        </p>
                      )}
                    </div>
                    <div>
                      <p className="label text-xs uppercase text-ink/45">Last runs</p>
                      {mine.length ? (
                        <ul className="mt-1 grid gap-1 text-sm">
                          {mine.slice(0, 3).map((r) => (
                            <li key={r.id} title={r.error ?? undefined}>
                              <span className={RUN_STATE[r.state] ?? "text-ink/70"}>{r.state.replace(/_/g, " ")}</span> <span className="text-ink/50">· {ago(r.startedAt)}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1 text-sm text-ink/50">No runs yet</p>
                      )}
                    </div>
                    <div>
                      <p className="label text-xs uppercase text-ink/45">₹ outcomes · 30 days</p>
                      {runsWithValue ? (
                        <p className="mt-1 text-sm text-ink">
                          {money(valueOf("verified"), cur)} verified
                          {valueOf("estimated") ? <span className="text-ink/60"> · {money(valueOf("estimated"), cur)} estimated</span> : null}
                        </p>
                      ) : (
                        <p className="mt-1 text-sm text-ink/50">{s.card?.value.basis === "none" ? `No ₹ value: ${s.card.value.method}` : "Nothing recorded yet"}</p>
                      )}
                    </div>
                  </div>
                )}

                {built && manage && s.card && (
                  <div className="flex flex-wrap items-end gap-3 border-t border-line px-5 py-4">
                    <form action={saveWorkflowSettingAction} className="flex flex-wrap items-end gap-3">
                      <input type="hidden" name="brandId" value={id} />
                      <input type="hidden" name="key" value={def.key} />
                      <label className="grid gap-1 text-xs text-ink/60">
                        Runs
                        <select name="mode" defaultValue={s.mode} className="field min-w-36" disabled={s.card.foundation} aria-label={`${def.key} mode`}>
                          <option value="on">Automatically</option>
                          <option value="manual">Only when I start it</option>
                          <option value="off">Off</option>
                        </select>
                      </label>
                      {s.card.foundation && <input type="hidden" name="mode" value="on" />}
                      <label className="grid gap-1 text-xs text-ink/60">
                        Autonomy
                        <select name="autonomy" defaultValue={s.autonomy} className="field min-w-48" aria-label={`${def.key} autonomy`}>
                          {(["ask", "notify", "auto"] as const).map((a) => (
                            <option key={a} value={a}>{AUTONOMY_LABEL[a]}</option>
                          ))}
                        </select>
                      </label>
                      <button className="btn btn-ghost btn-sm">Save</button>
                    </form>
                    {(s.status === "on" || s.status === "manual") && (
                      <form action={runWorkflowNowAction}>
                        <input type="hidden" name="brandId" value={id} />
                        <input type="hidden" name="key" value={def.key} />
                        <button className="btn btn-ink btn-sm">Run now</button>
                      </form>
                    )}
                  </div>
                )}

                {built && Card && s.status !== "needs_connection" && (
                  <div className="border-t border-line bg-paper-2 p-5">
                    <Card brandId={id} currency={cur} timezone={brand.timezone} workflowKey={def.key} />
                  </div>
                )}
              </article>
            );
          })}
        </div>
        {!rows.some((r) => r.s.status !== "coming_soon") && <Empty>No workflows are built yet.</Empty>}
      </Section>
    </div>
  );
}
