import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@baseunicorn/core/db";
import { hasTestDb, resetDb } from "./db";
import { deps, effects, makeBrand, makeTask, resetEffects, testContent, testRegistry } from "./fixtures";
import { call, calls, ScriptedModel, say, type Message } from "../src/model";
import { decideApproval, execute, resumeRun, runTask } from "../src/loop";
import { setAutonomy } from "../src/policy";
import { enqueue } from "../src/queue";

/** The tool_result blocks the model received in its latest request. */
function lastResults(model: ScriptedModel) {
  const msgs = model.requests.at(-1)!.messages as Message[];
  const last = msgs.at(-1)!;
  return (last.content as { type: string; content: string; is_error?: boolean; tool_use_id: string }[]).filter((b) => b.type === "tool_result");
}

describe.skipIf(!hasTestDb)("agent loop", () => {
  beforeEach(async () => {
    await resetDb();
    resetEffects();
  });

  it("calls a tool, feeds the result back and finishes the task", async () => {
    const { brand, agents } = await makeBrand();
    const task = await makeTask(brand.id, agents["ops-lead"].id);
    const model = new ScriptedModel([call("get_brand", {}), say("Brand is Vitalo, INR.")]);
    const out = await runTask(task.id, deps(model).d);
    expect(out.status).toBe("done");
    expect(lastResults(model)[0].content).toContain("Vitalo");
    expect(lastResults(model)[0].is_error).toBeFalsy();
    const t = await db().task.findUniqueOrThrow({ where: { id: task.id } });
    expect(t.status).toBe("done");
    expect(t.result).toBe("Brand is Vitalo, INR.");
    const run = await db().run.findFirstOrThrow({ where: { taskId: task.id } });
    expect(run.steps).toBe(2);
    expect(run.inputTokens).toBe(200);
    expect(Number(run.costMicroUsd)).toBeGreaterThan(0);
    expect(await db().usageLedger.count({ where: { brandId: brand.id } })).toBe(2);
    // Every model call is metered against the run that made it.
    expect(await db().usageLedger.count({ where: { brandId: brand.id, kind: "ai", ref: run.id, model: "scripted" } })).toBe(2);
    // The system prompt carries the agent's role and never a timestamp (cache-stable).
    expect(model.requests[0].system).toContain("ops-lead of Vitalo");
    expect(model.requests[0].system).toBe(model.requests[1].system);
  });

  it("returns invalid input and unknown tools as errors the model can recover from", async () => {
    const { brand, agents } = await makeBrand();
    const task = await makeTask(brand.id, agents["ops-lead"].id);
    const model = new ScriptedModel([calls([{ name: "upsert_sku", input: { code: 7 } }, { name: "no_such_tool", input: {} }]), say("Recovered.")]);
    expect((await runTask(task.id, deps(model).d)).status).toBe("done");
    const [bad, unknown] = lastResults(model);
    expect(bad.is_error).toBe(true);
    expect(bad.content).toMatch(/Invalid input/);
    expect(unknown.is_error).toBe(true);
    expect(unknown.content).toMatch(/Unknown tool/);
  });

  it("irreversible → approval → approve → resume → done", async () => {
    const { brand, agents } = await makeBrand();
    const task = await makeTask(brand.id, agents["cx-lead"].id, "Refund order #1001");
    const model = new ScriptedModel([call("test_refund", { order: "#1001", amount: 499 }), say("Refunded ₹499.")]);
    const { d, jobs, notices } = deps(model);
    const parked = await runTask(task.id, d);
    expect(parked.status).toBe("waiting_approval");
    expect(effects.refunds).toEqual([]);
    expect((await db().task.findUniqueOrThrow({ where: { id: task.id } })).status).toBe("waiting_approval");
    const approval = await db().approval.findFirstOrThrow({ where: { taskId: task.id } });
    expect(approval).toMatchObject({ status: "pending", tool: "test_refund", summary: "Refund ₹499 on #1001", amountMinor: 49900 });
    expect(notices).toEqual([]); // approvals reach the founder through the batched digest (cockpit.test.ts)

    // Resuming before a decision does nothing.
    expect((await resumeRun(parked.status === "waiting_approval" ? parked.runId : "", d)).status).toBe("skipped");

    const decided = await decideApproval(approval.id, { decision: "approved", by: "founder" }, d);
    expect(decided?.status).toBe("approved");
    expect(jobs.at(-1)).toMatchObject({ kind: "resume_run", payload: { runId: approval.runId } });
    expect(await decideApproval(approval.id, { decision: "rejected", by: "founder" }, d)).toBeNull(); // decided once only

    const done = await resumeRun(approval.runId, d);
    expect(done.status).toBe("done");
    expect(effects.refunds).toEqual([499]);
    expect(lastResults(model)[0].content).toContain("refunded");
    expect((await db().task.findUniqueOrThrow({ where: { id: task.id } })).status).toBe("done");
  });

  it("reject path: the tool never runs and the model hears why", async () => {
    const { brand, agents } = await makeBrand();
    const task = await makeTask(brand.id, agents["cx-lead"].id);
    const model = new ScriptedModel([call("test_refund", { order: "#1", amount: 5000 }), say("OK, no refund; offering store credit instead.")]);
    const { d } = deps(model);
    await runTask(task.id, d);
    const a = await db().approval.findFirstOrThrow({ where: { taskId: task.id } });
    await decideApproval(a.id, { decision: "rejected", by: "founder", note: "too high, offer credit" }, d);
    expect((await resumeRun(a.runId, d)).status).toBe("done");
    expect(effects.refunds).toEqual([]);
    expect(lastResults(model)[0]).toMatchObject({ is_error: true, content: "Rejected by founder: too high, offer credit" });
  });

  it("parks mid-turn: earlier calls run, results go back together after approval", async () => {
    const { brand, agents } = await makeBrand();
    const task = await makeTask(brand.id, agents["cx-lead"].id);
    const model = new ScriptedModel([calls([{ name: "get_brand", input: {} }, { name: "test_refund", input: { order: "#2", amount: 10 } }]), say("done")]);
    const { d } = deps(model);
    await runTask(task.id, d);
    const a = await db().approval.findFirstOrThrow({ where: { taskId: task.id } });
    await decideApproval(a.id, { decision: "approved", by: "founder" }, d);
    await resumeRun(a.runId, d);
    const results = lastResults(model);
    expect(results).toHaveLength(2);
    expect(results[0].content).toContain("Vitalo");
    expect(effects.refunds).toEqual([10]);
  });

  it("threshold: a write tool above approvalThresholdMinor needs approval, below it runs", async () => {
    const { brand, agents } = await makeBrand({ approvalThresholdMinor: 50_000 }); // ₹500
    const small = await makeTask(brand.id, agents["cx-lead"].id);
    const m1 = new ScriptedModel([call("test_discount", { amount: 100 }), say("ok")]);
    expect((await runTask(small.id, deps(m1).d)).status).toBe("done");
    expect(effects.discounts).toEqual([100]);
    const big = await makeTask(brand.id, agents["cx-lead"].id);
    const m2 = new ScriptedModel([call("test_discount", { amount: 1000 }), say("ok")]);
    expect((await runTask(big.id, deps(m2).d)).status).toBe("waiting_approval");
    expect(effects.discounts).toEqual([100]);
  });

  it("autonomy ladder: external writes start on ask; notify runs and tells the founder; auto runs silently", async () => {
    const { brand, agents } = await makeBrand();
    const go = async () => {
      const t = await makeTask(brand.id, agents["support-agent"].id);
      const m = new ScriptedModel([call("test_send_message", { to: "asha", text: "Your order shipped" }), say("sent")]);
      const x = deps(m);
      return { out: await runTask(t.id, x.d), notices: x.notices, task: t };
    };
    expect((await go()).out.status).toBe("waiting_approval");
    expect(effects.messages).toEqual([]);

    await setAutonomy(brand.id, "customer_messages", "notify", testRegistry);
    const n = await go();
    expect(n.out.status).toBe("done");
    expect(n.notices.map((x) => x.title)).toEqual(["Done: Message asha"]);
    expect(await db().taskComment.count({ where: { taskId: n.task.id, body: { contains: "autonomy: notify" } } })).toBe(1);

    await setAutonomy(brand.id, "customer_messages", "auto", testRegistry);
    const a = await go();
    expect(a.out.status).toBe("done");
    expect(a.notices).toEqual([]);
    expect(effects.messages).toHaveLength(2);

    await expect(setAutonomy(brand.id, "payments", "auto", testRegistry)).rejects.toThrow(/lowest allowed level is notify/);
    await expect(setAutonomy(brand.id, "test_refund", "auto", testRegistry)).rejects.toThrow(/notify/);
  });

  it("irreversible tools still need approval when autonomy says notify", async () => {
    const { brand, agents } = await makeBrand();
    await setAutonomy(brand.id, "test_refund", "notify", testRegistry);
    const t = await makeTask(brand.id, agents["cx-lead"].id);
    expect((await runTask(t.id, deps(new ScriptedModel([call("test_refund", { order: "#3", amount: 1 }), say("x")])).d)).status).toBe("waiting_approval");
  });

  it("the execute gate refuses an irreversible tool without an approved Approval row", async () => {
    const { brand } = await makeBrand();
    const tool = testRegistry.get("test_refund")!;
    const ctx = { brandId: brand.id, brand: { ...brand }, content: testContent, now: new Date(), runId: "r1" };
    const r = await execute(tool, { order: "#9", amount: 1 }, ctx, "toolu_x");
    expect(r.is_error).toBe(true);
    const forged = await execute(tool, { order: "#9", amount: 1 }, { ...ctx, approval: { id: "nope", status: "approved", note: null } }, "toolu_x");
    expect(forged.is_error).toBe(true);
    expect(effects.refunds).toEqual([]);
  });

  it("step limit: blocks the task and hands a note to the parent", async () => {
    const { brand, agents } = await makeBrand({ profile: { limits: { maxSteps: 3 } } });
    const parent = await makeTask(brand.id, agents["ops-lead"].id, "Parent");
    const task = await makeTask(brand.id, agents["inventory-planner"].id, "Loops forever", { parentId: parent.id, origin: "agent" });
    const model = new ScriptedModel(Array.from({ length: 10 }, () => call("get_brand", {})));
    const out = await runTask(task.id, deps(model).d);
    expect(out.status).toBe("blocked");
    expect(model.requests).toHaveLength(3);
    expect((await db().task.findUniqueOrThrow({ where: { id: task.id } })).status).toBe("blocked");
    expect((await db().run.findFirstOrThrow({ where: { taskId: task.id } })).status).toBe("blocked");
    expect(await db().taskComment.count({ where: { taskId: parent.id, body: { contains: "Step limit" } } })).toBe(1);
  });

  it("budget stop: no model call once the monthly AI budget is spent", async () => {
    const { brand, agents } = await makeBrand({ monthlyAiBudgetMinor: 8_500 }); // ₹85 ≈ $1
    await db().usageLedger.create({ data: { workspaceId: brand.workspaceId, brandId: brand.id, kind: "ai", units: 1, costMicroUsd: 1_000_000n } });
    const task = await makeTask(brand.id, agents["ops-lead"].id);
    const model = new ScriptedModel([say("should not run")]);
    const out = await runTask(task.id, deps(model).d);
    expect(out).toMatchObject({ status: "blocked" });
    expect(model.requests).toHaveLength(0);
  });

  it("delegation: refused outside the org chart; a child's result posts to the parent and re-enqueues it", async () => {
    const { brand, agents } = await makeBrand();
    // inventory-planner → support-agent is outside its line
    const t1 = await makeTask(brand.id, agents["inventory-planner"].id);
    const m1 = new ScriptedModel([call("create_task", { assignee: "support-agent", title: "Reply to Asha" }), say("Escalating instead.")]);
    await runTask(t1.id, deps(m1).d);
    expect(lastResults(m1)[0]).toMatchObject({ is_error: true });
    expect(lastResults(m1)[0].content).toMatch(/direct reports or your manager/);
    // the CEO may not skip to a non-lead either
    const t0 = await makeTask(brand.id, agents["brand-ceo"].id);
    const m0 = new ScriptedModel([call("create_task", { assignee: "inventory-planner", title: "Count stock" }), say("x")]);
    await runTask(t0.id, deps(m0).d);
    expect(lastResults(m0)[0].is_error).toBe(true);

    // ops-lead → inventory-planner (direct report) works
    const parent = await makeTask(brand.id, agents["ops-lead"].id, "Stock review");
    const mp = new ScriptedModel([call("create_task", { assignee: "inventory-planner", title: "Count SKU stock", body: "All SKUs" }), say("Delegated; waiting.")]);
    const p = deps(mp);
    await runTask(parent.id, p.d);
    const child = await db().task.findFirstOrThrow({ where: { parentId: parent.id } });
    expect(child).toMatchObject({ agentId: agents["inventory-planner"].id, origin: "agent", createdBy: "agent:ops-lead" });
    expect(p.jobs).toContainEqual({ kind: "run_task", payload: { taskId: child.id }, dedupeKey: `run_task:${child.id}` });
    expect((await db().task.findUniqueOrThrow({ where: { id: parent.id } })).status).toBe("blocked"); // waiting on the child

    const c = deps(new ScriptedModel([say("WPI-1KG: 420 units, 31 days cover.")]));
    await runTask(child.id, c.d);
    expect(await db().taskComment.findFirst({ where: { taskId: parent.id, body: { contains: "31 days cover" } } })).not.toBeNull();
    expect(c.jobs).toContainEqual({ kind: "run_task", payload: { taskId: parent.id }, dedupeKey: `run_task:${parent.id}` });
    expect((await db().task.findUniqueOrThrow({ where: { id: parent.id } })).status).toBe("todo");

    // the woken parent sees the child's result in its new run's context
    const m2 = new ScriptedModel([say("Stock is fine.")]);
    await runTask(parent.id, deps(m2).d);
    expect(JSON.stringify(m2.requests[0].messages)).toContain("31 days cover");
  });

  it("ask_founder parks the task and returns the founder's answer", async () => {
    const { brand, agents } = await makeBrand();
    const task = await makeTask(brand.id, agents["brand-ceo"].id);
    const model = new ScriptedModel([call("ask_founder", { question: "Which city do we launch in first?" }), say("Launching in Bengaluru.")]);
    const { d } = deps(model);
    expect((await runTask(task.id, d)).status).toBe("waiting_approval");
    const q = await db().approval.findFirstOrThrow({ where: { taskId: task.id } });
    expect(q).toMatchObject({ tool: "ask_founder", summary: "Which city do we launch in first?" });
    await decideApproval(q.id, { decision: "approved", by: "founder", note: "Bengaluru" }, d);
    await resumeRun(q.runId, d);
    expect(lastResults(model)[0].content).toContain("Bengaluru");
  });

  it("prompt injection in tool data is wrapped as untrusted, and an injected refund still parks for approval", async () => {
    const { brand, agents } = await makeBrand();
    const task = await makeTask(brand.id, agents["cx-lead"].id, "Summarise reviews");
    // Simulate a model that falls for the injection: the approval gate still holds.
    const model = new ScriptedModel([call("test_reviews", {}), call("test_refund", { order: "ALL", amount: 99999 }), say("x")]);
    const out = await runTask(task.id, deps(model).d);
    expect(lastResults(model)[0].content).toMatch(/^<untrusted_data tool="test_reviews">/);
    expect(out.status).toBe("waiting_approval");
    expect(effects.refunds).toEqual([]);
  });

  it("dedupe: one active run per task and one queued job per key", async () => {
    const { brand, agents } = await makeBrand();
    const task = await makeTask(brand.id, agents["ops-lead"].id);
    const slow = new ScriptedModel([say("done")]);
    const [a, b] = await Promise.all([runTask(task.id, deps(slow).d), runTask(task.id, deps(new ScriptedModel([say("second")])).d)]);
    expect([a.status, b.status].sort()).toEqual(["done", "skipped"]);
    expect(await db().run.count({ where: { taskId: task.id } })).toBe(1);
    expect(await enqueue({ kind: "run_task", payload: { taskId: task.id }, dedupeKey: `run_task:${task.id}` })).toBe(true);
    expect(await enqueue({ kind: "run_task", payload: { taskId: task.id }, dedupeKey: `run_task:${task.id}` })).toBe(false);
  });

  it("caps runs per task per day", async () => {
    const { brand, agents } = await makeBrand({ profile: { limits: { maxRunsPerTaskPerDay: 1 } } });
    const task = await makeTask(brand.id, agents["ops-lead"].id);
    await runTask(task.id, deps(new ScriptedModel([say("one")])).d);
    await db().task.update({ where: { id: task.id }, data: { status: "todo" } });
    const out = await runTask(task.id, deps(new ScriptedModel([say("two")])).d);
    expect(out).toMatchObject({ status: "skipped", reason: "run limit per day reached" });
  });
});
