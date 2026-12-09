/**
 * External write ledger: idempotency key before the call, read-back after it, a timed-out write reconciled (never
 * retried blind), and a paused brand sending nothing. Against the test database and a fake Shopify.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { connectorFor, saveIntegration } from "@baseunicorn/connectors";
import { db } from "@baseunicorn/core/db";
import { registry, ToolError } from "@baseunicorn/core/tools";
import { hasTestDb, resetDb } from "./db";
import { deps, makeBrand, makeTask } from "./fixtures";
import { fakeShopify, storeState } from "./shopify-fake";
import { executeAction, setWritesPaused, WritesPaused } from "../src/actions";
import { decideApproval, resumeRun, runTask } from "../src/loop";
import { call, ScriptedModel, say } from "../src/model";
import { syncConnector } from "../src/sync";

process.env.ENGINE_SECRET_KEY ??= "test-engine-secret-key-0123456789";
const T = new Date("2026-12-09T04:30:00Z");
const PRICE = { variant: "WPI-1KG-CHOC", price: 2599 };

type Mode = "ok" | "timeout_after_apply" | "timeout_before_apply" | "server_error" | "readback_down";
async function setup() {
  const state = { current: storeState() };
  const { brand, agents } = await makeBrand({ timezone: "Asia/Kolkata" });
  const integration = await saveIntegration({ brandId: brand.id, key: "shopify", token: "shpat_test", scopes: ["write_products"], meta: { shop: "ledger-test.myshopify.com", currency: "INR" } });
  const fake = fakeShopify(() => state.current);
  await syncConnector(integration.id, "full", { fetch: fake.fetch, now: T, enqueue: async () => {} });
  const net = { mode: "ok" as Mode, sent: [] as string[] };
  const f = (async (url: string, init?: RequestInit) => {
    const op = /(?:query|mutation)\s+(\w+)/.exec(JSON.parse(String(init?.body)).query)?.[1] ?? "";
    net.sent.push(op);
    if (op === "UpdatePrice" && net.mode === "timeout_before_apply") throw new DOMException("The operation timed out.", "TimeoutError");
    if (op === "UpdatePrice" && net.mode === "server_error") return new Response("upstream", { status: 502 });
    if (op === "VariantPrice" && net.mode === "readback_down") throw new TypeError("fetch failed");
    const res = await fake.fetch(url, init);
    if (op === "UpdatePrice" && net.mode === "timeout_after_apply") throw new DOMException("The operation timed out.", "TimeoutError");
    return res;
  }) as unknown as typeof fetch;
  const actions = () => connectorFor(brand.id, { fetch: f })("shopify");
  const count = (op: string) => net.sent.filter((o) => o === op).length;
  return { brand, agents, fake, net, actions, count, f };
}
const spec = (brandId: string, key = "run1:toolu_1:0") => ({ brandId, provider: "shopify", action: "update_price", input: PRICE, idempotencyKey: key });
const rows = (brandId: string) => db().connectorActionExecution.findMany({ where: { brandId }, orderBy: { createdAt: "asc" } });

describe.skipIf(!hasTestDb)("external write ledger", () => {
  beforeEach(resetDb);

  it("persists the key, calls once, reads back; the same key never calls again", async () => {
    const s = await setup();
    const out = await executeAction(spec(s.brand.id), s.actions);
    expect(out).toMatchObject({ done: true, verified: true, new_price: 2599 });
    const [r] = await rows(s.brand.id);
    expect(r).toMatchObject({ status: "succeeded", attempts: 1, idempotencyKey: "run1:toolu_1:0" });
    expect(r.verifiedAt).not.toBeNull();
    expect(s.count("UpdatePrice")).toBe(1);
    expect(s.count("VariantPrice")).toBe(1);

    await executeAction(spec(s.brand.id), s.actions);
    expect(s.count("UpdatePrice")).toBe(1);
    await expect(executeAction({ ...spec(s.brand.id), input: { ...PRICE, price: 2799 } }, s.actions)).rejects.toThrow(/different payload/);
  });

  it("a write that timed out after Shopify applied it is reconciled, not sent again", async () => {
    const s = await setup();
    s.net.mode = "timeout_after_apply";
    await expect(executeAction(spec(s.brand.id), s.actions)).rejects.toBeInstanceOf(ToolError);
    expect((await rows(s.brand.id))[0].status).toBe("unknown_outcome");

    s.net.mode = "ok";
    // The agent asks again in a new tool call (new key, same payload): read back first, find it applied.
    const out = await executeAction(spec(s.brand.id, "run1:toolu_2:0"), s.actions);
    expect(out).toMatchObject({ done: true, reconciled: true });
    expect(s.count("UpdatePrice")).toBe(1);
    const all = await rows(s.brand.id);
    expect(all.map((r) => r.status)).toEqual(["succeeded", "succeeded"]);
    expect(all[0].reconciledAt).not.toBeNull();
  });

  it("a write that timed out before reaching Shopify is checked, found not applied, then sent once", async () => {
    const s = await setup();
    s.net.mode = "timeout_before_apply";
    await expect(executeAction(spec(s.brand.id), s.actions)).rejects.toThrow(/checked in shopify before anything is sent again/);
    s.net.mode = "ok";
    await executeAction(spec(s.brand.id), s.actions); // same key, e.g. the run resumed
    expect(s.count("VariantPrice")).toBe(2); // reconcile, then verify
    expect((await rows(s.brand.id))[0]).toMatchObject({ status: "succeeded", attempts: 2 });
  });

  it("a 5xx on a write is an unknown outcome (the client doesn't retry it), and nothing is resent while Shopify can't be read", async () => {
    const s = await setup();
    s.net.mode = "server_error";
    await expect(executeAction(spec(s.brand.id), s.actions)).rejects.toBeInstanceOf(ToolError);
    expect(s.count("UpdatePrice")).toBe(1);
    expect((await rows(s.brand.id))[0].status).toBe("unknown_outcome");

    s.net.mode = "readback_down";
    await expect(executeAction(spec(s.brand.id), s.actions)).rejects.toThrow(/couldn't be checked/);
    expect(s.count("UpdatePrice")).toBe(1);
    expect((await rows(s.brand.id))[0].status).toBe("unknown_outcome");
  });

  it("a paused brand makes no external write, even with an approved action", async () => {
    const s = await setup();
    await setWritesPaused(s.brand.id, true, "founder", T);
    await expect(executeAction(spec(s.brand.id), s.actions)).rejects.toBeInstanceOf(WritesPaused);
    expect(s.net.sent).toEqual([]);
    expect((await rows(s.brand.id))[0].status).toBe("blocked");

    // Through the agent loop: the founder approves a price change, but writes are paused.
    await db().agent.update({ where: { id: s.agents["ops-lead"].id }, data: { tools: ["shopify_update_price"] } });
    const task = await makeTask(s.brand.id, s.agents["ops-lead"].id, "Raise the chocolate whey price");
    const model = new ScriptedModel([call("shopify_update_price", PRICE), say("Could not change the price: writes are paused.")]);
    const { d } = deps(model, { tools: registry, connector: (brandId) => (key) => connectorFor(brandId, { fetch: s.f })(key) });
    expect((await runTask(task.id, d)).status).toBe("waiting_approval");
    const approval = await db().approval.findFirstOrThrow({ where: { taskId: task.id } });
    await decideApproval(approval.id, { decision: "approved", by: "founder" }, d);
    expect((await resumeRun(approval.runId, d)).status).toBe("done");
    expect(s.count("UpdatePrice")).toBe(0);
    const toolResult = JSON.stringify(model.requests.at(-1)?.messages.at(-1));
    expect(toolResult).toMatch(/External writes are paused/);

    // Unpaused: the same approved call can go through.
    await setWritesPaused(s.brand.id, false, "founder");
    await executeAction(spec(s.brand.id), s.actions);
    expect(s.count("UpdatePrice")).toBe(1);
  });
});
