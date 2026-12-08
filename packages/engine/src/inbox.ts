/**
 * Webhook inbox (CLAUDE.md rule 13): verify → persist receipt + enqueue in one transaction → ack. Nothing runs inline.
 * The route verifies the signature and calls receiveWebhook; the queue runs process_webhook later.
 *
 * Duplicates: the provider's delivery id is unique, so a re-delivery stores nothing and queues nothing.
 * Out of order: Shopify webhooks only ask for an incremental sync, which reads the store's current state, so a late
 * "orders/create" after "orders/updated" can't roll anything back; a webhook for a disconnected store does nothing.
 */
import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { handleShopifyWebhook } from "@baseunicorn/connectors";
import { db } from "@baseunicorn/core/db";
import { enqueue as queueEnqueue, type EnqueueInput } from "./queue";
import { requestSync } from "./sync";
import { processWhatsAppReceipt } from "./whatsapp";

export type IncomingWebhook = {
  provider: string;
  /** The provider's delivery id; when absent, a hash of topic + raw body is used. */
  deliveryId?: string | null;
  topic: string;
  account: string;
  rawBody: Buffer | string;
  triggeredAt?: Date | null;
};

/** Topics whose payload may name a person; cleared from the receipt once handled. */
const PRIVACY_TOPICS = new Set(["customers/redact", "customers/data_request", "shop/redact"]);

export const deliveryKey = (w: Pick<IncomingWebhook, "deliveryId" | "topic" | "rawBody">) =>
  w.deliveryId?.trim() || `sha256:${createHash("sha256").update(w.topic).update("\n").update(w.rawBody).digest("hex")}`;

/** Stores a verified webhook and queues its processing in one transaction. Returns duplicate=true for a re-delivery. */
export async function receiveWebhook(w: IncomingWebhook): Promise<{ receiptId: string; duplicate: boolean }> {
  const deliveryId = deliveryKey(w);
  let payload: Prisma.InputJsonValue = {};
  try {
    payload = JSON.parse(typeof w.rawBody === "string" ? w.rawBody : w.rawBody.toString("utf8")) ?? {};
  } catch {
    /* non-JSON bodies are kept as an empty object; the topic is enough to act on */
  }
  try {
    return await db().$transaction(async (tx) => {
      const r = await tx.webhookReceipt.create({ data: { provider: w.provider, deliveryId, topic: w.topic.toLowerCase(), account: w.account, payload, triggeredAt: w.triggeredAt ?? null } });
      await queueEnqueue({ kind: "process_webhook", payload: { receiptId: r.id }, dedupeKey: `process_webhook:${r.id}`, maxAttempts: 6 }, tx);
      return { receiptId: r.id, duplicate: false };
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      const r = await db().webhookReceipt.findUniqueOrThrow({ where: { provider_deliveryId: { provider: w.provider, deliveryId } }, select: { id: true } });
      return { receiptId: r.id, duplicate: true };
    }
    throw e;
  }
}

type Enqueue = (j: EnqueueInput) => Promise<unknown>;

/** process_webhook job. Safe to run twice: a processed receipt is skipped. Throws to let the queue retry. */
export async function processWebhook(receiptId: string, opts: { enqueue?: Enqueue; now?: Date } = {}) {
  const r = await db().webhookReceipt.findUnique({ where: { id: receiptId } });
  if (!r || r.status === "processed" || r.status === "ignored") return { status: "skipped" as const };
  const now = opts.now ?? new Date();
  try {
    if (r.provider === "whatsapp") {
      const outcome = await processWhatsAppReceipt(r.payload, { now });
      await db().webhookReceipt.update({ where: { id: r.id }, data: { status: "processed", outcome: outcome.slice(0, 500), processedAt: now, error: null } });
      return { status: "processed" as const };
    }
    if (r.provider !== "shopify") {
      await db().webhookReceipt.update({ where: { id: r.id }, data: { status: "ignored", outcome: "no handler for this provider", processedAt: now } });
      return { status: "ignored" as const };
    }
    const out = await handleShopifyWebhook({ topic: r.topic, shop: r.account, payload: r.payload }, { requestSync: (id) => requestSync(id, opts.enqueue, now) });
    const brandId = out.integrationId ? (await db().integration.findUnique({ where: { id: out.integrationId }, select: { brandId: true } }))?.brandId ?? null : null;
    await db().webhookReceipt.update({
      where: { id: r.id },
      data: {
        status: out.status === "unknown_shop" ? "ignored" : "processed",
        outcome: out.status,
        brandId,
        processedAt: now,
        error: null,
        ...(PRIVACY_TOPICS.has(r.topic) ? { payload: {} } : {}),
      },
    });
    return { status: out.status };
  } catch (e) {
    await db().webhookReceipt.update({ where: { id: r.id }, data: { status: "failed", error: (e instanceof Error ? e.message : String(e)).slice(0, 2000) } });
    throw e;
  }
}
