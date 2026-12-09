/**
 * WhatsApp approvals (LAUNCH_SPRINT S4): the digest sends bu_approval with Approve/Reject signed for each opted-in
 * owner/admin's phone; a tap decides the Approval once and resumes the run. Acceptance: a replayed token is refused,
 * another member's phone cannot approve, and above the brand's limit the tap only returns the web confirm link.
 */
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { signApprovalToken } from "@baseunicorn/core/approval-token";
import { db } from "@baseunicorn/core/db";
import { hasTestDb, resetDb } from "./db";
import { sendDigests, updateBrandSettings } from "../src/cockpit";
import { processWebhook, receiveWebhook } from "../src/inbox";

const fx = readFileSync(new URL("../../connectors/test/fixtures/whatsapp/message-template-quick-reply.json", import.meta.url), "utf8");
const AT = new Date(1765181100_000); // the fixture's timestamp
const PHONE1 = "+919800000001"; // u1, owner
const PHONE2 = "+919800000002"; // u2, member
const PHONE3 = "+919800000003"; // u3, admin

let n = 0;
/** A founder tapping a template button: the Meta quick-reply fixture with our payload, phone and a fresh message id. */
const tap = (payload: string, phone = PHONE1, at = AT) =>
  fx.replace('"mute24h"', JSON.stringify(payload)).replaceAll("919800000001", phone.slice(1)).replace("wamid.QR001", `wamid.T${++n}`).replace('"1765181100"', `"${Math.floor(at.getTime() / 1000)}"`);

async function deliver(raw: string) {
  const r = await receiveWebhook({ provider: "whatsapp", topic: "messages", account: "106540352242922", rawBody: raw });
  if (!r.duplicate) await processWebhook(r.receiptId, { now: AT });
  return db().webhookReceipt.findUniqueOrThrow({ where: { id: r.receiptId } });
}

describe.skipIf(!hasTestDb)("WhatsApp approvals", () => {
  const sent: Record<string, unknown>[] = [];
  const texts = () => sent.filter((b) => b.type === "text").map((b) => (b.text as { body: string }).body);

  beforeEach(async () => {
    await resetDb();
    await db().decision.deleteMany();
    await db().founderChannel.deleteMany();
    sent.length = 0;
    process.env.WHATSAPP_PHONE_NUMBER_ID = "106540352242922";
    process.env.WHATSAPP_ACCESS_TOKEN = "test-token";
    process.env.APPROVAL_TOKEN_SECRET = "test-approval-secret";
    vi.stubGlobal("fetch", (async (_url: string, init?: RequestInit) => {
      sent.push(JSON.parse(String(init?.body)));
      return new Response(JSON.stringify({ messages: [{ id: `wamid.OUT${sent.length}` }] }), { status: 200 });
    }) as unknown as typeof fetch);

    await db().user.createMany({ data: [{ id: "u1", email: "owner@example.com" }, { id: "u2", email: "member@example.com" }, { id: "u3", email: "admin@example.com" }] });
    await db().workspace.create({ data: { id: "w1", name: "Cold Brew Co" } });
    await db().membership.createMany({ data: [{ workspaceId: "w1", userId: "u1", role: "owner" }, { workspaceId: "w1", userId: "u2", role: "member" }, { workspaceId: "w1", userId: "u3", role: "admin" }] });
    await db().brand.create({ data: { id: "b1", workspaceId: "w1", name: "Cold Brew Co", country: "IN", category: "beverages", currency: "INR", timezone: "Asia/Kolkata" } });
    const opted = { optedInAt: AT, verifiedAt: AT, quietHours: { start: "23:59", end: "23:59", timezone: "Asia/Kolkata" } };
    await db().founderChannel.createMany({ data: [{ workspaceId: "w1", memberId: "u1", phoneE164: PHONE1, ...opted }, { workspaceId: "w1", memberId: "u2", phoneE164: PHONE2, ...opted }, { workspaceId: "w1", memberId: "u3", phoneE164: PHONE3, ...opted }] });
    await db().agent.create({ data: { id: "ag1", brandId: "b1", slug: "ops", name: "Ops", title: "Ops lead" } });
    await db().task.create({ data: { id: "t1", brandId: "b1", title: "High-risk COD orders", origin: "agent", createdBy: "ag1", status: "waiting_approval" } });
    await db().run.create({ data: { id: "r1", taskId: "t1", agentId: "ag1", status: "waiting_approval" } });
    const approval = { brandId: "b1", taskId: "t1", runId: "r1", tool: "hold_orders", input: {}, createdAt: new Date(AT.getTime() - 10 * 60_000) };
    await db().approval.createMany({
      data: [
        { id: "apsmall", ...approval, toolUseId: "tu1", summary: "Hold 4 COD orders #1041–#1044", amountMinor: 621_000 },
        { id: "apbig", ...approval, toolUseId: "tu2", summary: "Draft PO for 2,000 units", amountMinor: 4_600_000 },
      ],
    });
  });
  afterEach(() => {
    for (const k of ["WHATSAPP_PHONE_NUMBER_ID", "WHATSAPP_ACCESS_TOKEN", "APPROVAL_TOKEN_SECRET"]) delete process.env[k];
    vi.unstubAllGlobals();
  });

  const token = (approvalId: string, decision: "approved" | "rejected" = "approved", phoneE164 = PHONE1, now = AT) => signApprovalToken({ approvalId, decision, phoneE164, now });
  const status = async (id: string) => (await db().approval.findUniqueOrThrow({ where: { id } })).status;

  it("the digest sends bu_approval to opted-in owners/admins only, with buttons signed for each phone", async () => {
    await sendDigests({ now: AT, notify: async () => {}, siteUrl: "https://app.test" });
    const templates = sent.filter((b) => b.type === "template");
    expect(templates.map((b) => b.to).sort()).toEqual(["919800000001", "919800000001", "919800000003", "919800000003"]);
    const payloads = JSON.stringify(templates[0]).match(/ap1\.[A-Za-z0-9_.-]+/g)!;
    expect(payloads).toHaveLength(2);
    expect(JSON.stringify(templates[0])).not.toMatch(/"approve:/);
    expect(await db().connectorActionExecution.count({ where: { provider: "whatsapp" } })).toBe(4);
    // The owner's real Approve button works from the owner's phone (₹6,210 is under the ₹25,000 limit).
    const r = await deliver(tap(payloads.find((p) => p.includes(".apsmall.a."))!));
    expect(r.outcome).toBe("approval_approved,reply:whatsapp");
  });

  it("Approve decides once, resumes the run, logs a decision; the replayed token is refused", async () => {
    const t = token("apsmall");
    expect((await deliver(tap(t))).outcome).toBe("approval_approved,reply:whatsapp");
    expect(await db().approval.findUniqueOrThrow({ where: { id: "apsmall" } })).toMatchObject({ status: "approved", decidedBy: "owner@example.com", note: "Decided on WhatsApp", decidedAt: AT });
    expect(await db().job.findFirstOrThrow({ where: { kind: "resume_run" } })).toMatchObject({ payload: { runId: "r1" } });
    expect(await db().decision.findFirstOrThrow()).toMatchObject({ brandId: "b1", approvedBy: "owner@example.com", decision: "Approved (₹6,210)", rationale: expect.stringContaining("…0001") });
    expect(texts().at(-1)).toContain("Approved: Hold 4 COD orders");

    // Same token again (a new tap, a new message id): nothing pending, nothing decided, no second log row.
    expect((await deliver(tap(t))).outcome).toBe("approval_refused:already_decided,reply:whatsapp");
    // And the Reject button for the same approval can't flip it.
    expect((await deliver(tap(token("apsmall", "rejected")))).outcome).toBe("approval_refused:already_decided,reply:whatsapp");
    expect(await status("apsmall")).toBe("approved");
    expect(await db().decision.count()).toBe(1);
    expect(await db().job.count({ where: { kind: "resume_run" } })).toBe(1);
  });

  it("another member's phone cannot approve: a forwarded token fails, and a plain member can't decide", async () => {
    expect((await deliver(tap(token("apsmall"), PHONE2))).outcome).toBe("approval_refused:bad_signature,reply:whatsapp");
    expect((await deliver(tap(token("apsmall"), PHONE3))).outcome).toBe("approval_refused:bad_signature,reply:whatsapp");
    // Even a token signed for the member's own phone: members can't decide approvals (same as the web app).
    expect((await deliver(tap(token("apsmall", "approved", PHONE2), PHONE2))).outcome).toBe("approval_refused:role,reply:whatsapp");
    // A phone that isn't one of our founders is ignored, never answered.
    expect((await deliver(tap(token("apsmall", "approved", "+919811111111"), "+919811111111"))).outcome).toBe("unknown_sender");
    expect(await status("apsmall")).toBe("pending");
    expect(await db().decision.count()).toBe(0);
  });

  it("unsigned, edited and expired buttons decide nothing", async () => {
    expect((await deliver(tap("approve:apsmall"))).outcome).toBe("approval_refused:unsigned,reply:whatsapp");
    expect((await deliver(tap(token("apsmall").replace(".a.", ".r.")))).outcome).toBe("approval_refused:bad_signature,reply:whatsapp");
    const old = token("apsmall", "approved", PHONE1, new Date(AT.getTime() - 73 * 3600_000));
    expect((await deliver(tap(old))).outcome).toBe("approval_refused:expired,reply:whatsapp");
    expect(await status("apsmall")).toBe("pending");
  });

  it("above the brand's WhatsApp limit Approve only returns the web confirm link; Reject still works", async () => {
    await db().brand.update({ where: { id: "b1" }, data: { profile: { ops: { codFeeMinor: 3000 } } } });
    await updateBrandSettings("b1", { waApproveLimitMinor: 1_000_000 }); // Settings → "Approve on WhatsApp up to"
    expect((await db().brand.findUniqueOrThrow({ where: { id: "b1" } })).profile).toEqual({ ops: { codFeeMinor: 3000 }, whatsapp: { approveLimitMinor: 1_000_000 } });
    expect((await deliver(tap(token("apbig")))).outcome).toBe("approval_web_confirm,reply:whatsapp");
    expect(await status("apbig")).toBe("pending");
    expect(texts().at(-1)).toMatch(/above your ₹10,000 WhatsApp limit.*\n.*\/app\/brand\/b1\/approvals\/apbig$/s);
    expect((await deliver(tap(token("apbig", "rejected")))).outcome).toBe("approval_rejected,reply:whatsapp");
    expect(await status("apbig")).toBe("rejected");
  });

  it("an approval from another workspace is not found", async () => {
    await db().workspace.create({ data: { id: "w2", name: "Other" } });
    await db().brand.create({ data: { id: "b2", workspaceId: "w2", name: "Other", country: "IN", category: "x", currency: "INR" } });
    await db().approval.update({ where: { id: "apsmall" }, data: { brandId: "b2" } });
    expect((await deliver(tap(token("apsmall")))).outcome).toBe("approval_refused:not_found,reply:whatsapp");
  });
});

describe.skipIf(!hasTestDb)("WhatsApp PAUSE", () => {
  const text = (body: string, phone: string, id: string) =>
    JSON.stringify({ object: "whatsapp_business_account", entry: [{ id: "1", changes: [{ field: "messages", value: { messaging_product: "whatsapp", metadata: { phone_number_id: "106540352242922" }, contacts: [{ wa_id: phone.slice(1) }], messages: [{ from: phone.slice(1), id, timestamp: String(AT.getTime() / 1000), type: "text", text: { body } }] } }] }] });

  beforeEach(async () => {
    await resetDb();
    await db().decision.deleteMany();
    await db().founderChannel.deleteMany();
    vi.stubGlobal("fetch", (async () => new Response(JSON.stringify({ messages: [{ id: "wamid.OUT" }] }), { status: 200 })) as unknown as typeof fetch);
    process.env.WHATSAPP_PHONE_NUMBER_ID = "106540352242922";
    process.env.WHATSAPP_ACCESS_TOKEN = "test-token";
    await db().user.createMany({ data: [{ id: "u1", email: "owner@example.com" }, { id: "u2", email: "member@example.com" }] });
    await db().workspace.create({ data: { id: "w1", name: "Cold Brew Co" } });
    await db().membership.createMany({ data: [{ workspaceId: "w1", userId: "u1", role: "owner" }, { workspaceId: "w1", userId: "u2", role: "member" }] });
    await db().brand.createMany({ data: [{ id: "b1", workspaceId: "w1", name: "Cold Brew Co", country: "IN", category: "beverages", currency: "INR" }, { id: "b2", workspaceId: "w1", name: "Tea Co", country: "IN", category: "beverages", currency: "INR" }] });
    await db().founderChannel.createMany({ data: [{ workspaceId: "w1", memberId: "u1", phoneE164: PHONE1, optedInAt: AT, verifiedAt: AT }, { workspaceId: "w1", memberId: "u2", phoneE164: PHONE2, optedInAt: AT, verifiedAt: AT }] });
  });
  afterEach(() => {
    delete process.env.WHATSAPP_PHONE_NUMBER_ID;
    delete process.env.WHATSAPP_ACCESS_TOKEN;
    vi.unstubAllGlobals();
  });
  const paused = async () => (await db().brand.findMany({ orderBy: { id: "asc" } })).map((b) => b.writesPausedAt?.toISOString() ?? null);

  it("an owner's PAUSE trips the write switch for every brand, logged once per brand", async () => {
    expect((await deliver(text("PAUSE", PHONE1, "wamid.P1"))).outcome).toBe("paused:2,reply:whatsapp");
    expect(await paused()).toEqual([AT.toISOString(), AT.toISOString()]);
    expect((await db().brand.findUniqueOrThrow({ where: { id: "b1" } })).writesPausedBy).toBe("user:u1");
    expect(await db().decision.count()).toBe(2);
    expect((await deliver(text("pause all", PHONE1, "wamid.P2"))).outcome).toBe("paused:0,reply:whatsapp");
    expect(await db().decision.count()).toBe(2);
    // RESUME never turns writes back on from WhatsApp.
    expect((await deliver(text("resume", PHONE1, "wamid.P3"))).outcome).toBe("resume:link,reply:whatsapp");
    expect(await paused()).toEqual([AT.toISOString(), AT.toISOString()]);
  });

  it("a plain member can't pause; a sentence mentioning pause is a question, not a command", async () => {
    expect((await deliver(text("PAUSE", PHONE2, "wamid.P4"))).outcome).toBe("pause_refused:role,reply:whatsapp");
    expect((await deliver(text("should I pause ads?", PHONE1, "wamid.P5"))).outcome).not.toMatch(/^paused/);
    expect(await paused()).toEqual([null, null]);
    expect(await db().decision.count()).toBe(0);
  });
});
