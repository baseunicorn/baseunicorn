/** Product costs: exact amount parsing, the cost sheet, and landed cost over an effective-dated timeline. */
import { describe, expect, it } from "vitest";
import { activeComponents, landedUnitCost, parseAmount, parseCostCsv, type CostEntry } from "../src/costs";
import { defaultPolicy, mergePolicy } from "../src/data-policy";

const d = (s: string) => new Date(`${s}T00:00:00.000Z`);

describe("parseAmount", () => {
  it("reads major units exactly, without floats", () => {
    expect(parseAmount("412.5", "INR")).toBe(41250);
    expect(parseAmount("₹ 1,234.05", "INR")).toBe(123405);
    expect(parseAmount("0.10", "INR")).toBe(10);
    expect(parseAmount("1200", "JPY")).toBe(1200);
    expect(parseAmount("Rs.99", "INR")).toBe(9900);
  });
  it("refuses what it can't read exactly", () => {
    for (const bad of ["", "-5", "12.345", "abc", "1.2.3", "12,5x"]) expect(parseAmount(bad, "INR")).toBeNull();
    expect(parseAmount("10.5", "JPY")).toBeNull();
  });
});

describe("parseCostCsv", () => {
  it("parses rows with defaults and aliases, and reports bad lines by number", () => {
    const csv = [
      "SKU,Unit cost,Kind,Effective from,Note",
      "WPI-1KG-CHOC,1100,,,\"Mfr quote, Apr\"",
      "WPI-1KG-CHOC,45.50,packaging,2026-04-01,jar + label",
      "",
      "BAD-1,12.345,,,",
      "BAD-2,10,,01/04/2026,",
      "BAD-3,10,freight,,",
    ].join("\n");
    const r = parseCostCsv(csv, "INR");
    expect(r.rows).toEqual([
      { sku: "WPI-1KG-CHOC", kind: "cogs", amountMinor: 110000, currency: "INR", effectiveFrom: d("2000-01-01"), confidence: "verified", note: "Mfr quote, Apr" },
      { sku: "WPI-1KG-CHOC", kind: "packaging", amountMinor: 4550, currency: "INR", effectiveFrom: d("2026-04-01"), confidence: "verified", note: "jar + label" },
    ]);
    expect(r.errors.map((e) => e.line)).toEqual([5, 6, 7]);
  });
  it("needs a header with sku and amount", () => {
    expect(parseCostCsv("WPI,1100\n", "INR").errors[0].message).toMatch(/sku and amount/);
    expect(parseCostCsv("   \n", "INR").errors[0].message).toMatch(/empty/);
  });
});

describe("landed unit cost", () => {
  const e = (kind: CostEntry["kind"], amountMinor: number, from: string, to: string | null = null, confidence: CostEntry["confidence"] = "verified"): CostEntry => ({ kind, amountMinor, effectiveFrom: d(from), effectiveTo: to ? d(to) : null, confidence });
  const book = [e("cogs", 100000, "2000-01-01", "2026-06-01"), e("cogs", 110000, "2026-06-01"), e("packaging", 4500, "2026-04-01", null, "estimated")];

  it("picks the component in force on the date", () => {
    expect(activeComponents(book, d("2026-03-01")).map((x) => x.amountMinor)).toEqual([100000]);
    expect(landedUnitCost(book, d("2026-05-01"), 100000)).toEqual({ unitCostMinor: 104500, source: "cost_book", confidence: "estimated", conflict: null });
    expect(landedUnitCost(book, d("2026-06-01"), null)).toEqual({ unitCostMinor: 114500, source: "cost_book", confidence: "estimated", conflict: null });
  });
  it("store cost is the fallback; nothing = missing", () => {
    expect(landedUnitCost([], d("2026-05-01"), 90000)).toEqual({ unitCostMinor: 90000, source: "store", confidence: "verified", conflict: null });
    expect(landedUnitCost([e("packaging", 500, "2000-01-01")], d("2026-05-01"), 90000)).toEqual({ unitCostMinor: 90500, source: "store", confidence: "verified", conflict: null });
    expect(landedUnitCost([e("packaging", 500, "2000-01-01")], d("2026-05-01"), null)).toEqual({ unitCostMinor: null, source: null, confidence: null, conflict: null });
  });

  it("book and store disagree: default policy flags it and keeps the book's figure", () => {
    const r = landedUnitCost(book, d("2026-05-01"), 90000);
    expect(r).toMatchObject({ unitCostMinor: 104500, source: "cost_book" });
    expect(r.conflict).toMatchObject({ bookMinor: 100000, storeMinor: 90000 });
    expect(r.conflict!.reason).toMatch(/flag/);
  });

  it("a policy that decides settles the disagreement deterministically", () => {
    const shopifyWins = mergePolicy(defaultPolicy(), { unitCost: { master: "shopify", onConflict: "prefer_master" } });
    // Shopify's base + the book's packaging; the book's COGS is ignored, so is its confidence
    expect(landedUnitCost(book, d("2026-05-01"), 90000, shopifyWins)).toEqual({ unitCostMinor: 94500, source: "store", confidence: "estimated", conflict: null });
    expect(landedUnitCost([e("cogs", 100000, "2000-01-01", null, "estimated")], d("2026-05-01"), 90000, shopifyWins)).toEqual({ unitCostMinor: 90000, source: "store", confidence: "verified", conflict: null });
    const bookWins = mergePolicy(defaultPolicy(), { unitCost: { onConflict: "prefer_master" } });
    expect(landedUnitCost(book, d("2026-05-01"), 90000, bookWins)).toEqual({ unitCostMinor: 104500, source: "cost_book", confidence: "estimated", conflict: null });
    // Shopify is master but the rule is flag: still a conflict, book shown
    const shopifyFlag = mergePolicy(defaultPolicy(), { unitCost: { master: "shopify" } });
    expect(landedUnitCost(book, d("2026-05-01"), 90000, shopifyFlag).conflict).not.toBeNull();
  });
});
