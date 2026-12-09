/**
 * Founder channel rows (FounderChannel): the wa.me START-code opt-in, STOP, "Mute 24h", and the state the
 * delivery rules read. A phone is bound only by a message *from* that phone carrying a live code, so ownership
 * is proven without an OTP template, and consent is recorded at the same moment (LAUNCH_SPRINT §4.1).
 */
import { randomInt } from "node:crypto";
import type { FounderChannel, Prisma } from "@prisma/client";
import { db } from "./db";
import { DEFAULT_QUIET_HOURS, MUTE_MS, QuietHours, type ChannelState } from "./founder-message";

export const OPT_IN_TTL_MS = 24 * 3600_000;
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I/L
const CODE_LEN = 6;

export const newOptInCode = () => Array.from({ length: CODE_LEN }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");

/** The text the founder sends. `number` is our WhatsApp number, digits only (WHATSAPP_NUMBER). */
export const optInLink = (number: string, code: string) => `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(`START-${code}`)}`;

export type FounderCommand = { kind: "start"; code: string } | { kind: "stop" } | { kind: "mute" } | { kind: "text" };

/** START-ABC123 (any case, optional dash/space), STOP / UNSUBSCRIBE, or the "Mute 24h" button. */
export function parseCommand(text: string | null, buttonId: string | null): FounderCommand {
  if (buttonId === "mute24h") return { kind: "mute" };
  const t = (text ?? "").trim();
  const start = /^start[-\s]?([a-z0-9]{6})$/i.exec(t);
  if (start) return { kind: "start", code: start[1]!.toUpperCase() };
  if (/^(stop|unsubscribe)$/i.test(t)) return { kind: "stop" };
  return { kind: "text" };
}

/** Creates (or refreshes) the member's opt-in code. Rebinding a new phone goes through the same flow. */
export async function startOptIn(i: { workspaceId: string; memberId: string; number: string; now?: Date }) {
  const now = i.now ?? new Date();
  const code = newOptInCode();
  const data = { optInCode: code, optInCodeExpiresAt: new Date(now.getTime() + OPT_IN_TTL_MS) };
  await db().founderChannel.upsert({ where: { workspaceId_memberId: { workspaceId: i.workspaceId, memberId: i.memberId } }, create: { workspaceId: i.workspaceId, memberId: i.memberId, ...data }, update: data });
  return { code, link: optInLink(i.number, code) };
}

export type InboundFromFounder = { phoneE164: string | null; waUserId: string | null; text: string | null; buttonId: string | null; at: Date };

export type InboundOutcome =
  | { kind: "opted_in"; channelId: string; reply: string }
  | { kind: "opt_in_failed"; reason: "unknown_or_expired_code" | "no_phone" | "phone_taken"; reply: string }
  | { kind: "opted_out"; channelId: string; reply: string }
  | { kind: "muted"; channelId: string; until: Date; reply: string }
  /** An ordinary message from an opted-in founder: S4 answers it (Q&A, approvals). */
  | { kind: "message"; channelId: string; text: string | null; buttonId: string | null }
  /** Not one of our founders: ignored, never answered (allowlist). */
  | { kind: "unknown_sender" };

const REPLY = {
  optedIn: "You're connected. BaseUnicorn will send your morning brief, alerts and approvals here. Reply STOP any time to turn this off.",
  badCode: "That code didn't work or has expired. Open BaseUnicorn and tap \"Connect WhatsApp\" again for a new one.",
  noPhone: "We couldn't read your phone number from this chat, so we can't connect it. Please contact support.",
  taken: "This number is already connected to another BaseUnicorn login. Disconnect it there first.",
  optedOut: "Done. BaseUnicorn won't message you on WhatsApp any more. You'll get email instead. Send START from BaseUnicorn to turn it back on.",
  muted: "Alerts muted for 24 hours. They'll be summed up in your next brief.",
};

/** Handles one inbound WhatsApp message (after the signature was verified and the webhook queued). Idempotent. */
export async function handleFounderInbound(m: InboundFromFounder): Promise<InboundOutcome> {
  const cmd = parseCommand(m.text, m.buttonId);

  if (cmd.kind === "start") {
    const ch = await db().founderChannel.findUnique({ where: { optInCode: cmd.code } });
    if (!ch || !ch.optInCodeExpiresAt || ch.optInCodeExpiresAt <= m.at) {
      // Meta redelivering the same START message (same sender, same timestamp) after it bound: success, no change.
      const done = m.phoneE164 ? await db().founderChannel.findUnique({ where: { phoneE164: m.phoneE164 } }) : null;
      if (done?.optedInAt && !done.optedOutAt && done.verifiedAt?.getTime() === m.at.getTime()) return { kind: "opted_in", channelId: done.id, reply: REPLY.optedIn };
      return { kind: "opt_in_failed", reason: "unknown_or_expired_code", reply: REPLY.badCode };
    }
    if (!m.phoneE164) return { kind: "opt_in_failed", reason: "no_phone", reply: REPLY.noPhone };
    const holder = await db().founderChannel.findUnique({ where: { phoneE164: m.phoneE164 } });
    if (holder && holder.id !== ch.id) return { kind: "opt_in_failed", reason: "phone_taken", reply: REPLY.taken };
    await db().founderChannel.update({
      where: { id: ch.id },
      data: { phoneE164: m.phoneE164, waUserId: m.waUserId, optedInAt: m.at, verifiedAt: m.at, optedOutAt: null, optInCode: null, optInCodeExpiresAt: null, lastInboundAt: m.at },
    });
    return { kind: "opted_in", channelId: ch.id, reply: REPLY.optedIn };
  }

  const ch = m.phoneE164 ? await db().founderChannel.findUnique({ where: { phoneE164: m.phoneE164 } }) : null;
  if (!ch || !ch.optedInAt || ch.optedOutAt) return { kind: "unknown_sender" };
  const seen: Prisma.FounderChannelUpdateInput = { lastInboundAt: m.at };
  if (cmd.kind === "stop") {
    await db().founderChannel.update({ where: { id: ch.id }, data: { ...seen, optedInAt: null, optedOutAt: m.at } });
    return { kind: "opted_out", channelId: ch.id, reply: REPLY.optedOut };
  }
  if (cmd.kind === "mute") {
    const until = new Date(m.at.getTime() + MUTE_MS);
    await db().founderChannel.update({ where: { id: ch.id }, data: { ...seen, mutedUntil: until } });
    return { kind: "muted", channelId: ch.id, until, reply: REPLY.muted };
  }
  await db().founderChannel.update({ where: { id: ch.id }, data: seen });
  return { kind: "message", channelId: ch.id, text: m.text, buttonId: m.buttonId };
}

/** The row as the delivery rules see it. A bad quietHours value falls back to the default, never to "no quiet hours". */
export function channelState(row: FounderChannel): ChannelState {
  const q = QuietHours.safeParse(row.quietHours);
  return {
    phoneE164: row.phoneE164,
    optedInAt: row.optedOutAt ? null : row.optedInAt,
    verifiedAt: row.verifiedAt,
    mutedUntil: row.mutedUntil,
    quietHours: q.success ? q.data : DEFAULT_QUIET_HOURS,
    capDay: row.capDay,
    proactiveCount: row.proactiveCount,
    alertCount: row.alertCount,
  };
}

export async function loadFounderChannel(workspaceId: string, memberId: string) {
  const row = await db().founderChannel.findUnique({ where: { workspaceId_memberId: { workspaceId, memberId } } });
  return row ? { id: row.id, state: channelState(row) } : null;
}

export const saveChannelCounts = (channelId: string) => (c: { capDay: string; proactiveCount: number; alertCount: number }) =>
  db().founderChannel.update({ where: { id: channelId }, data: c }).then(() => undefined);
