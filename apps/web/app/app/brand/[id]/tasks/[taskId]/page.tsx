import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@baseunicorn/core/db";
import { ApprovalCard } from "@/components/cockpit/approval-card";
import { ago, Empty, Prose, Section, Status, usd } from "@/components/cockpit/ui";
import { pendingApprovals } from "@/lib/approvals";
import { canManage, pageAccess } from "@/lib/cockpit";
import { cancel, comment } from "../../actions";

export const metadata: Metadata = { title: "Task" };
export const dynamic = "force-dynamic";

export default async function TaskPage({ params }: { params: Promise<{ id: string; taskId: string }> }) {
  const { id, taskId } = await params;
  const { brand, role } = await pageAccess(id);
  const task = await db().task.findFirst({
    where: { id: taskId, brandId: id },
    include: {
      agent: { select: { slug: true, title: true } },
      parent: { select: { id: true, title: true } },
      children: { orderBy: { createdAt: "asc" }, include: { agent: { select: { slug: true } } } },
      comments: { orderBy: { createdAt: "asc" } },
      runs: { orderBy: { startedAt: "desc" } },
      approvals: { where: { status: { not: "pending" } }, orderBy: { createdAt: "asc" } },
    },
  });
  if (!task) notFound();
  const approvals = await pendingApprovals(id, taskId);
  const open = ["todo", "blocked", "waiting_approval"].includes(task.status);
  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <Link href={`/app/brand/${id}/tasks`} className="label text-xs text-ink/60 hover:text-ink">← tasks</Link>
          <h2 className="display mt-2 text-[28px] leading-tight text-ink">{task.title}</h2>
          <p className="label mt-2 text-xs text-ink/55">
            {task.agent?.title ?? "Unassigned"} · from {task.createdBy} ({task.origin}) · {ago(task.createdAt)}
            {task.parent && <> · part of <Link className="underline" href={`/app/brand/${id}/tasks/${task.parent.id}`}>{task.parent.title}</Link></>}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Status s={task.status} />
          {open && canManage(role) && (
            <form action={cancel}>
              <input type="hidden" name="brandId" value={id} />
              <input type="hidden" name="taskId" value={task.id} />
              <button className="btn btn-ghost btn-sm">Cancel task</button>
            </form>
          )}
        </div>
      </div>

      {task.body && <div className="mt-6 border border-line bg-paper-2 p-5"><Prose text={task.body} /></div>}

      {approvals.length > 0 && (
        <Section title="Waiting for you">
          <div className="grid gap-4">{approvals.map((a) => <ApprovalCard key={a.id} a={a} currency={brand.currency} canDecide={canManage(role)} back={`/tasks/${task.id}`} />)}</div>
        </Section>
      )}

      <Section title="Result">
        {task.result ? <div className="border border-line bg-white p-6"><Prose text={task.result} /></div> : <Empty>{task.status === "running" ? "Working on it…" : "No result yet."}</Empty>}
      </Section>

      {task.children.length > 0 && (
        <Section title="Subtasks">
          <ul className="border border-line bg-white">
            {task.children.map((c) => (
              <li key={c.id} className="border-b border-line last:border-b-0">
                <Link href={`/app/brand/${id}/tasks/${c.id}`} className="flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-paper-2">
                  <span className="truncate">{c.title} <span className="label text-xs text-ink/50">→ {c.agent?.slug}</span></span>
                  <Status s={c.status} />
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {task.approvals.length > 0 && (
        <Section title="Decisions">
          <ul className="border border-line bg-white">
            {task.approvals.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 text-sm last:border-b-0">
                <span className="min-w-0">{a.summary}{a.note && <span className="text-ink/60"> — “{a.note}”</span>}</span>
                <span className="flex items-center gap-2"><Status s={a.status} /><span className="label text-xs text-ink/50">{a.decidedBy}</span></span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Runs">
        {task.runs.length === 0 ? (
          <Empty>Not started yet. Runs start when the engine picks the task up (`pnpm engine`).</Empty>
        ) : (
          <ul className="border border-line bg-white">
            {task.runs.map((r) => (
              <li key={r.id} className="border-b border-line last:border-b-0">
                <Link href={`/app/brand/${id}/runs/${r.id}`} className="flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-paper-2">
                  <span className="label text-xs">{ago(r.startedAt)} · {r.steps} steps · {usd(r.costMicroUsd)}</span>
                  <Status s={r.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Comments">
        <ul className="grid gap-2">
          {task.comments.map((c) => (
            <li key={c.id} className="border border-line bg-white px-4 py-3 text-sm">
              <span className="label text-xs text-ink/50">{c.author} · {ago(c.createdAt)}</span>
              <div className="mt-1 whitespace-pre-wrap text-ink">{c.body}</div>
            </li>
          ))}
        </ul>
        <form action={comment} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input type="hidden" name="brandId" value={id} />
          <input type="hidden" name="taskId" value={task.id} />
          <input name="body" className="field flex-1" placeholder="Add a comment (re-opens a finished task for the agent)" aria-label="Comment" />
          <button className="btn btn-ink btn-sm">Comment</button>
        </form>
      </Section>
    </div>
  );
}
