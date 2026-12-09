import { describe, expect, it } from "vitest";
import { DEFAULT_QUIET_HOURS, type ChannelState, type FounderMessage } from "../src/founder-message";
import { sendFounderMessage, type FounderTransport, type Notice, type SendLedger } from "../src/notify";

const now = new Date("2026-12-28T10:00:00+05:30");
const url = "https://app.baseunicorn.com/b/1";
const alert: FounderMessage = { kind: "alert", brandId: "b1", brandName: "Cold Brew Co", alertKey: "k1", alert: "₹12,840 short in Razorpay settlement", url };
const opted: ChannelState = { phoneE164: "+919800000001", optedInAt: now, verifiedAt: now, mutedUntil: null, quietHours: DEFAULT_QUIET_HOURS, capDay: null, proactiveCount: 0, alertCount: 0 };

function memLedger() {
  const rows = new Map<string, { status: string; providerMessageId?: string; error?: string }>();
  const ledger: SendLedger = {
    async begin(i) {
      const r = rows.get(i.idempotencyKey);
      if (r?.status === "succeeded") return { status: "succeeded", providerMessageId: r.providerMessageId! };
      if (r?.status === "unknown_outcome" || r?.status === "started") return { status: "pending" };
      rows.set(i.idempotencyKey, { status: "started" });
      return { status: "new" };
    },
    async succeed(k, id) { rows.set(k, { status: "succeeded", providerMessageId: id }); },
    async fail(k, outcome, error) { rows.set(k, { status: outcome, error }); },
  };
  return { ledger, rows };
}

function setup(over: { channel?: ChannelState | null; transport?: FounderTransport | null } = {}) {
  const sent: { to: string; m: FounderMessage }[] = [];
  const emails: Notice[] = [];
  const counts: unknown[] = [];
  const { ledger, rows } = memLedger();
  const deps = {
    channel: over.channel === undefined ? opted : over.channel,
    whatsapp: over.transport === undefined ? (async (to: string, m: FounderMessage) => (sent.push({ to, m }), { providerMessageId: `wamid.${sent.length}` })) : over.transport,
    ledger,
    email: async (n: Notice) => void emails.push(n),
    emailTo: "founder@example.com",
    saveCounts: async (c: unknown) => void counts.push(c),
    now,
  };
  return { deps, sent, emails, counts, rows };
}

describe("sendFounderMessage", () => {
  it("sends to the channel's own number, records the provider id as receipt, counts it", async () => {
    const s = setup();
    await expect(sendFounderMessage(alert, { memberId: "u1", idempotencyKey: "alert:k1:u1" }, s.deps)).resolves.toEqual({ via: "whatsapp", providerMessageId: "wamid.1" });
    expect(s.sent[0]?.to).toBe("+919800000001");
    expect(s.rows.get("alert:k1:u1")).toEqual({ status: "succeeded", providerMessageId: "wamid.1" });
    expect(s.counts).toEqual([{ capDay: "2026-12-28", proactiveCount: 1, alertCount: 1 }]);
  });

  it("a non-opted-in founder can't be messaged on WhatsApp: email instead, nothing in the ledger", async () => {
    for (const channel of [null, { ...opted, verifiedAt: null }]) {
      const s = setup({ channel });
      await expect(sendFounderMessage(alert, { memberId: "u1", idempotencyKey: "x" }, s.deps)).resolves.toEqual({ via: "email", reason: "not_opted_in" });
      expect(s.sent).toEqual([]);
      expect(s.rows.size).toBe(0);
      expect(s.emails[0]).toMatchObject({ to: "founder@example.com", title: "Cold Brew Co: alert" });
    }
  });

  it("same idempotency key twice sends once", async () => {
    const s = setup();
    await sendFounderMessage(alert, { memberId: "u1", idempotencyKey: "k" }, s.deps);
    await expect(sendFounderMessage(alert, { memberId: "u1", idempotencyKey: "k" }, s.deps)).resolves.toEqual({ via: "whatsapp", providerMessageId: "wamid.1", duplicate: true });
    expect(s.sent).toHaveLength(1);
  });

  it("unknown outcome: no email, no retry until reconciled", async () => {
    const s = setup({ transport: async () => { throw Object.assign(new Error("timeout"), { kind: "unknown_outcome" }); } });
    await expect(sendFounderMessage(alert, { memberId: "u1", idempotencyKey: "k" }, s.deps)).resolves.toEqual({ via: "none", reason: "unknown_outcome" });
    await expect(sendFounderMessage(alert, { memberId: "u1", idempotencyKey: "k" }, s.deps)).resolves.toEqual({ via: "none", reason: "unknown_outcome_pending" });
    expect(s.emails).toEqual([]);
    expect(s.counts).toEqual([]);
  });

  it("a definite WhatsApp failure falls back to email", async () => {
    const s = setup({ transport: async () => { throw Object.assign(new Error("131026"), { kind: "terminal" }); } });
    await expect(sendFounderMessage(alert, { memberId: "u1", idempotencyKey: "k" }, s.deps)).resolves.toEqual({ via: "email", reason: "whatsapp_failed" });
    expect(s.rows.get("k")?.status).toBe("failed");
  });

  it("quiet hours roll the alert up without sending anything", async () => {
    const s = setup();
    const r = await sendFounderMessage(alert, { memberId: "u1", idempotencyKey: "k" }, { ...s.deps, now: new Date("2026-12-28T23:00:00+05:30") });
    expect(r).toMatchObject({ via: "none", reason: "quiet_hours" });
    expect(s.sent).toEqual([]);
    expect(s.emails).toEqual([]);
  });

  it("WhatsApp not configured: email", async () => {
    const s = setup({ transport: null });
    await expect(sendFounderMessage(alert, { memberId: "u1", idempotencyKey: "k" }, s.deps)).resolves.toEqual({ via: "email", reason: "whatsapp_not_configured" });
  });
});
