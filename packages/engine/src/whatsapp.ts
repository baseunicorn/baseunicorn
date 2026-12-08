/**
 * WhatsApp webhook → queue → handler (CLAUDE.md rule 13). The route verifies the signature, then `queueWhatsAppWebhook`
 * persists the parsed events as one `whatsapp_inbound` job (the job row is the receipt) and the route acks.
 * The worker runs `handleWhatsAppInbound`: opt-in, STOP and mute here; Q&A and approvals arrive in S4.
 * Delivery statuses are kept on the job for now and land on the send ledger's receipt once S1 merges.
 */
import { createHash } from "node:crypto";
import { handleFounderInbound, type InboundOutcome } from "@baseunicorn/core/founder-channel";
import { parseWebhook, type InboundEvent } from "@baseunicorn/connectors/whatsapp";
import { enqueue as defaultEnqueue, type EnqueueInput } from "./queue";

/** An event as stored in the job payload (dates as ISO strings). Distributes over the union. */
type Stored = InboundEvent extends infer E ? (E extends InboundEvent ? Omit<E, "at"> & { at: string } : never) : never;

/** Returns how many events were queued. Re-deliveries of the same body while queued are coalesced. */
export async function queueWhatsAppWebhook(rawBody: Buffer | string, enqueue: (j: EnqueueInput) => Promise<boolean> = defaultEnqueue) {
  let body: unknown;
  try {
    body = JSON.parse(rawBody.toString());
  } catch {
    return 0;
  }
  const events = parseWebhook(body);
  if (!events.length) return 0;
  const stored: Stored[] = events.map((e) => ({ ...e, at: e.at.toISOString() }));
  await enqueue({ kind: "whatsapp_inbound", payload: { events: stored }, dedupeKey: `wa:${createHash("sha256").update(rawBody).digest("hex")}`, priority: 5 });
  return events.length;
}

export async function handleWhatsAppInbound(payload: Record<string, unknown>): Promise<InboundOutcome[]> {
  const out: InboundOutcome[] = [];
  for (const e of (payload.events ?? []) as Stored[]) {
    if (e.kind !== "message") continue;
    out.push(await handleFounderInbound({ phoneE164: e.phoneE164, waUserId: e.waUserId, text: e.text, buttonId: e.buttonId, at: new Date(e.at) }));
  }
  return out;
}
