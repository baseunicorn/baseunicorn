/**
 * External writes run at most once per tool call (CLAUDE.md rule 12): the ActionLog row is written before the provider
 * call, a replay returns the logged result, a call cut off mid-flight becomes unknown_outcome and is never repeated,
 * and the loop saves its progress after every call of a turn.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { db } from "@baseunicorn/core/db";
import { defineTool, makeRegistry, ToolError, type ToolCtx } from "@baseunicorn/core/tools";
import { hasTestDb, resetDb } from "./db";
import { deps, effects, makeBrand, makeTask, resetEffects, testContent, testRegistry } from "./fixtures";
import { calls, call, ScriptedModel, say } from "../src/model";
import { decideApproval, execute, resumeRun, runTask } from "../src/loop";

const seen: { index: number; results: number }[] = [];
const peek = defineTool({
  name: "test_peek",
  description: "Reads the run's saved progress (test only).",
  input: z.object({}),
  risk: "read",
  summarize: () => "peek",
  run: async (_i, ctx) => {
    const p = (await db().run.findUniqueOrThrow({ where: { id: ctx.runId! } })).pending as { index: number; results: unknown[] };
    seen.push({ index: p.index, results: p.results.length });
    return { ok: true };
  },
});
let failWith: Error | null = null;
const ship = defineTool({
  name: "test_ship",
  description: "Books a courier pickup (external write).",
  input: z.object({ order: z.string() }),
  risk: "write",
  external: true,
  summarize: (i) => `Ship ${i.order}`,
  run: async (i, ctx) => {
    if (failWith) throw failWith;
    effects.messages.push(`${i.order}:${ctx.idempotencyKey}`);
    return { booked: i.order, verified: true };
  },
});
const reg = makeRegistry([...testRegistry.values(), peek, ship]);

async function runCtx() {
  const { brand, agents } = await makeBrand({ autonomy: { test_ship: "auto" } });
  const task = await makeTask(brand.id, agents["ops-lead"].id);
  const run = await db().run.create({ data: { taskId: task.id, agentId: agents["ops-lead"].id } });
  const ctx: ToolCtx = { brandId: brand.id, brand, taskId: task.id, runId: run.id, content: testContent, now: new Date() };
  return { brand, agents, task, run, ctx };
}

describe.skipIf(!hasTestDb)("external writes are logged and never repeated", () => {
  beforeEach(async () => {
    await resetDb();
    resetEffects();
    seen.length = 0;
    failWith = null;
  });

  it("a replayed call returns the logged result without calling the provider again", async () => {
    const { run, ctx } = await runCtx();
    const first = await execute(ship, { order: "#1" }, ctx, "toolu_a");
    const again = await execute(ship, { order: "#1" }, ctx, "toolu_a");
    expect(effects.messages).toEqual([`#1:act:${run.id}:toolu_a`]); // one provider call, with the stable key
    expect(again).toEqual(first);
    expect(await db().actionLog.findUniqueOrThrow({ where: { runId_toolUseId: { runId: run.id, toolUseId: "toolu_a" } } })).toMatchObject({ status: "ok", tool: "test_ship", idempotencyKey: `act:${run.id}:toolu_a` });
    expect((await db().actionLog.findFirstOrThrow()).verifiedAt).not.toBeNull();
  });

  it("a call cut off mid-flight is unknown_outcome: not repeated, and the task says so", async () => {
    const { brand, run, task, ctx } = await runCtx();
    await db().actionLog.create({ data: { brandId: brand.id, runId: run.id, toolUseId: "toolu_b", tool: "test_ship", idempotencyKey: `act:${run.id}:toolu_b`, input: { order: "#2" } } });
    const r = await execute(ship, { order: "#2" }, ctx, "toolu_b");
    expect(r).toMatchObject({ is_error: true });
    expect(String(r.content)).toMatch(/Outcome unknown.*will not be repeated/);
    expect(effects.messages).toEqual([]);
    expect((await db().actionLog.findFirstOrThrow()).status).toBe("unknown_outcome");
    expect((await db().taskComment.findFirstOrThrow({ where: { taskId: task.id } })).body).toMatch(/stopped while this call was in flight/);
    expect(await execute(ship, { order: "#2" }, ctx, "toolu_b")).toMatchObject({ is_error: true });
    expect(effects.messages).toEqual([]);
  });

  it("a refusal (ToolError) is failed; any other error is unknown_outcome", async () => {
    const { ctx } = await runCtx();
    failWith = new ToolError("Courier refused: pincode not serviceable");
    expect(await execute(ship, { order: "#3" }, ctx, "toolu_c")).toMatchObject({ is_error: true, content: "Courier refused: pincode not serviceable" });
    failWith = new Error("socket hang up");
    expect(String((await execute(ship, { order: "#4" }, ctx, "toolu_d")).content)).toMatch(/Outcome unknown.*socket hang up/);
    const rows = await db().actionLog.findMany({ orderBy: { toolUseId: "asc" } });
    expect(rows.map((r) => r.status)).toEqual(["failed", "unknown_outcome"]);
  });

  it("an approved irreversible write is logged once even if the run is resumed twice", async () => {
    const { brand, agents } = await makeBrand();
    const task = await makeTask(brand.id, agents["cx-lead"].id);
    const model = new ScriptedModel([call("test_refund", { order: "#9", amount: 20 }), say("Refunded.")]);
    const { d } = deps(model);
    await runTask(task.id, d);
    const a = await db().approval.findFirstOrThrow({ where: { taskId: task.id } });
    await decideApproval(a.id, { decision: "approved", by: "founder" }, d);
    expect((await resumeRun(a.runId, d)).status).toBe("done");
    expect((await resumeRun(a.runId, d)).status).toBe("skipped");
    expect(effects.refunds).toEqual([20]);
    expect(await db().actionLog.findFirstOrThrow({ where: { runId: a.runId } })).toMatchObject({ tool: "test_refund", status: "ok" });
  });

  it("saves the turn's progress after every call, so a crash never re-runs a finished call", async () => {
    const { brand, agents } = await makeBrand({ autonomy: { test_ship: "auto" } });
    await db().agent.update({ where: { id: agents["ops-lead"].id }, data: { tools: ["test_ship", "test_peek", "get_brand"] } });
    const task = await makeTask(brand.id, agents["ops-lead"].id);
    const model = new ScriptedModel([calls([{ name: "get_brand", input: {} }, { name: "test_ship", input: { order: "#5" } }, { name: "test_peek", input: {} }]), say("done")]);
    expect((await runTask(task.id, deps(model, { tools: reg }).d)).status).toBe("done");
    expect(seen).toEqual([{ index: 2, results: 2 }]); // before the 3rd call, the first two results were already saved
    expect(effects.messages).toHaveLength(1);
  });
});
