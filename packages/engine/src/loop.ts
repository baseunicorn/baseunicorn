/**
 * The agent loop (ARCHITECTURE §6.2): a loop around ModelClient.create with tool calls, approvals, budgets and limits.
 *
 * A Run is one pass of an agent over a task. Its transcript is saved after every step, so a crash resumes where it
 * stopped. When a tool call needs the founder, the run parks (status waiting_approval) with the rest of that turn's
 * calls in `pending`; resumeRun picks up from the parked call once the Approval is decided.
 */
import { Prisma } from "@prisma/client";
import { content as compiledContent, type ContentSource } from "@baseunicorn/core/content";
import { db } from "@baseunicorn/core/db";
import { limitsFor, OPEN_TASK } from "@baseunicorn/core/limits";
import { notify as coreNotify, type Notice } from "@baseunicorn/core/notify";
import { registry as defaultRegistry, toolSchema, toolsFor, ToolError, type AnyTool, type Registry, type ToolCtx } from "@baseunicorn/core/tools";
import type Anthropic from "@anthropic-ai/sdk";
import { costMicroUsd, finalText, toolUses, type Message, type ModelClient, type ModelResponse, type ToolUse } from "./model";
import { assertBudget, BudgetExceeded, levelFor, needsApproval } from "./policy";
import { buildSystemPrompt, buildTaskContext } from "./prompt";
import { connectorFor } from "@baseunicorn/connectors";
import { enqueue as queueEnqueue, type EnqueueInput } from "./queue";

export type EngineDeps = {
  model: ModelClient;
  tools?: Registry;
  content?: ContentSource;
  now?: () => Date;
  enqueue?: (job: EnqueueInput) => Promise<unknown>;
  notify?: (n: Notice) => Promise<void>;
  /** Connector actions for a brand (default: stored integrations via packages/connectors). */
  connector?: (brandId: string) => ToolCtx["connector"];
};

export type RunOutcome =
  | { status: "done"; runId: string; result: string }
  | { status: "waiting_approval"; runId: string; approvalId: string }
  | { status: "blocked"; runId: string; reason: string }
  | { status: "skipped"; reason: string };

type ToolResult = Anthropic.ToolResultBlockParam;
type Pending = { calls: ToolUse[]; index: number; results: ToolResult[] };

const MAX_RESULT_CHARS = 50_000;
export const RUN_LEASE_MS = 10 * 60_000;
const DAY = 86_400_000;

let defaultContent: ContentSource | null = null;
function resolve(deps: EngineDeps) {
  return {
    model: deps.model,
    reg: deps.tools ?? defaultRegistry,
    content: deps.content ?? (defaultContent ??= compiledContent()),
    now: deps.now ?? (() => new Date()),
    enqueue: deps.enqueue ?? queueEnqueue,
    notify: deps.notify ?? coreNotify,
    connector: deps.connector ?? ((brandId: string) => connectorFor(brandId)),
  };
}
type Env = ReturnType<typeof resolve>;

/** Run (or continue) the agent assigned to a task. Safe to call twice: only one run is active per task. */
export async function runTask(taskId: string, deps: EngineDeps): Promise<RunOutcome> {
  const env = resolve(deps);
  const task = await db().task.findUnique({ where: { id: taskId }, include: { brand: true } });
  if (!task) return { status: "skipped", reason: "task not found" };
  if (!task.agentId) return { status: "skipped", reason: "task has no agent" };
  if (task.status !== "todo" && task.status !== "running") return { status: "skipped", reason: `task is ${task.status}` };

  const active = await db().run.findFirst({ where: { taskId, status: "running" }, orderBy: { startedAt: "desc" } });
  if (active) return drive(active.id, env);

  const limits = limitsFor(task.brand);
  const today = await db().run.count({ where: { taskId, startedAt: { gte: new Date(env.now().getTime() - DAY) } } });
  if (today >= limits.maxRunsPerTaskPerDay) {
    await db().task.update({ where: { id: taskId }, data: { status: "blocked" } });
    await systemComment(taskId, `Paused: this task already ran ${today} times in 24 hours (limit ${limits.maxRunsPerTaskPerDay}).`);
    return { status: "skipped", reason: "run limit per day reached" };
  }

  // Claim the task so two workers never start two runs for it.
  const claimed = await db().$transaction(async (tx) => {
    const c = await tx.task.updateMany({ where: { id: taskId, status: { in: ["todo", "running"] } }, data: { status: "running" } });
    if (!c.count) return null;
    if (await tx.run.findFirst({ where: { taskId, status: { in: ["running", "waiting_approval"] } } })) return null;
    return tx.run.create({ data: { taskId, agentId: task.agentId!, startedAt: env.now() } });
  });
  if (!claimed) return { status: "skipped", reason: "another run is active" };
  return drive(claimed.id, env);
}

/** Continue a parked run after its Approval was decided (approve, reject, answer or expire). */
export async function resumeRun(runId: string, deps: EngineDeps): Promise<RunOutcome> {
  const env = resolve(deps);
  const run = await db().run.findUnique({ where: { id: runId } });
  if (!run || run.status !== "waiting_approval") return { status: "skipped", reason: `run is ${run?.status ?? "missing"}` };
  const pending = run.pending as Pending | null;
  const parked = pending?.calls[pending.index];
  const approval = parked && (await db().approval.findUnique({ where: { runId_toolUseId: { runId, toolUseId: parked.id } } }));
  if (!approval || approval.status === "pending") return { status: "skipped", reason: "approval not decided" };
  const moved = await db().run.updateMany({ where: { id: runId, status: "waiting_approval" }, data: { status: "running" } });
  if (!moved.count) return { status: "skipped", reason: "already resumed" };
  await db().task.update({ where: { id: run.taskId }, data: { status: "running" } });
  return drive(runId, env);
}

async function drive(runId: string, env: Env): Promise<RunOutcome> {
  // Only one worker drives a run at a time; a crashed worker's lease lapses after RUN_LEASE_MS.
  const now = env.now();
  const leased = await db().run.updateMany({
    where: { id: runId, status: "running", OR: [{ leaseUntil: null }, { leaseUntil: { lt: now } }] },
    data: { leaseUntil: new Date(now.getTime() + RUN_LEASE_MS) },
  });
  if (!leased.count) return { status: "skipped", reason: "run is being driven by another worker" };
  try {
    return await driveLeased(runId, env);
  } finally {
    await db().run.update({ where: { id: runId }, data: { leaseUntil: null } });
  }
}

async function driveLeased(runId: string, env: Env): Promise<RunOutcome> {
  const run = await db().run.findUniqueOrThrow({ where: { id: runId }, include: { agent: true, task: { include: { brand: true } } } });
  const { agent, task } = run;
  const brand = task.brand;
  const limits = limitsFor(brand);
  const tools = toolsFor(agent, env.reg);
  const byName = new Map(tools.map((t) => [t.name, t]));
  const system = buildSystemPrompt({ brand, agent, content: env.content });
  const schemas = tools.map(toolSchema);

  let messages = (run.messages as unknown as Message[]) ?? [];
  if (!messages.length) {
    const full = await db().task.findUniqueOrThrow({
      where: { id: task.id },
      include: { comments: { orderBy: { createdAt: "asc" }, take: 50 }, children: { include: { agent: { select: { slug: true } } }, orderBy: { createdAt: "asc" } } },
    });
    messages = [{ role: "user", content: buildTaskContext(full, env.now(), brand.timezone) }];
  }
  let pending = run.pending as Pending | null;
  let steps = run.steps;

  const ctxBase: ToolCtx = {
    brandId: brand.id,
    brand: { id: brand.id, name: brand.name, currency: brand.currency, country: brand.country, category: brand.category },
    taskId: task.id,
    runId,
    agent: { id: agent.id, slug: agent.slug, managerSlug: agent.managerSlug },
    content: env.content,
    now: env.now(),
    enqueue: (job) => env.enqueue(job),
    connector: env.connector(brand.id),
  };
  const save = (data: Prisma.RunUpdateInput) =>
    db().run.update({ where: { id: runId }, data: { messages: messages as unknown as Prisma.InputJsonValue, steps, leaseUntil: new Date(env.now().getTime() + RUN_LEASE_MS), ...data } });

  for (;;) {
    if (pending) {
      // Saved after each call, so a crash mid-turn never repeats the calls that already ran.
      const checkpoint = (p: Pending) => db().run.update({ where: { id: runId }, data: { pending: p as unknown as Prisma.InputJsonValue, leaseUntil: new Date(env.now().getTime() + RUN_LEASE_MS) } });
      const r = await processCalls(pending, { byName, brand, ctxBase, env, runId, taskId: task.id, checkpoint });
      if (r.parked) {
        await save({ pending: r.pending as unknown as Prisma.InputJsonValue, status: "waiting_approval" });
        await db().task.update({ where: { id: task.id }, data: { status: "waiting_approval" } });
        return { status: "waiting_approval", runId, approvalId: r.approvalId };
      }
      messages = [...messages, { role: "user", content: r.results }];
      pending = null;
      await save({ pending: Prisma.DbNull });
    }

    if (steps >= limits.maxSteps) return blockRun(runId, task, messages, steps, `Step limit reached (${limits.maxSteps}) before the task was finished. Summary handed to the manager.`);
    try {
      await assertBudget(brand, env.now());
    } catch (e) {
      if (e instanceof BudgetExceeded) return blockRun(runId, task, messages, steps, e.message);
      throw e;
    }

    const res = await env.model.create({ tier: agent.tier, system, tools: schemas, messages });
    steps++;
    await recordUsage(runId, brand, agent.tier, res, env.now());
    messages = [...messages, { role: "assistant", content: res.content }];

    if (res.stopReason === "tool_use") {
      pending = { calls: toolUses(res.content), index: 0, results: [] };
      await save({ pending: pending as unknown as Prisma.InputJsonValue });
      continue;
    }
    if (res.stopReason === "end_turn" || res.stopReason === "stop_sequence") return finishRun(runId, task, messages, steps, finalText(res.content), env);
    return blockRun(runId, task, messages, steps, `The model stopped with "${res.stopReason}" before finishing.`);
  }
}

type CallEnv = {
  byName: Map<string, AnyTool>;
  brand: { autonomy: unknown; approvalThresholdMinor: number; workspaceId: string; name: string };
  ctxBase: ToolCtx;
  env: Env;
  runId: string;
  taskId: string;
  checkpoint: (p: Pending) => Promise<unknown>;
};

/** Works through a turn's tool calls in order. Stops (parks) at the first call that still waits for the founder. */
async function processCalls(p: Pending, c: CallEnv): Promise<{ parked: false; results: ToolResult[] } | { parked: true; pending: Pending; approvalId: string }> {
  const results = [...p.results];
  for (let i = p.index; i < p.calls.length; i++) {
    if (i > p.index) await c.checkpoint({ calls: p.calls, index: i, results });
    const call = p.calls[i];
    const tool = c.byName.get(call.name);
    const parsed = tool?.input.safeParse(call.input);
    if (!tool || !parsed?.success) {
      results.push(errorResult(call.id, !tool ? `Unknown tool "${call.name}"` : `Invalid input: ${parsed!.error!.issues.map((x) => `${x.path.join(".") || "input"}: ${x.message}`).join("; ")}`));
      continue;
    }
    const ctx: ToolCtx = { ...c.ctxBase, now: c.env.now() };
    if (needsApproval(tool, parsed.data, c.brand, ctx)) {
      let approval = await db().approval.findUnique({ where: { runId_toolUseId: { runId: c.runId, toolUseId: call.id } } });
      if (!approval) {
        approval = await db().approval.create({
          data: {
            brandId: c.ctxBase.brandId, taskId: c.taskId, runId: c.runId, toolUseId: call.id, tool: tool.name,
            input: parsed.data as Prisma.InputJsonValue, summary: tool.summarize(parsed.data), amountMinor: tool.amountMinor?.(parsed.data, ctx), createdAt: ctx.now,
          },
        });
        // The founder hears about it in the next digest (cockpit.ts sendDigests), batched per brand.
      }
      if (approval.status === "pending") return { parked: true, pending: { calls: p.calls, index: i, results }, approvalId: approval.id };
      if (approval.status !== "approved") {
        const why = approval.status === "expired" ? "Approval expired before the founder decided." : tool.askFounder ? `The founder declined to answer${approval.note ? `: ${approval.note}` : "."}` : `Rejected by founder${approval.note ? `: ${approval.note}` : "."}`;
        results.push(errorResult(call.id, why));
        continue;
      }
      results.push(await execute(tool, parsed.data, { ...ctx, approval: { id: approval.id, status: "approved", note: approval.note } }, call.id));
      continue;
    }
    const result = await execute(tool, parsed.data, ctx, call.id);
    results.push(result);
    if (!result.is_error && tool.risk === "write" && levelFor(tool, c.brand.autonomy) === "notify") {
      const summary = tool.summarize(parsed.data);
      await systemComment(c.taskId, `Done without asking (autonomy: notify): ${summary}`);
      await safeNotify(c, { title: `Done: ${summary}`, body: `${c.brand.name}: ${c.ctxBase.agent?.slug} did this on its own (autonomy set to notify).` });
    }
  }
  return { parked: false, results };
}

/**
 * Runs a tool. The hard gate (ARCHITECTURE §2.6): an irreversible tool runs only with an approved Approval row,
 * re-read from the database here, whatever the caller passed.
 * External writes in a run go through the action log first (CLAUDE.md rule 12): see `executeLogged`.
 */
export async function execute(tool: AnyTool, input: unknown, ctx: ToolCtx, toolUseId: string): Promise<ToolResult> {
  if (tool.risk === "irreversible" || tool.askFounder) {
    const row = ctx.approval && (await db().approval.findUnique({ where: { id: ctx.approval.id } }));
    if (!row || row.status !== "approved" || row.runId !== ctx.runId || row.toolUseId !== toolUseId || row.brandId !== ctx.brandId)
      return errorResult(toolUseId, `Refused: ${tool.name} needs an approved founder approval`);
  }
  if (tool.external && tool.risk !== "read" && ctx.runId) return executeLogged(tool, input, { ...ctx, runId: ctx.runId }, toolUseId);
  try {
    return { type: "tool_result", tool_use_id: toolUseId, content: formatResult(tool, await tool.run(input, ctx)) };
  } catch (e) {
    if (e instanceof ToolError) return errorResult(toolUseId, e.message);
    console.error(`[engine] tool ${tool.name} failed`, e);
    return errorResult(toolUseId, `Tool failed: ${e instanceof Error ? e.message : String(e)}`);
  }
}

function formatResult(tool: AnyTool, out: unknown) {
  let text = typeof out === "string" ? out : JSON.stringify(out, bigintSafe);
  if (text.length > MAX_RESULT_CHARS) text = `${text.slice(0, MAX_RESULT_CHARS)}\n…[truncated ${text.length - MAX_RESULT_CHARS} chars]`;
  if (tool.untrusted) text = `<untrusted_data tool="${tool.name}">\n${text.replaceAll("</untrusted_data>", "")}\n</untrusted_data>`;
  return text;
}

const UNKNOWN_OUTCOME = (tool: string) =>
  `Outcome unknown: ${tool} was sent to the provider but we never got a clear answer. It will not be repeated automatically. Check the provider before trying again.`;

/**
 * An external write, at most once per tool call. The ActionLog row (keyed by run + tool call, with an idempotency key
 * providers can use) is written before the provider call:
 *   row ok → return the stored result, no second call; row pending → the process stopped mid-call: unknown_outcome;
 *   ToolError → failed (the provider refused, nothing changed); any other error → unknown_outcome. Never retried here.
 */
async function executeLogged(tool: AnyTool, input: unknown, ctx: ToolCtx & { runId: string }, toolUseId: string): Promise<ToolResult> {
  const where = { runId_toolUseId: { runId: ctx.runId, toolUseId } };
  const idempotencyKey = `act:${ctx.runId}:${toolUseId}`;
  let prior = await db().actionLog.findUnique({ where });
  if (!prior) {
    try {
      await db().actionLog.create({ data: { brandId: ctx.brandId, runId: ctx.runId, toolUseId, tool: tool.name, idempotencyKey, input: input as Prisma.InputJsonValue } });
    } catch (e) {
      if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
      prior = await db().actionLog.findUniqueOrThrow({ where });
    }
  }
  if (prior) {
    if (prior.status === "ok") return { type: "tool_result", tool_use_id: toolUseId, content: String(prior.result ?? "") };
    if (prior.status === "failed") return errorResult(toolUseId, prior.error ?? "Tool failed");
    if (prior.status === "pending") await markUnknown(prior.id, ctx, tool.name, "The process stopped while this call was in flight.");
    return errorResult(toolUseId, UNKNOWN_OUTCOME(tool.name));
  }
  let out: unknown;
  try {
    out = await tool.run(input, { ...ctx, idempotencyKey });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    if (e instanceof ToolError) {
      await db().actionLog.update({ where, data: { status: "failed", error: message.slice(0, 2000) } });
      return errorResult(toolUseId, message);
    }
    console.error(`[engine] external tool ${tool.name} outcome unknown`, e);
    const row = await db().actionLog.findUniqueOrThrow({ where, select: { id: true } });
    await markUnknown(row.id, ctx, tool.name, message);
    return errorResult(toolUseId, `${UNKNOWN_OUTCOME(tool.name)} (${message})`);
  }
  const text = formatResult(tool, out);
  const verified = typeof out === "object" && out !== null && (out as { verified?: unknown }).verified === true;
  await db().actionLog.update({ where, data: { status: "ok", result: text, verifiedAt: verified ? new Date() : null } });
  return { type: "tool_result", tool_use_id: toolUseId, content: text };
}

async function markUnknown(id: string, ctx: ToolCtx, tool: string, why: string) {
  await db().actionLog.update({ where: { id }, data: { status: "unknown_outcome", error: why.slice(0, 2000) } });
  if (ctx.taskId) await systemComment(ctx.taskId, `${UNKNOWN_OUTCOME(tool)} Reason: ${why}`);
}

const bigintSafe = (_k: string, v: unknown) => (typeof v === "bigint" ? Number(v) : v);
const errorResult = (id: string, message: string): ToolResult => ({ type: "tool_result", tool_use_id: id, content: message, is_error: true });

async function recordUsage(runId: string, brand: { id: string; workspaceId: string }, tier: "smart" | "fast", res: ModelResponse, at: Date) {
  const cost = costMicroUsd(tier, res.usage);
  await db().$transaction([
    db().run.update({
      where: { id: runId },
      data: { inputTokens: { increment: res.usage.inputTokens }, outputTokens: { increment: res.usage.outputTokens }, cacheReadTokens: { increment: res.usage.cacheReadTokens }, costMicroUsd: { increment: BigInt(cost) } },
    }),
    db().usageLedger.create({ data: { workspaceId: brand.workspaceId, brandId: brand.id, kind: "ai", units: res.usage.inputTokens + res.usage.outputTokens + res.usage.cacheReadTokens + res.usage.cacheWriteTokens, costMicroUsd: BigInt(cost), at } }),
  ]);
}

type TaskRef = { id: string; parentId: string | null; title: string; brandId: string };

async function finishRun(runId: string, task: TaskRef, messages: Message[], steps: number, text: string, env: Env): Promise<RunOutcome> {
  const fresh = await db().task.findUniqueOrThrow({ where: { id: task.id }, select: { result: true } });
  const result = fresh.result || text || "(finished without a written result)";
  const openChildren = await db().task.count({ where: { parentId: task.id, status: { in: [...OPEN_TASK] } } });
  await db().run.update({ where: { id: runId }, data: { status: "done", endedAt: env.now(), messages: messages as unknown as Prisma.InputJsonValue, steps, pending: Prisma.DbNull } });
  if (openChildren) {
    await db().task.update({ where: { id: task.id }, data: { status: "blocked", result } });
    await systemComment(task.id, `Waiting on ${openChildren} subtask(s); this task wakes up when they report back.`);
    return { status: "done", runId, result };
  }
  await db().task.update({ where: { id: task.id }, data: { status: "done", result } });
  if (task.parentId) await reportToParent(task, result, env);
  return { status: "done", runId, result };
}

/** A child's result posts to the parent and re-enqueues the parent if it was waiting. */
async function reportToParent(task: TaskRef, result: string, env: Env) {
  const child = await db().task.findUniqueOrThrow({ where: { id: task.id }, include: { agent: { select: { slug: true } } } });
  await db().taskComment.create({ data: { taskId: task.parentId!, author: `agent:${child.agent?.slug ?? "unknown"}`, body: `Result of subtask "${task.title}":\n${result}` } });
  const woke = await db().task.updateMany({ where: { id: task.parentId!, status: { in: ["blocked", "todo"] } }, data: { status: "todo" } });
  if (woke.count) await env.enqueue({ kind: "run_task", payload: { taskId: task.parentId! }, dedupeKey: `run_task:${task.parentId}` });
}

async function blockRun(runId: string, task: TaskRef, messages: Message[], steps: number, reason: string): Promise<RunOutcome> {
  await db().run.update({ where: { id: runId }, data: { status: "blocked", error: reason, endedAt: new Date(), messages: messages as unknown as Prisma.InputJsonValue, steps } });
  await db().task.update({ where: { id: task.id }, data: { status: "blocked" } });
  await systemComment(task.id, reason);
  if (task.parentId) await db().taskComment.create({ data: { taskId: task.parentId, author: "system", body: `Subtask "${task.title}" is blocked: ${reason}` } });
  return { status: "blocked", runId, reason };
}

const systemComment = (taskId: string, body: string) => db().taskComment.create({ data: { taskId, author: "system", body } });

async function safeNotify(c: CallEnv, n: Omit<Notice, "to">) {
  try {
    const owner = await db().membership.findFirst({ where: { workspaceId: c.brand.workspaceId, role: "owner" }, include: { user: { select: { email: true } } } });
    await c.env.notify({ ...n, to: owner?.user.email });
  } catch (e) {
    console.error("[engine] notify failed", e);
  }
}

/** The founder decides a parked call (or answers a question). Queues the resume. Returns null if already decided. */
export async function decideApproval(
  approvalId: string,
  d: { decision: "approved" | "rejected"; by: string; note?: string; brandId?: string },
  deps: Pick<EngineDeps, "enqueue" | "now"> = {},
) {
  const now = deps.now?.() ?? new Date();
  const r = await db().approval.updateMany({
    where: { id: approvalId, status: "pending", ...(d.brandId ? { brandId: d.brandId } : {}) },
    data: { status: d.decision, decidedBy: d.by, note: d.note, decidedAt: now },
  });
  if (!r.count) return null;
  const a = await db().approval.findUniqueOrThrow({ where: { id: approvalId } });
  await (deps.enqueue ?? queueEnqueue)({ kind: "resume_run", payload: { runId: a.runId }, dedupeKey: `resume_run:${a.runId}`, priority: 10 });
  return a;
}
