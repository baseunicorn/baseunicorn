import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { acceptTodayLine, briefFacts, fallbackToday, factLines, numbersIn, renderBrief, type BriefFacts } from "../../src/workflows/brief-morning/compose";

const dir = join(import.meta.dirname, "../../src/workflows/brief-morning/fixtures");
const load = (file: string) => {
  const f = JSON.parse(readFileSync(join(dir, file), "utf8"));
  return { f, facts: briefFacts(f.day, f.currency, f.snapshot, { status: f.status, lowStock: f.lowStock, pendingApprovals: f.pendingApprovals }) };
};

/**
 * The eval (LAUNCH_SPRINT S3): every number in the brief must come from the snapshot. Built independently of the
 * renderer, from the raw snapshot values, so a renderer bug that invents or recalculates a number fails here.
 */
function snapshotNumbers(f: BriefFacts): Set<string> {
  const major = (m: number | null) => (m == null ? [] : [String(Math.abs(Math.round(m / 100)))]);
  return new Set([
    String(Number(f.day.slice(8))), // day of month in "9 Dec"
    "2", // the "2" in "CM2"
    ...(f.orders != null ? [String(f.orders)] : []),
    ...major(f.revenueMinor),
    ...major(f.cm2Minor),
    ...major(f.adSpendMinor),
    ...(f.rtoPct != null ? [String(f.rtoPct)] : []),
    ...f.belowFloor.flatMap((r) => major(r.cm2Minor)),
    ...f.belowFloor.flatMap((r) => numbersIn(r.sku)),
    ...f.lowStock.flatMap((s) => [...numbersIn(s.name), ...(s.daysCover != null ? [String(s.daysCover)] : [])]),
    String(f.pendingApprovals),
  ]);
}

const files = readdirSync(dir).filter((x) => x.endsWith(".json"));

describe("W01 morning brief", () => {
  for (const file of files) {
    it(`renders the fixture: ${file}`, () => {
      const { f, facts } = load(file);
      expect(factLines(facts)).toEqual(f.expectedLines);
    });

    it(`eval: no number absent from the snapshot (${file})`, () => {
      const { facts } = load(file);
      const allowed = snapshotNumbers(facts);
      const candidates = [
        "Reorder WPI-1KG-CHOC today: 4.5 days left.", // reuses numbers → kept
        "Approve the 2 waiting items, then push SKU-B ads.", // kept
        "Raise SKU-B's price by 15% to lift CM2 to ₹7,000.", // invented numbers → rejected
        "Revenue was up 23% on last week.", // invented → rejected
        "Line one\nline two", // two lines → rejected
        "",
      ];
      for (const c of candidates) {
        const today = acceptTodayLine(c, facts) ?? fallbackToday(facts);
        const { summary } = renderBrief(facts, today);
        for (const n of numbersIn(summary)) expect(allowed.has(n), `"${n}" in: ${summary}`).toBe(true);
      }
      expect(acceptTodayLine("Raise SKU-B's price by 15% to lift CM2 to ₹7,000.", facts)).toBeNull();
      expect(acceptTodayLine("Today: Reorder WPI-1KG-CHOC, 4.5 days left.", facts)).toBe("Reorder WPI-1KG-CHOC, 4.5 days left.");
    });
  }

  it("says plainly when there is no snapshot, and keeps the summary inside the template limit", () => {
    const facts = briefFacts("2026-12-09", "INR", null, { status: { orders: "missing", revenue: "missing", cm2: "missing", ad_spend: "missing" }, lowStock: [], pendingApprovals: 0 });
    const b = renderBrief(facts, fallbackToday(facts));
    expect(b.lines[0]).toContain("hasn't synced");
    expect(b.summary.length).toBeLessThanOrEqual(900);
  });
});
