/** Webhook inbox: verify → persist + enqueue in one transaction → ack; duplicate and out-of-order deliveries are safe. */
import { beforeEach, describe, expect, it } from "vitest";
import { saveIntegration } from "@baseunicorn/connectors";
import { db } from "@baseunicorn/core/db";
import { hasTestDb, resetDb } from "./db";
import { makeBrand } from "./fixtures";
import { deliveries, SHOP } from "./fixtures/webhooks/shopify";
import { deliveryKey, processWebhook, receiveWebhook } from "../src/inbox";
import type { EnqueueInput } from "../src/queue";

process.env.ENGINE_SECRET_KEY ??= "test-engine-secret-key-0123456789";
const NOW = new Date("2026-12-09T05:30:00Z");
const shopify = (d: (typeof deliveries)[keyof typeof deliveries]) => receiveWebhook({ provider: "shopify", account: SHOP, ...d });

async function connectedStore() {
  const { brand } = await makeBrand({ timezone: "Asia/Kolkata" });
  const integration = await saveIntegration({ brandId: brand.id, key: "shopify", token: "shpat_test", scopes: ["read_orders"], meta: { shop: SHOP, currency: "INR" } });
  return { brand, integration };
}

/** Runs every queued process_webhook job, the way the worker would, collecting the jobs they queue. */
async function drainWebhooks() {
  const queued: EnqueueInput[] = [];
  const jobs = await db().job.findMany({ where: { kind: "process_webhook", status: "queued" }, orderBy: { createdAt: "asc" } });
  for (const j of jobs) {
    await processWebhook((j.payload as { receiptId: string }).receiptId, { enqueue: async (x) => void queued.push(x), now: NOW });
    await db().job.update({ where: { id: j.id }, data: { status: "done", dedupeKey: null } });
  }
  return queued;
}

describe.skipIf(!hasTestDb)("webhook inbox", () => {
  beforeEach(resetDb);

  it("stores the receipt and queues its job together; nothing runs inline", async () => {
    const { integration } = await connectedStore();
    const r = await shopify(deliveries.ordersCreate);
    expect(r.duplicate).toBe(false);
    const receipt = await db().webhookReceipt.findUniqueOrThrow({ where: { id: r.receiptId } });
    expect(receipt).toMatchObject({ provider: "shopify", topic: "orders/create", status: "received", account: SHOP });
    expect(await db().job.count({ where: { kind: "process_webhook", dedupeKey: `process_webhook:${r.receiptId}` } })).toBe(1);
    expect(await db().syncLog.count({ where: { integrationId: integration.id } })).toBe(0); // no work before processing
  });

  it("a duplicate delivery (same webhook id) stores nothing new and queues nothing", async () => {
    await connectedStore();
    const a = await shopify(deliveries.ordersCreate);
    const b = await shopify(deliveries.ordersCreate);
    expect(b).toEqual({ receiptId: a.receiptId, duplicate: true });
    expect(await db().webhookReceipt.count()).toBe(1);
    expect(await db().job.count({ where: { kind: "process_webhook" } })).toBe(1);
    // Processing twice is also a no-op.
    await drainWebhooks();
    expect(await processWebhook(a.receiptId)).toEqual({ status: "skipped" });
  });

  it("without a delivery id, the same topic + body is the same delivery", async () => {
    const d = { ...deliveries.ordersCreate, deliveryId: null };
    expect(deliveryKey(d)).toBe(deliveryKey({ ...d }));
    expect(deliveryKey(d)).not.toBe(deliveryKey({ ...d, topic: "orders/updated" }));
  });

  it("out of order (updated before create) ends in one coalesced sync of the store's current state", async () => {
    const { integration } = await connectedStore();
    await shopify(deliveries.ordersUpdated);
    await shopify(deliveries.ordersCreate);
    const queued = await drainWebhooks();
    expect(queued).toHaveLength(2);
    // Both ask for the same incremental sync, so the queue's dedupe key folds them into one run.
    expect(new Set(queued.map((j) => j.dedupeKey))).toEqual(new Set([`sync_connector:${integration.id}`]));
    expect(await db().webhookReceipt.count({ where: { status: "processed", brandId: integration.brandId } })).toBe(2);
  });

  it("a late order webhook after the app was uninstalled does nothing", async () => {
    await connectedStore();
    await shopify(deliveries.appUninstalled);
    await shopify(deliveries.ordersUpdated); // delivered late
    const queued = await drainWebhooks();
    expect(queued).toHaveLength(0);
    expect((await db().integration.findFirstOrThrow({ where: { key: "shopify" } })).status).toBe("revoked");
  });

  it("an unknown shop is acknowledged and ignored; privacy payloads are cleared once handled", async () => {
    const unknown = await receiveWebhook({ provider: "shopify", account: "someone-else.myshopify.com", ...deliveries.ordersCreate, deliveryId: "x-1" });
    await connectedStore();
    const redact = await shopify(deliveries.customersRedact);
    await drainWebhooks();
    expect((await db().webhookReceipt.findUniqueOrThrow({ where: { id: unknown.receiptId } })).status).toBe("ignored");
    const r = await db().webhookReceipt.findUniqueOrThrow({ where: { id: redact.receiptId } });
    expect(r.status).toBe("processed");
    expect(r.payload).toEqual({});
  });
});
