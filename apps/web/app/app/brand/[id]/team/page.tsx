import type { Metadata } from "next";
import { db } from "@baseunicorn/core/db";
import { registry, type AnyTool } from "@baseunicorn/core/tools";
import { levelFor } from "@baseunicorn/engine/policy";
import { Empty, Section, Status, Table, usd } from "@/components/cockpit/ui";
import { canManage, pageAccess } from "@/lib/cockpit";
import { autonomy, runNow, toggleAgent } from "../actions";

export const metadata: Metadata = { title: "Team" };
export const dynamic = "force-dynamic";

type AgentRow = { id: string; slug: string; title: string; managerSlug: string | null; enabled: boolean };

export default async function Team({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { brand, role } = await pageAccess(id);
  const manage = canManage(role);
  const monthStart = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1));
  const [agents, spend, running, waiting, done, triggers] = await Promise.all([
    db().agent.findMany({ where: { brandId: id }, orderBy: { slug: "asc" } }),
    db().run.groupBy({ by: ["agentId"], where: { task: { brandId: id }, startedAt: { gte: monthStart } }, _sum: { costMicroUsd: true }, _count: true }),
    db().run.findMany({ where: { task: { brandId: id }, status: "running" }, select: { agentId: true } }),
    db().task.groupBy({ by: ["agentId"], where: { brandId: id, status: "waiting_approval" }, _count: true }),
    db().task.groupBy({ by: ["agentId"], where: { brandId: id, status: "done", updatedAt: { gte: monthStart } }, _count: true }),
    db().trigger.findMany({ where: { brandId: id }, orderBy: [{ kind: "asc" }, { agentSlug: "asc" }] }),
  ]);
  if (!agents.length) return <Empty>No team yet. Hire it from Today.</Empty>;

  const cost = new Map(spend.map((s) => [s.agentId, s._sum.costMicroUsd ?? BigInt(0)]));
  const busy = new Set(running.map((r) => r.agentId));
  const wait = new Map(waiting.map((w) => [w.agentId, w._count]));
  const finished = new Map(done.map((d) => [d.agentId, d._count]));
  const state = (a: AgentRow) => (!a.enabled ? "off" : busy.has(a.id) ? "running" : wait.get(a.id) ? "waiting_approval" : "idle");

  const kids = new Map<string | null, AgentRow[]>();
  const slugs = new Set(agents.map((a) => a.slug));
  for (const a of agents) {
    const m = a.managerSlug && slugs.has(a.managerSlug) ? a.managerSlug : null;
    kids.set(m, [...(kids.get(m) ?? []), a]);
  }
  const node = (a: AgentRow, depth: number): React.ReactNode => (
    <li key={a.id}>
      <div className={`flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 ${a.enabled ? "" : "opacity-50"}`} style={{ paddingLeft: 16 + depth * 24 }}>
        <span className="min-w-0">
          <span className="text-ink">{a.title}</span> <span className="label text-xs text-ink/45">{a.slug}</span>
        </span>
        <span className="flex items-center gap-4">
          <span className="label text-xs text-ink/55">{finished.get(a.id) ?? 0} done · {usd(cost.get(a.id) ?? 0)} this month</span>
          <Status s={state(a)} />
          {manage && (
            <form action={toggleAgent}>
              <input type="hidden" name="brandId" value={id} />
              <input type="hidden" name="slug" value={a.slug} />
              <input type="hidden" name="enabled" value={String(!a.enabled)} />
              <button className="label text-xs text-ink/60 underline-offset-2 hover:underline">{a.enabled ? "switch off" : "switch on"}</button>
            </form>
          )}
        </span>
      </div>
      {(kids.get(a.slug) ?? []).length > 0 && <ul>{kids.get(a.slug)!.map((c) => node(c, depth + 1))}</ul>}
    </li>
  );

  // Autonomy: every tool group that acts (writes) among the tools this team can use.
  const used = new Set(agents.flatMap((a) => a.tools));
  const groups = new Map<string, AnyTool[]>();
  for (const t of registry.values()) if (used.has(t.name) && t.risk !== "read" && !t.askFounder) groups.set(t.group ?? t.name, [...(groups.get(t.group ?? t.name) ?? []), t]);
  const rows = [...groups.entries()].sort(([, a], [, b]) => Number(Boolean(b[0].external)) - Number(Boolean(a[0].external)));

  return (
    <div>
      <Section title="Org chart">
        <ul className="border border-b-0 border-line bg-white">{(kids.get(null) ?? []).map((a) => node(a, 0))}</ul>
      </Section>

      <Section title="Routines" aside={<span className="text-xs text-ink/50">Times are {brand.timezone}</span>}>
        <Table head={["Routine", "Agent", "When", "Next", ""]}>
          {triggers.map((t) => (
            <tr key={t.id} className={t.enabled ? "" : "opacity-50"}>
              <td className="max-w-[360px] text-ink">{t.title}</td>
              <td className="label text-xs">{t.agentSlug}</td>
              <td className="label text-xs">{t.kind === "cron" ? t.cron : `on ${t.eventType}`}{t.condition ? ` if ${(t.condition as { expr?: string }).expr}` : ""}</td>
              <td className="label whitespace-nowrap text-xs text-ink/60">{t.nextRunAt ? t.nextRunAt.toLocaleString("en-IN", { timeZone: brand.timezone, dateStyle: "medium", timeStyle: "short" }) : "—"}</td>
              <td>
                {manage && t.kind === "cron" && (
                  <form action={runNow}>
                    <input type="hidden" name="brandId" value={id} />
                    <input type="hidden" name="triggerId" value={t.id} />
                    <button className="btn btn-ghost btn-sm">Run now</button>
                  </form>
                )}
              </td>
            </tr>
          ))}
        </Table>
      </Section>

      <Section title="Autonomy" aside={<span className="text-xs text-ink/50">ask = needs your approval · notify = does it and tells you · auto = does it quietly</span>}>
        <Table head={["What agents can do", "Level", ""]}>
          {rows.map(([group, tools]) => {
            const level = levelFor(tools[0], brand.autonomy);
            const money = tools.some((t) => t.moneyOrLegal);
            const irreversible = tools.some((t) => t.risk === "irreversible");
            return (
              <tr key={group}>
                <td>
                  <span className="text-ink">{group.replaceAll("_", " ")}</span>
                  <span className="label ml-2 text-xs text-ink/45">{tools.map((t) => t.name).join(", ")}</span>
                  <div className="mt-1 flex gap-1.5">
                    {tools.some((t) => t.external) && <span className="chip">outside the company</span>}
                    {money && <span className="chip">money or legal</span>}
                  </div>
                </td>
                <td>{irreversible ? <span className="label text-xs">always asks</span> : <Status s={level === "ask" ? "pending" : level === "notify" ? "todo" : "done"} />}<span className="label ml-2 text-xs">{irreversible ? "" : level}</span></td>
                <td>
                  {manage && !irreversible && (
                    <form action={autonomy} className="flex gap-2">
                      <input type="hidden" name="brandId" value={id} />
                      <input type="hidden" name="group" value={group} />
                      <select name="level" defaultValue={level} className="field h-9 w-28 py-0 text-sm" aria-label={`Autonomy for ${group}`}>
                        <option value="ask">ask</option>
                        <option value="notify">notify</option>
                        {!money && <option value="auto">auto</option>}
                      </select>
                      <button className="btn btn-ghost btn-sm">Set</button>
                    </form>
                  )}
                </td>
              </tr>
            );
          })}
        </Table>
      </Section>
    </div>
  );
}
