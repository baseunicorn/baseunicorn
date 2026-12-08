/** WhatsApp opt-in against the database: the START-code fixture binds the phone to the member. */
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@baseunicorn/core/db";
import { channelState, loadFounderChannel, parseCommand, startOptIn } from "@baseunicorn/core/founder-channel";
import { decideDelivery } from "@baseunicorn/core/founder-message";
import { hasTestDb, resetDb } from "./db";
import type { EnqueueInput } from "../src/queue";
import { handleWhatsAppInbound, queueWhatsAppWebhook } from "../src/whatsapp";

const fixture = readFileSync(new URL("../../connectors/test/fixtures/whatsapp/message-text-start.json", import.meta.url), "utf8");
const AT = new Date(1765180800_000); // the fixture message's timestamp
const withText = (text: string, from = "919800000001", id = "wamid.START001") => fixture.replace("START-K7Q2MX", text).replaceAll("919800000001", from).replace("wamid.START001", id);

/** Runs a webhook body the way production does: queue (one job), then the worker's handler. */
async function deliver(raw: string) {
  const jobs: EnqueueInput[] = [];
  await queueWhatsAppWebhook(raw, async (j) => (jobs.push(j), true));
  expect(jobs).toHaveLength(1);
  expect(jobs[0]).toMatchObject({ kind: "whatsapp_inbound" });
  return handleWhatsAppInbound(jobs[0]!.payload!);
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

describe.skipIf(!hasTestDb)("WhatsApp opt-in", () => {
  beforeEach(async () => {
    await resetDb();
    await db().user.createMany({ data: [{ id: "u1", email: "f1@example.com" }, { id: "u2", email: "f2@example.com" }] });
    await db().workspace.create({ data: { id: "w1", name: "Cold Brew Co" } });
    await db().membership.createMany({ data: [{ workspaceId: "w1", userId: "u1", role: "owner" }, { workspaceId: "w1", userId: "u2" }] });
  });

  const code = async (memberId = "u1") => {
    const { code, link } = await startOptIn({ workspaceId: "w1", memberId, number: "+91 80000 00000", now: new Date(AT.getTime() - 60_000) });
    expect(link).toBe(`https://wa.me/918000000000?text=START-${code}`);
    return code;
  };

  it("binds the sending phone to the member, and only then can we send", async () => {
    const c = await code();
    const before = await loadFounderChannel("w1", "u1");
    expect(decideDelivery({ kind: "reply", text: "hi" }, before!.state, AT)).toEqual({ action: "refuse", reason: "not_opted_in" });

    const [out] = await deliver(withText(`START-${c}`));
    expect(out).toMatchObject({ kind: "opted_in" });
    const row = await db().founderChannel.findUniqueOrThrow({ where: { workspaceId_memberId: { workspaceId: "w1", memberId: "u1" } } });
    expect(row).toMatchObject({ phoneE164: "+919800000001", waUserId: "IN.1234567890", optedInAt: AT, verifiedAt: AT, optInCode: null });
    expect(decideDelivery({ kind: "reply", text: "hi" }, channelState(row), AT)).toEqual({ action: "send" });

    // Meta redelivers the same message: still fine, nothing changes.
    const [again] = await deliver(withText(`START-${c}`));
    expect(again).toMatchObject({ kind: "opted_in", channelId: row.id });
  });

  it("refuses wrong, expired or already-used codes and a phone bound to someone else", async () => {
    expect((await deliver(withText("START-ZZZZZZ")))[0]).toMatchObject({ kind: "opt_in_failed", reason: "unknown_or_expired_code" });
    const c1 = await code("u1");
    await deliver(withText(`START-${c1}`));
    const c2 = await code("u2");
    expect((await deliver(withText(`START-${c2}`, "919800000001", "wamid.2")))[0]).toMatchObject({ kind: "opt_in_failed", reason: "phone_taken" });
    expect((await loadFounderChannel("w1", "u2"))!.state.phoneE164).toBeNull();

    const c3 = await code("u2");
    await db().founderChannel.update({ where: { optInCode: c3 }, data: { optInCodeExpiresAt: new Date(AT.getTime() - 1) } });
    expect((await deliver(withText(`START-${c3}`, "919800000002", "wamid.3")))[0]).toMatchObject({ kind: "opt_in_failed", reason: "unknown_or_expired_code" });
  });

  it("STOP opts out (no more sends), unknown senders are ignored, mute sets 24 h", async () => {
    await deliver(withText(`START-${await code()}`));
    expect((await deliver(withText("sales yesterday", "919811111111", "wamid.x")))[0]).toEqual({ kind: "unknown_sender" });
    expect((await deliver(withText("sales yesterday", "919800000001", "wamid.q")))[0]).toMatchObject({ kind: "message", text: "sales yesterday" });

    const mute = JSON.parse(readFileSync(new URL("../../connectors/test/fixtures/whatsapp/message-template-quick-reply.json", import.meta.url), "utf8"));
    const [m] = await deliver(JSON.stringify(mute));
    expect(m).toMatchObject({ kind: "muted", until: new Date(1765181100_000 + 24 * 3600_000) });

    expect((await deliver(withText("STOP", "919800000001", "wamid.stop")))[0]).toMatchObject({ kind: "opted_out" });
    const after = await loadFounderChannel("w1", "u1");
    expect(decideDelivery({ kind: "reply", text: "hi" }, after!.state, AT)).toEqual({ action: "refuse", reason: "not_opted_in" });
  });
});
