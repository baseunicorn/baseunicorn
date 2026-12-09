/**
 * WhatsApp founder channel against the database: the START-code fixture binds the phone through the webhook inbox,
 * sends are recorded on the action ledger with Meta's id as receipt, and the pause switch doesn't silence founders.
 */
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@baseunicorn/core/db";
import { channelState, loadFounderChannel, parseCommand, startOptIn } from "@baseunicorn/core/founder-channel";
import { decideDelivery, type FounderMessage } from "@baseunicorn/core/founder-message";
import type { Notice } from "@baseunicorn/core/notify";
import { hasTestDb, resetDb } from "./db";
import { setWritesPaused } from "../src/actions";
import { processWebhook, receiveWebhook } from "../src/inbox";
import { sendToFounder } from "../src/whatsapp";

const fx = (name: string) => readFileSync(new URL(`../../connectors/test/fixtures/whatsapp/${name}.json`, import.meta.url), "utf8");
const AT = new Date(1765180800_000); // the START fixture's timestamp: 2025-12-08 08:00 UTC = 13:30 IST
const withText = (text: string, from = "919800000001", id = "wamid.START001") => fx("message-text-start").replace("START-K7Q2MX", text).replaceAll("919800000001", from).replace("wamid.START001", id);

/** What production does: inbox (receipt + job in one transaction), then the worker's process_webhook. */
async function deliver(raw: string) {
  const r = await receiveWebhook({ provider: "whatsapp", topic: "messages", account: "106540352242922", rawBody: raw });
  if (!r.duplicate) await processWebhook(r.receiptId, { now: AT });
  return db().webhookReceipt.findUniqueOrThrow({ where: { id: r.receiptId } });
}

describe("parseCommand", () => {
  it("reads START codes, STOP and the mute button", () => {
    expect(parseCommand("START-k7q2mx", null)).toEqual({ kind: "start", code: "K7Q2MX" });
    expect(parseCommand(" start K7Q2MX ", null)).toEqual({ kind: "start", code: "K7Q2MX" });
    expect(parseCommand("STOP", null)).toEqual({ kind: "stop" });
    expect(parseCommand("Mute 24h", "mute24h")).toEqual({ kind: "mute" });
    expect(parseCommand("sales yesterday", null)).toEqual({ kind: "text" });
  });
});

describe.skipIf(!hasTestDb)("WhatsApp founder channel", () => {
  const sent: { url: string; body: Record<string, unknown> }[] = [];
  const emails: Notice[] = [];
  const metaFetch = (async (url: string, init?: RequestInit) => {
    sent.push({ url, body: JSON.parse(String(init?.body)) });
    return new Response(JSON.stringify({ messages: [{ id: `wamid.OUT00${sent.length}` }] }), { status: 200 });
  }) as unknown as typeof fetch;
  const opts = { email: async (n: Notice) => void emails.push(n) };

  beforeEach(async () => {
    await resetDb();
    sent.length = 0;
    emails.length = 0;
    process.env.WHATSAPP_PHONE_NUMBER_ID = "106540352242922";
    process.env.WHATSAPP_ACCESS_TOKEN = "test-token";
    vi.stubGlobal("fetch", metaFetch); // replies sent while processing webhooks; no network in tests
    await db().user.createMany({ data: [{ id: "u1", email: "f1@example.com" }, { id: "u2", email: "f2@example.com" }] });
    await db().workspace.create({ data: { id: "w1", name: "Cold Brew Co" } });
    await db().membership.createMany({ data: [{ workspaceId: "w1", userId: "u1", role: "owner" }, { workspaceId: "w1", userId: "u2" }] });
    await db().brand.create({ data: { id: "b1", workspaceId: "w1", name: "Cold Brew Co", country: "IN", category: "beverages", currency: "INR", timezone: "Asia/Kolkata" } });
  });
  afterEach(() => {
    delete process.env.WHATSAPP_PHONE_NUMBER_ID;
    delete process.env.WHATSAPP_ACCESS_TOKEN;
    vi.unstubAllGlobals();
  });

  const code = async (memberId = "u1") => {
    const { code, link } = await startOptIn({ workspaceId: "w1", memberId, number: "+91 80000 00000", now: new Date(AT.getTime() - 60_000) });
    expect(link).toBe(`https://wa.me/918000000000?text=START-${code}`);
    return code;
  };
  const optIn = async () => deliver(withText(`START-${await code()}`));

  it("the START fixture binds the sending phone to the member, and only then can we send", async () => {
    const before = await loadFounderChannel("w1", "u1");
    expect(before).toBeNull();
    const c = await code();
    expect(decideDelivery({ kind: "reply", text: "hi" }, (await loadFounderChannel("w1", "u1"))!.state, AT)).toEqual({ action: "refuse", reason: "not_opted_in" });

    const receipt = await deliver(withText(`START-${c}`));
    expect(receipt).toMatchObject({ provider: "whatsapp", status: "processed", outcome: "opted_in,reply:whatsapp" });
    const row = await db().founderChannel.findUniqueOrThrow({ where: { workspaceId_memberId: { workspaceId: "w1", memberId: "u1" } } });
    expect(row).toMatchObject({ phoneE164: "+919800000001", waUserId: "IN.1234567890", optedInAt: AT, verifiedAt: AT, optInCode: null });
    expect(decideDelivery({ kind: "reply", text: "hi" }, channelState(row), AT)).toEqual({ action: "send" });
    expect(sent[0]).toMatchObject({ url: "https://graph.facebook.com/v27.0/106540352242922/messages", body: { to: "919800000001", type: "text" } });

    // Meta re-delivers the identical body: the inbox stores nothing new and nothing is sent again.
    const again = await receiveWebhook({ provider: "whatsapp", topic: "messages", account: "x", rawBody: withText(`START-${c}`) });
    expect(again.duplicate).toBe(true);
    expect(sent).toHaveLength(1);
  });

  it("refuses wrong, expired or already-used codes and a phone bound to someone else", async () => {
    expect((await deliver(withText("START-ZZZZZZ"))).outcome).toBe("opt_in_failed");
    await optIn();
    const c2 = await code("u2");
    expect((await deliver(withText(`START-${c2}`, "919800000001", "wamid.2"))).outcome).toBe("opt_in_failed");
    expect((await loadFounderChannel("w1", "u2"))!.state.phoneE164).toBeNull();
    const c3 = await code("u2");
    await db().founderChannel.update({ where: { optInCode: c3 }, data: { optInCodeExpiresAt: new Date(AT.getTime() - 1) } });
    expect((await deliver(withText(`START-${c3}`, "919800000002", "wamid.3"))).outcome).toBe("opt_in_failed");
    expect(sent).toHaveLength(1); // only u1's confirmation; nobody un-opted-in was answered
  });

  it("STOP opts out, unknown senders are ignored, mute sets 24 h", async () => {
    await optIn();
    expect((await deliver(withText("sales yesterday", "919811111111", "wamid.x"))).outcome).toBe("unknown_sender");
    expect((await deliver(withText("sales yesterday", "919800000001", "wamid.q"))).outcome).toBe("qa:sales,reply:whatsapp");
    expect((await deliver(fx("message-template-quick-reply"))).outcome).toBe("muted,reply:whatsapp");
    expect((await db().founderChannel.findFirstOrThrow()).mutedUntil).toEqual(new Date(1765181100_000 + 24 * 3600_000));
    expect((await deliver(withText("STOP", "919800000001", "wamid.stop"))).outcome).toBe("opted_out");
    expect(decideDelivery({ kind: "reply", text: "hi" }, (await loadFounderChannel("w1", "u1"))!.state, AT)).toEqual({ action: "refuse", reason: "not_opted_in" });
  });

  const alert: FounderMessage = { kind: "alert", brandId: "b1", brandName: "Cold Brew Co", alertKey: "payout_gap:1", alert: "₹12,840 short in Razorpay settlement", url: "https://app.baseunicorn.com/b/b1" };

  it("records a brand send on the action ledger with Meta's id; the same key never sends twice; statuses verify it", async () => {
    await optIn();
    const to = { workspaceId: "w1", memberId: "u1", idempotencyKey: "alert:payout_gap:1:u1" };
    await expect(sendToFounder(alert, to, { ...opts, now: AT })).resolves.toEqual({ via: "whatsapp", providerMessageId: "wamid.OUT002" });
    await expect(sendToFounder(alert, to, { ...opts, now: AT })).resolves.toMatchObject({ via: "whatsapp", providerMessageId: "wamid.OUT002", duplicate: true });
    expect(sent).toHaveLength(2); // confirmation + one alert
    expect(await db().connectorActionExecution.findFirstOrThrow()).toMatchObject({ brandId: "b1", provider: "whatsapp", action: "send_founder_message", status: "succeeded", result: { providerMessageId: "wamid.OUT002" }, verifiedAt: null });
    expect((await db().founderChannel.findFirstOrThrow())).toMatchObject({ proactiveCount: 1, alertCount: 1 });

    await deliver(fx("status-delivered").replace("wamid.OUT001", "wamid.OUT002"));
    expect(await db().connectorActionExecution.findFirstOrThrow()).toMatchObject({ status: "succeeded", verifiedAt: new Date(1765181200_000), readBack: { status: "delivered" } });
  });

  it("pausing external writes does not silence the founder", async () => {
    await optIn();
    await setWritesPaused("b1", true, "u1", AT);
    await expect(sendToFounder(alert, { workspaceId: "w1", memberId: "u1", idempotencyKey: "k" }, { ...opts, now: AT })).resolves.toMatchObject({ via: "whatsapp" });
  });

  it("a founder who never opted in gets email, and a brand from another workspace is refused", async () => {
    await expect(sendToFounder(alert, { workspaceId: "w1", memberId: "u2", idempotencyKey: "k2" }, { ...opts, now: AT })).resolves.toEqual({ via: "email", reason: "not_opted_in" });
    expect(emails[0]).toMatchObject({ to: "f2@example.com" });
    expect(sent).toEqual([]);
    await expect(sendToFounder({ ...alert, brandId: "other" }, { workspaceId: "w1", memberId: "u1", idempotencyKey: "k3" }, opts)).rejects.toThrow(/not in this workspace/);
  });
});
