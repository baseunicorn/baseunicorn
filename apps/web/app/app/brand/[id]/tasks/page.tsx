import type { Metadata } from "next";
import Link from "next/link";
import type { TaskStatus } from "@prisma/client";
import { db } from "@baseunicorn/core/db";
import { ago, Empty, Section, Status, Table } from "@/components/cockpit/ui";
import { pageAccess } from "@/lib/cockpit";
import { newTask } from "../actions";

export const metadata: Metadata = { title: "Tasks" };
export const dynamic = "force-dynamic";

const FILTERS: [string, string, TaskStatus[] | null][] = [
  ["open", "Open", ["todo", "running", "waiting_approval", "blocked"]],
  ["waiting", "Waiting for you", ["waiting_approval"]],
  ["done", "Done", ["done"]],
  ["all", "All", null],
];

export default async function Tasks({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ f?: string }> }) {
  const { id } = await params;
  const { f = "open" } = await searchParams;
  await pageAccess(id);
  const filter = FILTERS.find((x) => x[0] === f) ?? FILTERS[0];
  const [tasks, agents] = await Promise.all([
    db().task.findMany({ where: { brandId: id, ...(filter[2] ? { status: { in: filter[2] } } : {}) }, orderBy: { updatedAt: "desc" }, take: 100, include: { agent: { select: { slug: true } }, _count: { select: { children: true, runs: true } } } }),
    db().agent.findMany({ where: { brandId: id, enabled: true }, orderBy: { slug: "asc" }, select: { slug: true, title: true } }),
  ]);
  return (
    <div>
      <Section title="Give a task" aside={<span className="text-xs text-ink/50">The agent starts within seconds when the engine is running.</span>}>
        {agents.length === 0 ? (
          <Empty>Hire the team first (Today).</Empty>
        ) : (
          <form action={newTask} className="grid gap-3 border border-line bg-white p-5 sm:grid-cols-[220px_1fr]">
            <input type="hidden" name="brandId" value={id} />
            <select name="agent" className="field" aria-label="Agent" defaultValue="brand-ceo">
              {agents.map((a) => <option key={a.slug} value={a.slug}>{a.title}</option>)}
            </select>
            <input name="title" required minLength={3} className="field" placeholder="e.g. Why did CM2 fall last week?" aria-label="Title" />
            <textarea name="body" rows={2} className="field sm:col-span-2 h-auto py-2" placeholder="Details (optional)" aria-label="Details" />
            <div className="sm:col-span-2"><button className="btn btn-ink btn-sm">Assign</button></div>
          </form>
        )}
      </Section>
      <Section
        title="Tasks"
        aside={
          <div className="flex gap-1">
            {FILTERS.map(([k, label]) => (
              <Link key={k} href={`?f=${k}`} className={`label px-2 py-1 text-xs ${k === filter[0] ? "bg-ink text-white" : "text-ink/60 hover:text-ink"}`}>{label}</Link>
            ))}
          </div>
        }
      >
        {tasks.length === 0 ? (
          <Empty>No tasks here.</Empty>
        ) : (
          <Table head={["Task", "Agent", "From", "Status", "Updated"]}>
            {tasks.map((t) => (
              <tr key={t.id}>
                <td className="max-w-[420px]">
                  <Link href={`/app/brand/${id}/tasks/${t.id}`} className="text-ink hover:underline">{t.title}</Link>
                  {t._count.children > 0 && <span className="label ml-2 text-xs text-ink/50">{t._count.children} subtasks</span>}
                </td>
                <td className="label text-xs">{t.agent?.slug ?? "—"}</td>
                <td className="label text-xs text-ink/60">{t.origin}</td>
                <td><Status s={t.status} /></td>
                <td className="label whitespace-nowrap text-xs text-ink/60">{ago(t.updatedAt)}</td>
              </tr>
            ))}
          </Table>
        )}
      </Section>
    </div>
  );
}
