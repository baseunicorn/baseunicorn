import { db } from "@baseunicorn/core/db";
import { whyFromRun, type ApprovalView } from "@/components/cockpit/approval-card";

/** Pending approvals and questions for a brand (or one task), with the agent's reason pulled from the run. */
export async function pendingApprovals(brandId: string, taskId?: string): Promise<ApprovalView[]> {
  const rows = await db().approval.findMany({
    where: { brandId, status: "pending", ...(taskId ? { taskId } : {}) },
    orderBy: { createdAt: "asc" },
    include: { task: { select: { title: true, agent: { select: { slug: true } } } }, run: { select: { messages: true } } },
  });
  return rows.map((a) => ({
    id: a.id,
    brandId,
    tool: a.tool,
    summary: a.summary,
    input: a.input,
    amountMinor: a.amountMinor,
    createdAt: a.createdAt,
    agent: a.task.agent?.slug ?? null,
    taskId: a.taskId,
    taskTitle: a.task.title,
    why: whyFromRun(a.run.messages, a.toolUseId),
  }));
}
