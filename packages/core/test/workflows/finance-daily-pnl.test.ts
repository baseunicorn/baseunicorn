import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { OpsAssumptions, orderMargin } from "../../src/ops/metrics";
import { pnlBreakdown, splitByWeight, type BreakdownOrder, type BreakdownSettings } from "../../src/workflows/finance-daily-pnl/compute";

const dir = join(import.meta.dirname, "../../src/workflows/finance-daily-pnl/fixtures");
type Fixture = { assumptions: unknown; settings: BreakdownSettings; orders: (BreakdownOrder & Parameters<typeof orderMargin>[0] & { marketingMinor: number })[]; expected: unknown[] };

describe("W10 daily P&L per SKU × channel", () => {
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".json")))
    it(`matches the hand calculation: ${file}`, () => {
      const f = JSON.parse(readFileSync(join(dir, file), "utf8")) as Fixture;
      const a = OpsAssumptions.parse(f.assumptions);
      const orders = f.orders.map((o) => ({ ...o, shippingAssumed: !o.shipments.some((s) => s.costMinor != null), margin: orderMargin(o, a, o.marketingMinor) }));
      const rows = pnlBreakdown(orders, f.settings, a);
      expect(rows).toEqual(f.expected);
      // The rows add back to the brand's order-level P&L exactly.
      for (const k of ["netRevenue", "cogs", "cm1", "cm2", "cm3"] as const) {
        const total = orders.reduce((s, o) => s + o.margin[k], 0);
        const rk = ({ netRevenue: "revenueMinor", cogs: "cogsMinor", cm1: "cm1Minor", cm2: "cm2Minor", cm3: "cm3Minor" } as const)[k];
        expect(rows.reduce((s, r) => s + r[rk], 0), k).toBe(total);
      }
    });

  it("splits integers so the parts add back exactly", () => {
    expect(splitByWeight(100, [1, 1, 1])).toEqual([34, 33, 33]);
    expect(splitByWeight(-101, [1, 1])).toEqual([-51, -50]);
    expect(splitByWeight(7, [0, 0])).toEqual([4, 3]);
    expect(splitByWeight(2360, [80000, 20000])).toEqual([1888, 472]);
  });
});
