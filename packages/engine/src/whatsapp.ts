/**
 * WhatsApp founder channel, engine side.
 *  - Inbound: the route verifies the signature and stores the body in the webhook inbox (inbox.ts). process_webhook
 *    calls `processWhatsAppReceipt`: opt-in, STOP and mute (core), then approvals, links, PAUSE and Q&A
 *    (founder-inbound.ts); delivery statuses land on the send's ledger row.
 *  - Outbound: `sendToFounder` is the one production entry point. It loads the founder's channel and email and calls
 *    core's `sendFounderMessage` with `founderSendLedger`, which records every brand-scoped send as a
 *    ConnectorActionExecution row (provider "whatsapp") with Meta's message id as the receipt.
 *    Founder messages are not external writes to the brand's providers, so the brand's pause switch doesn't stop
 *    them (DECISIONS, Launch S2): a founder who paused writes still needs alerts and the PAUSE confirmation.
 */
import type { Prisma } from "@prisma/client";
import { approvalTokenSecret, signApprovalToken } from "@baseunicorn/core/approval-token";
import { parseWebhook, whatsappClientFromEnv, founderWhatsAppTransport, type InboundEvent } from "@baseunicorn/connectors/whatsapp";
import { db } from "@baseunicorn/core/db";
import { handleFounderInbound, loadFounderChannel, saveChannelCounts } from "@baseunicorn/core/founder-channel";
import type { FounderMessage } from "@baseunicorn/core/founder-message";
import { sendFounderMessage, type FounderSendResult, type Notifier, type SendLedger } from "@baseunicorn/core/notify";
import { payloadHash } from "./actions";
import { handleFounderMessage, type InboundDeps, type InboundResult, type Sender } from "./founder-inbound";

export const FOUNDER_SEND_ACTION = "send_founder_message";

/**
 * SendLedger on S1's ConnectorActionExecution. Rows need a brand, so a message with no brand (a reply such as the
 * opt-in confirmation) isn't recorded; those answer one inbound message, and the inbox processes each delivery once.
 */
export function founderSendLedger(): SendLedger {
  const brandOf = new Map<string, string>();
  const key = (brandId: string, idempotencyKey: string) => ({ brandId_idempotencyKey: { brandId, idempotencyKey } });
  return {
    async begin(i) {
      if (!i.brandId) return { status: "new" };
      brandOf.set(i.idempotencyKey, i.brandId);
      const input = { memberId: i.memberId, channel: i.channel, kind: i.kind };
      const row = await db().connectorActionExecution.findUnique({ where: key(i.brandId, i.idempotencyKey) });
      if (row?.status === "succeeded") return { status: "succeeded", providerMessageId: String((row.result as { providerMessageId?: string } | null)?.providerMessageId ?? "") };
      if (row?.status === "pending" || row?.status === "unknown_outcome") return { status: "pending" };
      await db().connectorActionExecution.upsert({
        where: key(i.brandId, i.idempotencyKey),
        create: { brandId: i.brandId, provider: "whatsapp", action: FOUNDER_SEND_ACTION, idempotencyKey: i.idempotencyKey, payloadHash: payloadHash("whatsapp", FOUNDER_SEND_ACTION, input), payload: input, status: "pending", attempts: 1 },
        update: { status: "pending", attempts: { increment: 1 }, error: null },
      });
      return { status: "new" };
    },
    async succeed(idempotencyKey, providerMessageId) {
      const brandId = brandOf.get(idempotencyKey);
      if (brandId) await db().connectorActionExecution.update({ where: key(brandId, idempotencyKey), data: { status: "succeeded", result: { providerMessageId } } });
    },
    async fail(idempotencyKey, outcome, error) {
      const brandId = brandOf.get(idempotencyKey);
      if (brandId) await db().connectorActionExecution.update({ where: key(brandId, idempotencyKey), data: { status: outcome, error } });
    },
  };
}

export type FounderSendOpts = { fetch?: typeof fetch; email?: Notifier; now?: Date };
export type FounderInboundOpts = FounderSendOpts & InboundDeps & { answer?: (s: Sender, text: string, at: Date) => Promise<InboundResult> };

/** Messages one workspace member. The phone always comes from their FounderChannel row, never from the caller. */
export async function sendToFounder(m: FounderMessage, to: { workspaceId: string; memberId: string; idempotencyKey: string }, opts: FounderSendOpts = {}): Promise<FounderSendResult> {
  const member = await db().membership.findUnique({ where: { workspaceId_userId: { workspaceId: to.workspaceId, userId: to.memberId } }, include: { user: { select: { email: true } } } });
  if (!member) throw new Error("Not a member of this workspace");
  if ("brandId" in m && m.brandId && !(await db().brand.findFirst({ where: { id: m.brandId, workspaceId: to.workspaceId }, select: { id: true } }))) throw new Error("Brand is not in this workspace");
  const channel = await loadFounderChannel(to.workspaceId, to.memberId);
  let client = whatsappClientFromEnv(process.env, opts.fetch);
  // Approve/Reject buttons are signed for this member's phone, here, so no caller can choose the number they bind to.
  // No signing secret → no buttons: the approval goes by email instead.
  if (m.kind === "approval") {
    const phone = channel?.state.phoneE164;
    if (phone && approvalTokenSecret()) {
      const approvalId = m.approvalId;
      const sign = (decision: "approved" | "rejected") => signApprovalToken({ approvalId, decision, phoneE164: phone, now: opts.now });
      m = { ...m, tokens: { approve: sign("approved"), reject: sign("rejected") } };
    } else client = null;
  }
  return sendFounderMessage(m, { memberId: to.memberId, idempotencyKey: to.idempotencyKey }, {
    channel: channel?.state ?? null,
    whatsapp: client ? founderWhatsAppTransport(client) : null,
    ledger: founderSendLedger(),
    email: opts.email,
    emailTo: member.user.email,
    saveCounts: channel ? saveChannelCounts(channel.id) : async () => {},
    now: opts.now,
  });
}

/** A delivery status from Meta, put on the send's ledger row: delivered/read verify it, failed fails it. */
async function recordStatus(e: Extract<InboundEvent, { kind: "status" }>) {
  const rows = await db().connectorActionExecution.findMany({ where: { provider: "whatsapp", action: FOUNDER_SEND_ACTION, result: { path: ["providerMessageId"], equals: e.messageId } }, select: { id: true, verifiedAt: true } });
  for (const r of rows) {
    const readBack = { status: e.status, at: e.at.toISOString(), errorCode: e.errorCode } as Prisma.InputJsonValue;
    if (e.status === "failed") await db().connectorActionExecution.update({ where: { id: r.id }, data: { status: "failed", readBack, error: `WhatsApp could not deliver it (code ${e.errorCode ?? "unknown"})` } });
    else if (e.status !== "sent") await db().connectorActionExecution.update({ where: { id: r.id }, data: { status: "succeeded", readBack, verifiedAt: r.verifiedAt ?? e.at } });
  }
  return rows.length;
}

/** process_webhook for provider "whatsapp". Returns a short outcome for the receipt. Safe to run twice. */
export async function processWhatsAppReceipt(payload: unknown, opts: FounderInboundOpts = {}): Promise<string> {
  const outcomes: string[] = [];
  for (const e of parseWebhook(payload)) {
    if (e.kind === "status") {
      outcomes.push(`status:${e.status}:${await recordStatus(e)}`);
      continue;
    }
    const out = await handleFounderInbound({ phoneE164: e.phoneE164, waUserId: e.waUserId, text: e.text, buttonId: e.buttonId, at: e.at });
    let reply: { text: string; brandId?: string } | null = null;
    if (out.kind === "message") {
      const r = await handleFounderMessage({ channelId: out.channelId, text: out.text, buttonId: out.buttonId, at: e.at }, opts);
      outcomes.push(r.outcome);
      if (r.reply) reply = { text: r.reply, brandId: r.brandId };
    } else {
      outcomes.push(out.kind);
      if (out.kind === "opted_in" || out.kind === "muted") reply = { text: out.reply }; // the others have no opted-in number to answer
    }
    if (!reply || !("channelId" in out)) continue;
    const ch = await db().founderChannel.findUniqueOrThrow({ where: { id: out.channelId }, select: { workspaceId: true, memberId: true } });
    try {
      const r = await sendToFounder({ kind: "reply", text: reply.text, ...(reply.brandId ? { brandId: reply.brandId } : {}) }, { ...ch, idempotencyKey: `wa-reply:${e.messageId}` }, opts);
      outcomes.push(`reply:${r.via}`);
    } catch (err) {
      outcomes.push(`reply_failed:${(err instanceof Error ? err.message : String(err)).slice(0, 80)}`);
    }
  }
  return outcomes.join(",") || "no_events";
}
