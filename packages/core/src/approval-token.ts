/**
 * Signed WhatsApp approval buttons (LAUNCH_SPRINT §4.3). Each Approve/Reject button carries a token that names one
 * Approval and one decision, expires, and is signed with HMAC-SHA256 over the approver's phone. The phone is not in
 * the token: we verify against the number the tap came from, so a forwarded or copied token fails on any other phone.
 * Single use: the decision moves the Approval from pending exactly once (engine `decideApproval`), so a replayed
 * token finds nothing pending and is refused. Above the brand's WhatsApp money limit the tap only returns a web link.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export const APPROVAL_TOKEN_TTL_MS = 72 * 3600_000;
/** ₹25,000 in paise: above this per action, WhatsApp alone isn't enough (§4.3). Per brand: profile.whatsapp.approveLimitMinor. */
export const DEFAULT_WA_APPROVE_LIMIT_MINOR = 2_500_000;

export const ApprovalTokenDecision = z.enum(["approved", "rejected"]);
export type ApprovalTokenDecision = z.infer<typeof ApprovalTokenDecision>;

const PREFIX = "ap1";
const CODE: Record<ApprovalTokenDecision, string> = { approved: "a", rejected: "r" };
const FROM_CODE: Record<string, ApprovalTokenDecision> = { a: "approved", r: "rejected" };

export type TokenCheck =
  | { ok: true; approvalId: string; decision: ApprovalTokenDecision; expiresAt: Date }
  | { ok: false; reason: "malformed" | "expired" | "bad_signature" | "no_secret" };

/** APPROVAL_TOKEN_SECRET, else AUTH_SECRET (both server-only). No secret → no tokens: sends and taps fail closed. */
export function approvalTokenSecret(env: Record<string, string | undefined> = process.env): string | null {
  return env.APPROVAL_TOKEN_SECRET || env.AUTH_SECRET || null;
}

const sign = (secret: string, approvalId: string, code: string, exp: string, phoneE164: string) =>
  createHmac("sha256", secret).update(`${PREFIX}|${approvalId}|${code}|${exp}|${phoneE164}`).digest("base64url").slice(0, 22);

export const isApprovalToken = (s: string | null | undefined): boolean => !!s && s.startsWith(`${PREFIX}.`);

/** A button payload, under 80 characters: ap1.<approvalId>.<a|r>.<expiry base36 seconds>.<signature>. */
export function signApprovalToken(i: { approvalId: string; decision: ApprovalTokenDecision; phoneE164: string; now?: Date; ttlMs?: number; secret?: string | null }): string {
  const secret = i.secret ?? approvalTokenSecret();
  if (!secret) throw new Error("APPROVAL_TOKEN_SECRET is not set");
  if (!/^[A-Za-z0-9_-]+$/.test(i.approvalId)) throw new Error("Bad approval id");
  const exp = Math.floor(((i.now ?? new Date()).getTime() + (i.ttlMs ?? APPROVAL_TOKEN_TTL_MS)) / 1000).toString(36);
  const code = CODE[i.decision];
  return [PREFIX, i.approvalId, code, exp, sign(secret, i.approvalId, code, exp, i.phoneE164)].join(".");
}

/** Checks a token against the phone the tap came from. Constant-time signature compare; expiry checked after it. */
export function verifyApprovalToken(token: string, phoneE164: string, now: Date = new Date(), secret: string | null = approvalTokenSecret()): TokenCheck {
  if (!secret) return { ok: false, reason: "no_secret" };
  const parts = token.split(".");
  if (parts.length !== 5 || parts[0] !== PREFIX) return { ok: false, reason: "malformed" };
  const [, approvalId, code, exp, sig] = parts as [string, string, string, string, string];
  const decision = FROM_CODE[code];
  const expSec = parseInt(exp, 36);
  if (!approvalId || !decision || !/^[0-9a-z]+$/.test(exp) || !Number.isFinite(expSec)) return { ok: false, reason: "malformed" };
  const want = Buffer.from(sign(secret, approvalId, code, exp, phoneE164));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return { ok: false, reason: "bad_signature" };
  const expiresAt = new Date(expSec * 1000);
  if (expiresAt <= now) return { ok: false, reason: "expired" };
  return { ok: true, approvalId, decision, expiresAt };
}

/** The brand's per-action limit for deciding on WhatsApp, in the brand's minor units. */
export function waApproveLimitMinor(profile: unknown): number {
  const v = (profile as { whatsapp?: { approveLimitMinor?: unknown } } | null)?.whatsapp?.approveLimitMinor;
  return typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : DEFAULT_WA_APPROVE_LIMIT_MINOR;
}

/** True when this approval must be confirmed in the web app (approving only; rejecting is always safe on WhatsApp). */
export const needsWebConfirm = (decision: ApprovalTokenDecision, amountMinor: number | null | undefined, limitMinor: number) =>
  decision === "approved" && amountMinor != null && amountMinor > limitMinor;
