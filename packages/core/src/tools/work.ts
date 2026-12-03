/** Work tools every agent has: delegate, comment, finish, ask the founder, read skills and pack rules. */
import { z } from "zod";
import { db } from "../db";
import { limitsFor, OPEN_TASK } from "../limits";
import { defineTool, ToolError, type ToolCtx } from "./define";

function needTask(ctx: ToolCtx) {
  if (!ctx.taskId || !ctx.agent) throw new ToolError("This tool only works inside a task run");
  return { taskId: ctx.taskId, agent: ctx.agent };
}

/** Number of ancestors of a task (a top-level task has depth 0). */
export async function taskDepth(taskId: string, brandId: string) {
  let depth = 0;
  let cur = await db().task.findFirst({ where: { id: taskId, brandId }, select: { parentId: true } });
  while (cur?.parentId) {
    depth++;
    cur = await db().task.findFirst({ where: { id: cur.parentId, brandId }, select: { parentId: true } });
  }
  return depth;
}

/** Delegation rule (ARCHITECTURE §6.3): direct reports or your manager; the Brand CEO may also reach any lead. */
export function canDelegate(from: { slug: string; managerSlug: string | null }, to: { slug: string; managerSlug: string | null }, all: { slug: string; managerSlug: string | null }[]) {
  if (to.slug === from.slug) return false;
  if (to.managerSlug === from.slug) return true;
  if (from.managerSlug && to.slug === from.managerSlug) return true;
  if (from.slug === "brand-ceo") return to.managerSlug === "brand-ceo" || all.some((a) => a.managerSlug === to.slug);
  return false;
}

export const createTask = defineTool({
  name: "create_task",
  description: "Delegate work: create a subtask for one of your direct reports or your manager (the Brand CEO may also assign any team lead). The subtask's result is posted back to this task when it finishes.",
  input: z.object({ assignee: z.string().describe("Agent slug, e.g. inventory-planner"), title: z.string().min(3).max(200), body: z.string().max(8000).default("") }),
  risk: "write",
  mcp: false,
  summarize: (i) => `Delegate "${i.title}" to ${i.assignee}`,
  async run(i, ctx) {
    const { taskId, agent } = needTask(ctx);
    const all = await db().agent.findMany({ where: { brandId: ctx.brandId, enabled: true }, select: { id: true, slug: true, managerSlug: true } });
    const target = all.find((a) => a.slug === i.assignee);
    if (!target) throw new ToolError(`No active agent "${i.assignee}" in this brand`);
    if (!canDelegate({ slug: agent.slug, managerSlug: agent.managerSlug }, target, all))
      throw new ToolError(`You (${agent.slug}) can delegate only to your direct reports or your manager. "${i.assignee}" is outside your line; ask your manager instead.`);
    const brand = await db().brand.findUniqueOrThrow({ where: { id: ctx.brandId }, select: { profile: true } });
    const limits = limitsFor(brand);
    if ((await taskDepth(taskId, ctx.brandId)) + 1 > limits.maxDepth) throw new ToolError(`Subtask depth limit (${limits.maxDepth}) reached: do this yourself or report back`);
    const open = await db().task.count({ where: { brandId: ctx.brandId, parentId: taskId, status: { in: [...OPEN_TASK] } } });
    if (open >= limits.maxOpenSubtasks) throw new ToolError(`This task already has ${open} open subtasks (limit ${limits.maxOpenSubtasks}); wait for some to finish`);
    const child = await db().task.create({
      data: { brandId: ctx.brandId, agentId: target.id, parentId: taskId, title: i.title, body: i.body, origin: "agent", createdBy: `agent:${agent.slug}` },
    });
    await ctx.enqueue?.({ kind: "run_task", payload: { taskId: child.id }, dedupeKey: `run_task:${child.id}` });
    return { task_id: child.id, assignee: target.slug, status: "todo", note: "You'll get the result as a comment on your task. End your turn if you have nothing else to do meanwhile." };
  },
});

export const comment = defineTool({
  name: "comment",
  description: "Add a progress note to the current task (visible to the founder and your manager).",
  input: z.object({ body: z.string().min(1).max(8000) }),
  risk: "write",
  mcp: false,
  summarize: (i) => `Comment: ${i.body.slice(0, 80)}`,
  async run(i, ctx) {
    const { taskId, agent } = needTask(ctx);
    const c = await db().taskComment.create({ data: { taskId, author: `agent:${agent.slug}`, body: i.body } });
    return { comment_id: c.id };
  },
});

export const completeTask = defineTool({
  name: "complete_task",
  description: "Record the final result of the current task (what was done, numbers, links, open questions). Then end your turn.",
  input: z.object({ result: z.string().min(1).max(20000) }),
  risk: "write",
  mcp: false,
  summarize: (i) => `Complete task: ${i.result.slice(0, 80)}`,
  async run(i, ctx) {
    const { taskId } = needTask(ctx);
    await db().task.updateMany({ where: { id: taskId, brandId: ctx.brandId }, data: { result: i.result } });
    return { recorded: true };
  },
});

export const askFounder = defineTool({
  name: "ask_founder",
  description: "Ask the founder a question you cannot answer from data or skills. The task pauses until they answer; their answer is returned to you.",
  input: z.object({ question: z.string().min(5).max(2000), context: z.string().max(4000).optional() }),
  risk: "write",
  askFounder: true,
  mcp: false,
  summarize: (i) => i.question,
  async run(_i, ctx) {
    if (ctx.approval?.status !== "approved") throw new ToolError("The founder did not answer this question");
    return { answer: ctx.approval.note ?? "" };
  },
});

export const readSkill = defineTool({
  name: "read_skill",
  description: "Load the full playbook for one of your skills (steps, numbers, decision rules, approval points).",
  input: z.object({ slug: z.string() }),
  risk: "read",
  brandless: true,
  summarize: (i) => `Read skill ${i.slug}`,
  async run(i, ctx) {
    const s = ctx.content.skill(i.slug);
    if (!s) throw new ToolError(`No skill "${i.slug}"`);
    return s;
  },
});

export const readPackRules = defineTool({
  name: "read_pack_rules",
  description: "Cited rules from a country × category pack (id, severity, source, as_of, verified/unverified). Unverified rules must be presented as 'check with an expert'.",
  input: z.object({ pack: z.string().describe("Pack slug, e.g. in-food-supplements"), severity: z.string().optional() }),
  risk: "read",
  brandless: true,
  summarize: (i) => `Read pack rules ${i.pack}`,
  async run(i, ctx) {
    const p = ctx.content.packs().find((x) => x.slug === i.pack);
    if (!p) throw new ToolError(`No pack "${i.pack}". Available: ${ctx.content.packs().map((x) => x.slug).join(", ")}`);
    return { pack: p.slug, as_of: p.as_of, rules: i.severity ? p.rules.filter((r) => r.severity === i.severity) : p.rules };
  },
});

export const WORK_TOOLS = [createTask, comment, completeTask, askFounder, readSkill, readPackRules];
