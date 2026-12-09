/**
 * S4 acceptance eval: 20 founder questions against one fixed snapshot. Each answer must contain the snapshot's
 * numbers (formatted as the founder reads them) and no number that isn't in the snapshot or the question.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { answerQuery, inventedNumbers, parseClassification, ruleClassify, type QaData, type QaLinks, type QaPeriod } from "../src/founder-qa";

const read = (f: string) => JSON.parse(readFileSync(new URL(`./fixtures/qa/${f}`, import.meta.url), "utf8"));
const snap = read("snapshot.json");
const questions: { q: string; intent: string; expect: string[] }[] = read("questions.json");

const data: QaData = {
  brandName: snap.brandName,
  currency: snap.currency,
  sales: async (p: QaPeriod) => snap.sales[p],
  orders: async (p: QaPeriod) => snap.orders[p],
  order: async (num) => snap.order[num.replace(/^#/, "")] ?? null,
  stock: async (sku) => {
    const words = (sku ?? "").toLowerCase().split(/\s+/).filter(Boolean);
    const rows = words.length ? snap.stock.rows.filter((r: { name: string; sku: string }) => words.every((w) => `${r.name} ${r.sku}`.toLowerCase().includes(w))) : snap.stock.rows;
    return { ...snap.stock, rows };
  },
  cash: async (p) => snap.cash[p],
  rto: async (p) => snap.rto[p],
  approvals: async () => snap.approvals,
};
const links: QaLinks = { today: "https://app.test/app/brand/b1", approvals: "https://app.test/app/brand/b1", stock: "https://app.test/app/brand/b1/data", money: "https://app.test/app/brand/b1/data", orders: "https://app.test/app/brand/b1/data", settings: "https://app.test/app/brand/b1/settings" };

describe("WhatsApp Q&A eval (20 fixture questions)", () => {
  it("has 20 questions", () => expect(questions).toHaveLength(20));

  for (const f of questions)
    it(`"${f.q}" → ${f.intent}`, async () => {
      const q = ruleClassify(f.q);
      expect(q.intent).toBe(f.intent);
      const a = await answerQuery(q, data, links);
      for (const e of f.expect) expect(a.text).toContain(e);
      // 0 invented numbers: every number in the reply is in the snapshot values this answer used, or in the question.
      expect(inventedNumbers(a.text, a.sources, snap.currency, f.q)).toEqual([]);
    });

  it("the guard catches a number that isn't in the snapshot", () => {
    expect(inventedNumbers("Revenue ₹1,58,901 yesterday", [snap.sales.yesterday], "INR")).toEqual([158901]);
    expect(inventedNumbers("Revenue ₹1,58,900, see https://app.test/x/123", [snap.sales.yesterday], "INR")).toEqual([]);
  });
});

describe("fast-model classification is checked, never trusted blindly", () => {
  it("accepts valid JSON, falls back to rules on junk", () => {
    expect(parseClassification('{"intent":"stock","period":null,"sku":"cold brew","orderNumber":null}', "do we have cold brew")).toMatchObject({ intent: "stock", sku: "cold brew" });
    expect(parseClassification("sure! sales", "sales yesterday")).toMatchObject({ intent: "sales", period: "yesterday" });
    expect(parseClassification('{"intent":"refund_all"}', "orders today")).toMatchObject({ intent: "orders" });
  });
  it("PAUSE only from the exact command, whatever the model says", () => {
    expect(parseClassification('{"intent":"pause"}', "should I pause ads on the 1L?")).toMatchObject({ intent: "other" });
    expect(parseClassification('{"intent":"help"}', "pause all")).toMatchObject({ intent: "pause" });
    expect(ruleClassify("resume")).toEqual({ intent: "pause", resume: true });
    expect(ruleClassify("why did margin drop vs last week and what should I do")).toMatchObject({ intent: "sales" });
    expect(ruleClassify("which creative should I scale")).toMatchObject({ intent: "other" });
  });
});
