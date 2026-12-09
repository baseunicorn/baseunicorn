import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  TEMPLATES, WhatsAppError, buildPayload, toWhatsApp, classifyMetaError, cleanParam, parseWebhook, renderTemplate, verifyHandshake, verifySignature, whatsappClient,
} from "../src/whatsapp";

const raw = (name: string) => readFileSync(new URL(`./fixtures/whatsapp/${name}.json`, import.meta.url), "utf8");
const fx = (name: string) => JSON.parse(raw(name));
const SECRET = "test-app-secret";
const sign = (body: string, secret = SECRET) => `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;

describe("webhook signature (X-Hub-Signature-256 on raw bytes)", () => {
  const body = raw("message-text-start");
  it("accepts a correctly signed body", () => expect(verifySignature(body, sign(body), SECRET)).toBe(true));
  it("rejects unsigned, wrongly signed, re-serialised or secret-less requests", () => {
    expect(verifySignature(body, null, SECRET)).toBe(false);
    expect(verifySignature(body, "", SECRET)).toBe(false);
    expect(verifySignature(body, sign(body, "other"), SECRET)).toBe(false);
    expect(verifySignature(JSON.stringify(JSON.parse(body)), sign(body), SECRET)).toBe(false);
    expect(verifySignature(body, sign(body).replace("sha256=", ""), SECRET)).toBe(false);
    expect(verifySignature(body, sign(body), undefined)).toBe(false);
  });
});

describe("verify-token handshake", () => {
  const q = (s: string) => new URLSearchParams(s);
  it("echoes the challenge only when mode and token match", () => {
    expect(verifyHandshake(q("hub.mode=subscribe&hub.verify_token=tok&hub.challenge=123"), "tok")).toBe("123");
    expect(verifyHandshake(q("hub.mode=subscribe&hub.verify_token=bad&hub.challenge=123"), "tok")).toBeNull();
    expect(verifyHandshake(q("hub.mode=unsubscribe&hub.verify_token=tok&hub.challenge=123"), "tok")).toBeNull();
    expect(verifyHandshake(q("hub.mode=subscribe&hub.verify_token=&hub.challenge=123"), undefined)).toBeNull();
  });
});

describe("parseWebhook (Meta sample shapes)", () => {
  it("text message with phone and user id", () => {
    expect(parseWebhook(fx("message-text-start"))).toEqual([
      { kind: "message", messageId: "wamid.START001", at: new Date(1765180800_000), phoneE164: "+919800000001", waUserId: "IN.1234567890", phoneNumberId: "106540352242922", text: "START-K7Q2MX", buttonId: null },
    ]);
  });
  it("username-only sender has no phone", () => expect(parseWebhook(fx("message-text-username-only"))[0]).toMatchObject({ phoneE164: null, waUserId: "IN.9999", text: "sales yesterday" }));
  it("interactive and template button replies carry the button id", () => {
    expect(parseWebhook(fx("message-button-reply"))[0]).toMatchObject({ buttonId: "approve:apr_1", text: "Approve" });
    expect(parseWebhook(fx("message-template-quick-reply"))[0]).toMatchObject({ buttonId: "mute24h", text: "Mute 24h" });
  });
  it("delivery, read and failed statuses", () => {
    expect(parseWebhook(fx("status-delivered"))[0]).toEqual({ kind: "status", messageId: "wamid.OUT001", at: new Date(1765181200_000), status: "delivered", phoneE164: "+919800000001", billable: true, errorCode: null });
    expect(parseWebhook(fx("status-read"))[0]).toMatchObject({ status: "read" });
    expect(parseWebhook(fx("status-failed"))[0]).toMatchObject({ status: "failed", errorCode: 131047 });
  });
  it("ignores anything that isn't a WhatsApp envelope", () => {
    expect(parseWebhook({ object: "page", entry: [] })).toEqual([]);
    expect(parseWebhook(null)).toEqual([]);
  });
});

describe("templates", () => {
  it("are all utility, and each body placeholder count matches its params", () => {
    for (const d of Object.values(TEMPLATES)) {
      expect(d.category).toBe("utility");
      expect(d.body.match(/\{\{\d+\}\}/g)?.length).toBe(d.params.length);
    }
  });
  it("render in order, clean newlines and need every param and button payload", () => {
    const m = renderTemplate("bu_alert", { brand: "Cold Brew Co", alert: "₹12,840 short in Razorpay settlement\n3 payments unmatched" }, ["alert:1", "mute24h"]);
    expect(m.bodyParams).toEqual(["Cold Brew Co", "₹12,840 short in Razorpay settlement · 3 payments unmatched"]);
    expect(() => renderTemplate("bu_alert", { brand: "X" }, ["a", "b"])).toThrow(/alert/);
    expect(() => renderTemplate("bu_alert", { brand: "X", alert: "y" }, ["a"])).toThrow(/buttons/);
    expect(cleanParam("a\t\tb     c")).toBe("a b c");
  });
});

describe("client", () => {
  it("builds Meta's template payload", () => {
    const p = buildPayload("+919800000001", renderTemplate("bu_weekly", { brand: "B", week: "21–27 Dec", summary: "₹4,200 recovered" }, ["weekly:open"]));
    expect(p).toMatchObject({ messaging_product: "whatsapp", to: "919800000001", type: "template", template: { name: "bu_weekly", language: { code: "en" } } });
    expect((p as { template: { components: unknown[] } }).template.components).toEqual([
      { type: "body", parameters: [{ type: "text", text: "B" }, { type: "text", text: "21–27 Dec" }, { type: "text", text: "₹4,200 recovered" }] },
      { type: "button", sub_type: "quick_reply", index: "0", parameters: [{ type: "payload", payload: "weekly:open" }] },
    ]);
  });
  it("refuses a non-E.164 number and more than 3 buttons", () => {
    expect(() => buildPayload("9800000001", { type: "text", body: "hi" })).toThrow(WhatsAppError);
    expect(() => buildPayload("+919800000001", { type: "buttons", body: "x", buttons: ["a", "b", "c", "d"].map((id) => ({ id, title: id })) })).toThrow();
  });
  it("returns the provider message id", async () => {
    let sent: { url: string; init?: RequestInit } | undefined;
    const fetchImpl = (async (url: string, init?: RequestInit) => {
      sent = { url, init };
      return new Response(JSON.stringify({ messaging_product: "whatsapp", contacts: [{ wa_id: "919800000001" }], messages: [{ id: "wamid.OUT9" }] }), { status: 200 });
    }) as unknown as typeof fetch;
    const c = whatsappClient({ phoneNumberId: "106540352242922", token: "t", graphVersion: "v27.0", fetch: fetchImpl });
    await expect(c.send("+919800000001", { type: "text", body: "hello" })).resolves.toEqual({ providerMessageId: "wamid.OUT9" });
    expect(sent?.url).toBe("https://graph.facebook.com/v27.0/106540352242922/messages");
  });
  it("classifies errors; 5xx and network failures are unknown_outcome", async () => {
    const reply = (status: number, body: unknown) => (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
    const send = (f: typeof fetch) => whatsappClient({ phoneNumberId: "1", token: "t", fetch: f }).send("+919800000001", { type: "text", body: "x" });
    await expect(send(reply(400, { error: { code: 131047, message: "Re-engagement" } }))).rejects.toMatchObject({ kind: "validation", code: 131047 });
    await expect(send(reply(401, { error: { code: 190 } }))).rejects.toMatchObject({ kind: "auth" });
    await expect(send(reply(503, {}))).rejects.toMatchObject({ kind: "unknown_outcome" });
    await expect(send((async () => { throw new Error("socket hang up"); }) as unknown as typeof fetch)).rejects.toMatchObject({ kind: "unknown_outcome" });
    expect(classifyMetaError(400, 130429)).toBe("transient");
    expect(classifyMetaError(400, 131026)).toBe("terminal");
  });
});

describe("founder transport", () => {
  const url = "https://app.baseunicorn.com/b/1";
  it("maps each FounderMessage kind to its template, replies to text", () => {
    const approval = { kind: "approval", brandId: "b1", brandName: "Cold Brew Co", approvalId: "apr_1", action: "Hold 4 COD orders (₹6,210)", reason: "pincode RTO 41%", url } as const;
    expect(toWhatsApp({ ...approval, tokens: { approve: "ap1.apr_1.a.x.sig", reject: "ap1.apr_1.r.x.sig" } })).toEqual({
      type: "template", name: "bu_approval", language: "en", bodyParams: ["Cold Brew Co", "Hold 4 COD orders (₹6,210)", "pincode RTO 41%"], buttonPayloads: ["ap1.apr_1.a.x.sig", "ap1.apr_1.r.x.sig", "open:approval:apr_1"],
    });
    expect(() => toWhatsApp(approval)).toThrow(/signed tokens/); // never plain approve:<id> buttons
    expect(toWhatsApp({ kind: "brief_daily", brandId: "b1", brandName: "B", date: "Mon 28 Dec", summary: "Orders 142", url })).toMatchObject({ name: "bu_brief_daily" });
    expect(toWhatsApp({ kind: "weekly", brandId: "b1", brandName: "B", week: "21–27 Dec", summary: "₹4,200 recovered", url })).toMatchObject({ name: "bu_weekly" });
    expect(toWhatsApp({ kind: "alert", brandId: "b1", brandName: "B", alertKey: "k", alert: "a", url })).toMatchObject({ name: "bu_alert", buttonPayloads: ["alert:k", "mute24h"] });
    expect(toWhatsApp({ kind: "reply", text: "Sales yesterday ₹41,200" })).toEqual({ type: "text", body: "Sales yesterday ₹41,200" });
  });
});
