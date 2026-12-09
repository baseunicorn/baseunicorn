import { describe, expect, it } from "vitest";
import { DEFAULT_WA_APPROVE_LIMIT_MINOR, isApprovalToken, needsWebConfirm, signApprovalToken, verifyApprovalToken, waApproveLimitMinor } from "../src/approval-token";

const secret = "test-secret";
const now = new Date("2026-12-28T08:00:00Z");
const phone = "+919800000001";
const tok = (decision: "approved" | "rejected" = "approved", over: Partial<Parameters<typeof signApprovalToken>[0]> = {}) =>
  signApprovalToken({ approvalId: "cmapr123", decision, phoneE164: phone, now, secret, ...over });

describe("approval tokens", () => {
  it("round-trips for the phone it was signed for, and fits a button payload", () => {
    const t = tok();
    expect(isApprovalToken(t)).toBe(true);
    expect(t.length).toBeLessThan(80);
    expect(verifyApprovalToken(t, phone, now, secret)).toMatchObject({ ok: true, approvalId: "cmapr123", decision: "approved" });
    expect(verifyApprovalToken(tok("rejected"), phone, now, secret)).toMatchObject({ ok: true, decision: "rejected" });
  });

  it("fails on another phone, after expiry, when edited, or without a secret", () => {
    const t = tok();
    expect(verifyApprovalToken(t, "+919800000002", now, secret)).toEqual({ ok: false, reason: "bad_signature" });
    expect(verifyApprovalToken(t, phone, new Date(now.getTime() + 73 * 3600_000), secret)).toEqual({ ok: false, reason: "expired" });
    expect(verifyApprovalToken(t.replace(".a.", ".r."), phone, now, secret)).toEqual({ ok: false, reason: "bad_signature" });
    expect(verifyApprovalToken(t.replace("cmapr123", "cmapr999"), phone, now, secret)).toEqual({ ok: false, reason: "bad_signature" });
    expect(verifyApprovalToken(t, phone, now, "other-secret")).toEqual({ ok: false, reason: "bad_signature" });
    expect(verifyApprovalToken(t, phone, now, null)).toEqual({ ok: false, reason: "no_secret" });
    expect(verifyApprovalToken("approve:cmapr123", phone, now, secret)).toEqual({ ok: false, reason: "malformed" });
    expect(verifyApprovalToken("ap1.x.z.1.abc", phone, now, secret)).toEqual({ ok: false, reason: "malformed" });
  });

  it("web confirm above the brand's limit, for approving only", () => {
    expect(waApproveLimitMinor({})).toBe(DEFAULT_WA_APPROVE_LIMIT_MINOR);
    expect(waApproveLimitMinor({ whatsapp: { approveLimitMinor: 1_000_000 } })).toBe(1_000_000);
    expect(waApproveLimitMinor({ whatsapp: { approveLimitMinor: -1 } })).toBe(DEFAULT_WA_APPROVE_LIMIT_MINOR);
    expect(needsWebConfirm("approved", 2_500_001, 2_500_000)).toBe(true);
    expect(needsWebConfirm("approved", 2_500_000, 2_500_000)).toBe(false);
    expect(needsWebConfirm("rejected", 9_000_000, 2_500_000)).toBe(false);
    expect(needsWebConfirm("approved", null, 2_500_000)).toBe(false);
  });
});
