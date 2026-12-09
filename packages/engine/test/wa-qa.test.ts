/**
 * WhatsApp Q&A on real operating data (the seeded demo brand): rules or the fast model classify, core/ops answers,
 * every number in the reply comes from the data, and the smart fallback's reply is dropped if it invents one.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { db } from "@baseunicorn/core/db";
import { inventedNumbers } from "@baseunicorn/core/founder-qa";
import { formatMoney } from "@baseunicorn/core/money";
import { pnl } from "@baseunicorn/core/ops";
import { hasTestDb, resetDb } from "./db";
import { DEMO_BRAND_ID, seedDemo } from "../src/demo";
import { loadSender, type Sender } from "../src/founder-inbound";
import { answerQuestion, opsQaData, periodRange } from "../src/founder-qa";
import { call, ScriptedModel, say } from "../src/model";

const NOW = new Date("2026-12-04T06:30:00Z"); // 12:00 IST, as in demo.test.ts
const SITE = "https://app.test";

describe.skipIf(!hasTestDb)("WhatsApp Q&A on the demo brand", () => {
  let s: Sender;
  beforeAll(async () => {
    await resetDb();
    await db().founderChannel.deleteMany();
    await seedDemo({ now: NOW, enqueue: async () => {}, hireAgents: false });
    const brand = await db().brand.findUniqueOrThrow({ where: { id: DEMO_BRAND_ID } });
    await db().user.upsert({ where: { id: "qa-owner" }, create: { id: "qa-owner", email: "qa-owner@example.com" }, update: {} });
    await db().membership.upsert({ where: { workspaceId_userId: { workspaceId: brand.workspaceId, userId: "qa-owner" } }, create: { workspaceId: brand.workspaceId, userId: "qa-owner", role: "owner" }, update: {} });
    const ch = await db().founderChannel.create({ data: { workspaceId: brand.workspaceId, memberId: "qa-owner", phoneE164: "+919800000009", optedInAt: NOW, verifiedAt: NOW } });
    s = await loadSender(ch.id);
  }, 60_000);

  const ask = (text: string, qa: Parameters<typeof answerQuestion>[4] = { model: null }) => answerQuestion(s, text, NOW, `wa-qa:test`, { siteUrl: SITE, ...qa });

  it("sales yesterday: the numbers are pnl()'s for yesterday, with status chips and a link", async () => {
    const r = await ask("sales yesterday");
    const { from, to } = periodRange("yesterday", NOW, "Asia/Kolkata");
    const p = await pnl(DEMO_BRAND_ID, from, to);
    expect(r.outcome).toBe("qa:sales");
    expect(r.reply).toContain(`${p.orders} orders`);
    expect(r.reply).toContain(formatMoney(p.netRevenueMinor, "INR"));
    expect(r.reply).toContain(`CM2 ${formatMoney(p.cm2Minor, "INR")}`);
    expect(r.reply).toMatch(/\((verified|estimated|stale|missing|conflict)\)/);
    expect(r.reply).toContain(`${SITE}/app/brand/${DEMO_BRAND_ID}`);
  });

  it("each intent answers from the data with no invented numbers", async () => {
    const data = await opsQaData(DEMO_BRAND_ID, NOW);
    const sources = [
      await data.sales("last_7_days"), await data.orders("today"), await data.stock(null), await data.cash("last_30_days"),
      await data.rto("last_30_days"), await data.approvals(), "the last 7 days the last 30 days",
    ];
    for (const q of ["sales this week", "orders today", "what's running low", "payouts last 30 days", "rto last 30 days", "approvals"]) {
      const r = await ask(q);
      expect(r.outcome, q).toMatch(/^qa:(sales|orders|stock|cash|rto|approvals)$/);
      expect(inventedNumbers(r.reply!, sources, "INR", q), `${q}: ${r.reply}`).toEqual([]);
    }
    expect((await ask("what's running low")).reply).toMatch(/1 under \d+ days of cover/);
    expect((await ask("payouts last 30 days")).reply).toContain("Short by ₹1,240");
  });

  it("the fast model classifies (usage recorded); junk falls back to the rules", async () => {
    const before = await db().usageLedger.count({ where: { ref: "wa-qa:test" } });
    const fast = new ScriptedModel([say('{"intent":"rto","period":"last_7_days","sku":null,"orderNumber":null}'), say("no idea")]);
    expect((await ask("how bad are returns lately", { model: fast })).outcome).toBe("qa:rto");
    expect(fast.requests[0]).toMatchObject({ tier: "fast", tools: [] });
    expect((await ask("orders today", { model: fast })).outcome).toBe("qa:orders");
    expect(await db().usageLedger.count({ where: { ref: "wa-qa:test" } })).toBe(before + 2);
  });

  it("open questions: the smart tier may read tools; a reply quoting a number from no tool is never sent", async () => {
    const data = await opsQaData(DEMO_BRAND_ID, NOW);
    const y = await data.sales("yesterday");
    const rev = formatMoney(y.revenueMinor, "INR");
    const good = new ScriptedModel([say('{"intent":"other"}'), call("sales", { period: "yesterday" }), say(`Yesterday's revenue was ${rev} (${y.revenueStatus}).`)]);
    const r = await ask("was yesterday a good day for the brand overall?", { model: good });
    expect(r.outcome).toBe("qa:open");
    expect(r.reply).toContain(rev);
    expect(good.requests[1]).toMatchObject({ tier: "smart" });

    const bad = new ScriptedModel([say('{"intent":"other"}'), call("sales", { period: "yesterday" }), say("Yesterday's revenue was ₹9,99,999 and margin 42%.")]);
    const r2 = await ask("was yesterday a good day for the brand overall?", { model: bad });
    expect(r2.outcome).toBe("qa:link");
    expect(r2.reply).not.toContain("9,99,999");
    expect(r2.reply).toContain(`${SITE}/app/brand/${DEMO_BRAND_ID}`);
  });

  it("no model: open questions get the dashboard link", async () => {
    expect(await ask("which creative should I scale")).toMatchObject({ outcome: "qa:link" });
  });
});
