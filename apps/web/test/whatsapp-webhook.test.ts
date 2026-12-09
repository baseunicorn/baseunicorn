import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

const queued: string[] = [];
vi.mock("@baseunicorn/engine/inbox", () => ({ receiveWebhook: async (w: { provider: string; rawBody: Buffer }) => (queued.push(`${w.provider}:${w.rawBody.toString()}`), { receiptId: "r1", duplicate: false }) }));
vi.mock("../lib/engine-kick", () => ({ kickEngine: () => {} }));
const { GET, POST } = await import("../app/api/webhooks/whatsapp/route");

const SECRET = "app-secret-for-tests";
const body = JSON.stringify({ object: "whatsapp_business_account", entry: [] });
const post = (headers: Record<string, string>) => POST(new Request("https://example.test/api/webhooks/whatsapp", { method: "POST", body, headers }));

describe("WhatsApp webhook route", () => {
  beforeEach(() => {
    queued.length = 0;
    process.env.WHATSAPP_APP_SECRET = SECRET;
    process.env.WHATSAPP_VERIFY_TOKEN = "verify-me";
  });

  it("rejects unsigned and wrongly signed posts without queueing anything", async () => {
    expect((await post({})).status).toBe(401);
    expect((await post({ "x-hub-signature-256": `sha256=${createHmac("sha256", "wrong").update(body).digest("hex")}` })).status).toBe(401);
    expect(queued).toEqual([]);
  });

  it("queues a correctly signed post and acks", async () => {
    const res = await post({ "x-hub-signature-256": `sha256=${createHmac("sha256", SECRET).update(body).digest("hex")}` });
    expect(res.status).toBe(200);
    expect(queued).toEqual([`whatsapp:${body}`]);
  });

  it("is closed when the app secret isn't configured", async () => {
    delete process.env.WHATSAPP_APP_SECRET;
    expect((await post({ "x-hub-signature-256": "sha256=00" })).status).toBe(503);
  });

  it("answers Meta's handshake only with the right verify token", async () => {
    const ok = await GET(new Request("https://example.test/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=verify-me&hub.challenge=42"));
    expect([ok.status, await ok.text()]).toEqual([200, "42"]);
    expect((await GET(new Request("https://example.test/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=nope&hub.challenge=42"))).status).toBe(403);
  });
});
