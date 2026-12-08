/**
 * Shopify → operating data → metrics → events, against the test database and a fake Shopify endpoint.
 * Expected numbers are worked out by hand in the comments (brand: INR, Asia/Kolkata).
 */
import { beforeEach, describe, expect, it } from "vitest";
import { handleShopifyWebhook, saveIntegration } from "@baseunicorn/connectors";
import { db } from "@baseunicorn/core/db";
import { dayRange, inventory, pnl } from "@baseunicorn/core/ops";
import { registry } from "@baseunicorn/core/tools";
import { hasTestDb, resetDb } from "./db";
import { deps, makeBrand, makeTask } from "./fixtures";
import { applyUpdate, fakeShopify, storeState, type FakeState } from "./shopify-fake";
import { call, ScriptedModel, say } from "../src/model";
import { decideApproval, runTask } from "../src/loop";
import type { EnqueueInput } from "../src/queue";
import { requestSync, scheduleSyncs, syncConnector } from "../src/sync";

process.env.ENGINE_SECRET_KEY ??= "test-engine-secret-key-0123456789";
const T1 = new Date("2026-12-04T04:30:00Z"); // 10:00 IST
const T2 = new Date("2026-12-05T04:00:00Z"); // next day, 09:30 IST
const OPS = { shippingPerOrderMinor: 6000, rtoReturnShippingMinor: 5000, packagingPerOrderMinor: 1500, paymentFeeBps: 200, codFeeMinor: 3000 };

async function connected(shop: string, state: { current: FakeState }) {
  const { brand, agents } = await makeBrand({ timezone: "Asia/Kolkata", profile: { ops: OPS } });
  const integration = await saveIntegration({ brandId: brand.id, key: "shopify", token: "shpat_test", scopes: ["read_orders"], meta: { shop, currency: "INR" } });
  const fake = fakeShopify(() => state.current);
  return { brand, agents, integration, fake };
}

const OP_TABLES = ["product", "variant", "inventoryLevel", "customer", "order", "orderLine", "shipment", "return"] as const;
async function snapshot(brandId: string) {
  const out: Record<string, unknown[]> = {};
  for (const t of OP_TABLES) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rows = (await (db() as any)[t].findMany({ where: { brandId }, orderBy: { externalId: "asc" } })) as Record<string, unknown>[];
    out[t] = rows.map(({ updatedAt: _u, createdAt: _c, ...r }) => (void _u, void _c, r));
  }
  return out;
}
const eventSummary = async (brandId: string) =>
  (await db().event.findMany({ where: { brandId }, orderBy: [{ type: "asc" }, { dedupeKey: "asc" }] })).map((e) => {
    const { variant_id: _v, ...payload } = e.payload as Record<string, unknown>;
    void _v;
    return { type: e.type, payload };
  });

describe.skipIf(!hasTestDb)("Shopify sync, ops metrics and derived events", () => {
  beforeEach(resetDb);

  it("a full sync writes normalised rows, raises events once, and a second run changes nothing", async () => {
    const state = { current: storeState() };
    const { brand, integration, fake } = await connected("acme-nutrition.myshopify.com", state);
    const jobs: EnqueueInput[] = [];
    const enqueue = async (j: EnqueueInput) => void jobs.push(j);

    const first = await syncConnector(integration.id, "incremental", { fetch: fake.fetch, now: T1, enqueue }); // never synced → full
    expect(first.kind).toBe("full");
    expect(first.counts).toMatchObject({ variants: 3, inventoryLevels: 3, customers: 2, orders: 5 });
    expect(first.events.sort()).toEqual(["inventory.low_cover", "order.ndr_raised"]);
    const before = await snapshot(brand.id);
    expect(Object.fromEntries(Object.entries(before).map(([k, v]) => [k, v.length]))).toEqual({ product: 2, variant: 3, inventoryLevel: 3, customer: 2, order: 5, orderLine: 6, shipment: 4, return: 1 });
    expect(JSON.stringify(before)).not.toMatch(/shpat_test/);

    const second = await syncConnector(integration.id, "full", { fetch: fake.fetch, now: T1, enqueue });
    expect(second.events).toEqual([]);
    expect(await snapshot(brand.id)).toEqual(before);
    expect(await db().event.count({ where: { brandId: brand.id } })).toBe(2);
    expect(jobs.filter((j) => j.kind === "process_event")).toHaveLength(2);
    expect(await db().syncLog.count({ where: { integrationId: integration.id, status: "ok" } })).toBe(2);
    const stored = await db().integration.findUniqueOrThrow({ where: { id: integration.id } });
    expect(stored.ciphertext).not.toContain("shpat_test");
    expect(stored.lastSyncAt).toEqual(T1);

    const events = await eventSummary(brand.id);
    // Chocolate: 2 in stock, 5 sold in 28 days (#1001 ×2, #1002 ×1, #1004 ×2) → 0.18/day → 11.2 days < 14
    expect(events[0]).toMatchObject({ type: "inventory.low_cover", payload: { variant: "WPI-1KG-CHOC", available: 2, days_cover: 11.2, velocity_per_day: 0.18 } });
    expect(events[1]).toMatchObject({ type: "order.ndr_raised", payload: { order: "#1003", courier: "Xpressbees", ndr_reason: "attempted_delivery", payment_method: "cod", pincode: "411001" } });
  });

  it("metrics match the hand-calculated fixture", async () => {
    const state = { current: storeState() };
    const { brand, integration, fake } = await connected("acme-nutrition.myshopify.com", state);
    await syncConnector(integration.id, "full", { fetch: fake.fetch, now: T1, enqueue: async () => {} });

    // 7 days to 3 Dec IST: #1001 prepaid, #1002 COD RTO, #1003 COD (NDR, not closed), #1005 cancelled
    //   #1001 net 5397 − 823.27 = 4573.73; COGS 2 × 1100 (shaker has no cost) → CM1 2373.73; CM2 − 60 − 15 − 107.94 = 2190.79
    //   #1002 RTO: CM2 = −(60 + 50) − 15 = −125
    //   #1003 net 2549 − 388.83 = 2160.17; COGS 1100 → 1060.17; CM2 − 60 − 15 − 30 = 955.17
    const { from, to } = dayRange("2026-12-03", 7, "Asia/Kolkata");
    expect(await pnl(brand.id, from, to)).toMatchObject({
      orders: 3, cancelled: 1, units: 5, grossSalesMinor: 1044500, aovMinor: 348167, codSharePct: 66.7,
      netRevenueMinor: 673390, cogsMinor: 330000, cm1Minor: 343390, shippingMinor: 23000, packagingMinor: 4500, paymentFeesMinor: 13794,
      cm2Minor: 302096, adSpendMinor: 0, cm3Minor: 302096, rtoPct: 50, rtoOrders: 1, missingCostLines: 1,
    });

    const inv = await inventory(brand.id, T1);
    expect(inv.rows.map((r) => [r.sku, r.available, r.unitsSold, r.daysOfCover, r.low])).toEqual([
      ["WPI-1KG-CHOC", 2, 5, 11.2, true],
      ["SHK-700", 50, 1, 1400, false], // #1005 was cancelled
      ["WPI-1KG-VAN", 300, 1, 8400, false],
    ]);

    // KPI snapshot for 3 Dec IST: only #1003 (net 2160.17, CM2 955.17); #1005 was cancelled
    const kpi = await db().kpiSnapshot.findUniqueOrThrow({ where: { brandId_period: { brandId: brand.id, period: "2026-12-03" } } });
    expect(kpi.data).toMatchObject({ orders: 1, revenue: 216017, cm2: 95517, rto_pct: null, currency: "INR" });

    // Through the tool, as an agent sees it (yesterday = 3 Dec at T1)
    const ctx = { brandId: brand.id, brand: { id: brand.id, name: brand.name, currency: "INR", country: "IN", category: "supplements" }, content: {} as never, now: T1 };
    expect(await registry.get("query_pnl")!.run({ days: 7 }, ctx)).toMatchObject({ period: "7 day(s) to 2026-12-03", cm2Minor: 302096 });
    const one = (await registry.get("query_orders")!.run({ number: "#1002" }, ctx)) as { orders: Record<string, unknown>[] };
    expect(one.orders).toEqual([expect.objectContaining({ number: "#1002", paymentMethod: "cod", rto: true, cm2Minor: -12500 })]);
    expect(JSON.stringify(one)).not.toMatch(/Customer\//);
  });

  it("webhooks and polling produce the same events from the same store change", async () => {
    const stateA = { current: storeState() };
    const stateB = { current: storeState() };
    const a = await connected("brand-a.myshopify.com", stateA);
    const b = await connected("brand-b.myshopify.com", stateB);
    const noop = async () => {};
    await syncConnector(a.integration.id, "full", { fetch: a.fake.fetch, now: T1, enqueue: noop });
    await syncConnector(b.integration.id, "full", { fetch: b.fake.fetch, now: T1, enqueue: noop });

    // The store changes (#1003 delivered, new order #1006, chocolate down to 1)
    stateA.current = applyUpdate(stateA.current);
    stateB.current = applyUpdate(stateB.current);

    // A: cloud — an orders/create webhook arrives and asks for a sync
    const jobsA: EnqueueInput[] = [];
    const outcome = await handleShopifyWebhook({ topic: "orders/create", shop: "brand-a.myshopify.com", payload: {} }, { requestSync: (id) => requestSync(id, async (j) => void jobsA.push(j), T2) });
    expect(outcome.status).toBe("synced");
    expect(jobsA).toEqual([expect.objectContaining({ kind: "sync_connector", dedupeKey: `sync_connector:${a.integration.id}`, payload: { integrationId: a.integration.id, kind: "incremental" } })]);

    // B: desktop — no webhooks; the scheduler polls every 10 minutes
    const jobsB: EnqueueInput[] = [];
    expect(await scheduleSyncs(T2, { webhooks: false, pollEvery: 10 * 60_000 }, async (j) => (jobsB.push(j), true))).toBe(2); // both brands are due
    const jobB = jobsB.find((j) => j.payload?.integrationId === b.integration.id)!;

    const ra = await syncConnector(String(jobsA[0].payload!.integrationId), "incremental", { fetch: a.fake.fetch, now: T2, enqueue: noop });
    const rb = await syncConnector(String(jobB.payload!.integrationId), "incremental", { fetch: b.fake.fetch, now: T2, enqueue: noop });
    expect(ra.kind).toBe("incremental");
    expect(ra.counts.orders).toBe(2); // only #1003 and #1006 changed since the last sync
    expect(ra.events).toEqual(["inventory.low_cover"]); // a new day; the NDR was already raised
    expect(rb.events).toEqual(ra.events);
    expect(await eventSummary(b.brand.id)).toEqual(await eventSummary(a.brand.id));
    // Chocolate now: 1 in stock, 6 sold in 28 days → 4.7 days
    expect((await eventSummary(a.brand.id)).filter((e) => e.type === "inventory.low_cover").map((e) => e.payload.days_cover)).toEqual([11.2, 4.7]);
    expect((await db().order.findFirstOrThrow({ where: { brandId: a.brand.id, number: "#1003" }, include: { shipments: true } })).shipments[0].status).toBe("delivered");
  });

  it("polling waits for its interval; webhook mode reconciles every 6 hours", async () => {
    const state = { current: storeState() };
    const { integration, fake } = await connected("acme-nutrition.myshopify.com", state);
    await syncConnector(integration.id, "full", { fetch: fake.fetch, now: T1, enqueue: async () => {} });
    const q = async () => true;
    expect(await scheduleSyncs(new Date(T1.getTime() + 5 * 60_000), { webhooks: false, pollEvery: 10 * 60_000 }, q)).toBe(0);
    expect(await scheduleSyncs(new Date(T1.getTime() + 10 * 60_000), { webhooks: false, pollEvery: 10 * 60_000 }, q)).toBe(1);
    expect(await scheduleSyncs(new Date(T1.getTime() + 60 * 60_000), { webhooks: true, pollEvery: null }, q)).toBe(0);
    expect(await scheduleSyncs(new Date(T1.getTime() + 6 * 60 * 60_000), { webhooks: true, pollEvery: null }, q)).toBe(1);
  });

  it("privacy and uninstall webhooks", async () => {
    const state = { current: storeState() };
    const { brand, integration, fake } = await connected("acme-nutrition.myshopify.com", state);
    await syncConnector(integration.id, "full", { fetch: fake.fetch, now: T1, enqueue: async () => {} });
    const requestSyncNever = async () => {
      throw new Error("should not sync");
    };
    expect((await handleShopifyWebhook({ topic: "orders/create", shop: "unknown.myshopify.com", payload: {} }, { requestSync: requestSyncNever })).status).toBe("unknown_shop");
    await handleShopifyWebhook({ topic: "customers/redact", shop: "acme-nutrition.myshopify.com", payload: { customer: { id: 22 } } }, { requestSync: requestSyncNever });
    expect(await db().customer.count({ where: { brandId: brand.id } })).toBe(1);
    expect((await db().order.findFirstOrThrow({ where: { brandId: brand.id, number: "#1002" } })).customerId).toBeNull();
    await handleShopifyWebhook({ topic: "app/uninstalled", shop: "acme-nutrition.myshopify.com", payload: {} }, { requestSync: requestSyncNever });
    expect(await db().integration.findUniqueOrThrow({ where: { id: integration.id } })).toMatchObject({ status: "revoked", ciphertext: "" });
    await expect(syncConnector(integration.id, "incremental", { fetch: fake.fetch, now: T2 })).rejects.toThrow(/disconnected/);
    await handleShopifyWebhook({ topic: "shop/redact", shop: "acme-nutrition.myshopify.com", payload: {} }, { requestSync: requestSyncNever });
    expect(await db().order.count({ where: { brandId: brand.id } })).toBe(0);
    expect(await db().integration.count({ where: { brandId: brand.id } })).toBe(0);
  });

  it("an agent's price change waits for the founder, then changes Shopify; draft_po asks above the threshold", async () => {
    const state = { current: storeState() };
    const { brand, agents, integration, fake } = await connected("acme-nutrition.myshopify.com", state);
    await syncConnector(integration.id, "full", { fetch: fake.fetch, now: T1, enqueue: async () => {} });
    await db().agent.update({ where: { id: agents["ops-lead"].id }, data: { tools: ["shopify_update_price", "draft_po", "query_inventory"] } });
    await db().brand.update({ where: { id: brand.id }, data: { approvalThresholdMinor: 1_000_000 } });

    const task = await makeTask(brand.id, agents["ops-lead"].id, "Raise the chocolate whey price");
    const model = new ScriptedModel([call("shopify_update_price", { variant: "WPI-1KG-CHOC", price: 2599 }), say("Price raised to ₹2,599.")]);
    const { d } = deps(model, { tools: registry, connector: (brandId) => async (key) => (await import("@baseunicorn/connectors")).connectorFor(brandId, { fetch: fake.fetch })(key) });
    const out = await runTask(task.id, d);
    expect(out.status).toBe("waiting_approval");
    expect(fake.calls.some((c) => c.op === "UpdatePrice")).toBe(false);
    const approval = await db().approval.findFirstOrThrow({ where: { taskId: task.id } });
    expect(approval.summary).toBe("Change the Shopify price of WPI-1KG-CHOC to 2599");

    await decideApproval(approval.id, { decision: "approved", by: "founder" }, d);
    const { resumeRun } = await import("../src/loop");
    expect((await resumeRun(approval.runId, d)).status).toBe("done");
    expect(fake.calls.find((c) => c.op === "UpdatePrice")?.variables).toEqual({ productId: "gid://shopify/Product/1", variants: [{ id: "gid://shopify/ProductVariant/11", price: "2599.00" }] });
    expect((await db().variant.findFirstOrThrow({ where: { brandId: brand.id, sku: "WPI-1KG-CHOC" } })).priceMinor).toBe(259900);
    expect(fake.calls.find((c) => c.op === "VariantPrice")?.variables).toEqual({ id: "gid://shopify/ProductVariant/11" }); // read back
    expect(await db().actionLog.findFirstOrThrow({ where: { runId: approval.runId } })).toMatchObject({ tool: "shopify_update_price", status: "ok" });
    expect((await db().actionLog.findFirstOrThrow({ where: { runId: approval.runId } })).verifiedAt).not.toBeNull();

    // 100 × ₹1,100 = ₹1,10,000 > ₹10,000 threshold → parks; 5 × ₹1,100 = ₹5,500 → drafted (notify)
    const po = await makeTask(brand.id, agents["ops-lead"].id, "Reorder chocolate");
    const m2 = new ScriptedModel([call("draft_po", { supplier: "Acme CM", lines: [{ sku: "WPI-1KG-CHOC", quantity: 100, unit_cost_minor: 110000 }] }), say("Drafted.")]);
    expect((await runTask(po.id, deps(m2, { tools: registry }).d)).status).toBe("waiting_approval");
    const small = await makeTask(brand.id, agents["ops-lead"].id, "Small reorder");
    const m3 = new ScriptedModel([call("draft_po", { supplier: "Acme CM", lines: [{ sku: "WPI-1KG-CHOC", quantity: 5, unit_cost_minor: 110000 }] }), say("Drafted.")]);
    expect((await runTask(small.id, deps(m3, { tools: registry }).d)).status).toBe("done");
    expect(await db().purchaseOrder.findFirstOrThrow({ where: { brandId: brand.id } })).toMatchObject({ status: "draft", totalMinor: 550000, supplierName: "Acme CM" });
  });

  it("a price change Shopify accepts but doesn't read back is unknown_outcome: local price kept, never retried", async () => {
    const state = { current: storeState() };
    const { brand, agents, integration } = await connected("acme-nutrition.myshopify.com", state);
    const lossy = fakeShopify(() => state.current, 2, { ignoreWrites: true });
    await syncConnector(integration.id, "full", { fetch: lossy.fetch, now: T1, enqueue: async () => {} });
    await db().agent.update({ where: { id: agents["ops-lead"].id }, data: { tools: ["shopify_update_price"] } });
    const before = (await db().variant.findFirstOrThrow({ where: { brandId: brand.id, sku: "WPI-1KG-CHOC" } })).priceMinor;

    const task = await makeTask(brand.id, agents["ops-lead"].id, "Raise the price");
    const model = new ScriptedModel([call("shopify_update_price", { variant: "WPI-1KG-CHOC", price: 2599 }), say("Couldn't confirm.")]);
    const { d } = deps(model, { tools: registry, connector: (brandId) => async (key) => (await import("@baseunicorn/connectors")).connectorFor(brandId, { fetch: lossy.fetch })(key) });
    await runTask(task.id, d);
    const approval = await db().approval.findFirstOrThrow({ where: { taskId: task.id } });
    await decideApproval(approval.id, { decision: "approved", by: "founder" }, d);
    const { resumeRun } = await import("../src/loop");
    await resumeRun(approval.runId, d);

    expect(await db().actionLog.findFirstOrThrow({ where: { runId: approval.runId } })).toMatchObject({ status: "unknown_outcome", verifiedAt: null });
    expect((await db().variant.findFirstOrThrow({ where: { brandId: brand.id, sku: "WPI-1KG-CHOC" } })).priceMinor).toBe(before);
    expect(lossy.calls.filter((c) => c.op === "UpdatePrice")).toHaveLength(1);
    const comments = await db().taskComment.findMany({ where: { taskId: task.id } });
    expect(comments.some((c) => /Outcome unknown.*reads back 0.00/.test(c.body))).toBe(true);
  });
});
