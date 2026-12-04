import { beforeEach, describe, expect, it } from "vitest";
import { CORE_EVENT_TYPES } from "@baseunicorn/core/events";
import { db } from "@baseunicorn/core/db";
import { dayRange, inventory, payoutGaps, pnl, sales } from "@baseunicorn/core/ops";
import { hasTestDb, resetDb } from "./db";
import { DEMO_BRAND_ID, seedDemo } from "../src/demo";

const NOW = new Date("2026-12-04T06:30:00Z"); // 12:00 IST

describe.skipIf(!hasTestDb)("pnpm seed:demo", () => {
  beforeEach(resetDb);

  it("90 days of data that powers every metric and every derived event", async () => {
    const r = await seedDemo({ now: NOW, enqueue: async () => {}, hireAgents: false });
    expect(r.orders).toBeGreaterThan(3000);
    // Every derived event type has a planted cause; the two connector events without a v1 source are the exception
    const derivable = CORE_EVENT_TYPES.filter((t) => t !== "ticket.created");
    expect([...new Set(r.events)].sort()).toEqual([...derivable].sort());

    const { from, to } = dayRange("2026-12-03", 30, "Asia/Kolkata");
    const p = await pnl(DEMO_BRAND_ID, from, to);
    expect(p.orders).toBeGreaterThan(1000);
    expect(p.cm1Minor).toBeGreaterThan(p.cm2Minor);
    expect(p.cm2Minor).toBeGreaterThan(p.cm3Minor);
    expect(p.adSpendMinor).toBeGreaterThan(0);
    expect(p.rtoPct).toBeGreaterThan(5);
    expect(p.codSharePct).toBeGreaterThan(30);
    expect(p.missingCostLines).toBe(0);
    expect((await sales(DEMO_BRAND_ID, from, to, "sku")).rows[0].sku).toBe("WPI-1KG-CHOC");

    const inv = await inventory(DEMO_BRAND_ID, NOW);
    expect(inv.rows[0]).toMatchObject({ sku: "WPI-1KG-CHOC", low: true });
    expect(inv.rows.filter((x) => x.low)).toHaveLength(1);

    const gaps = await payoutGaps(DEMO_BRAND_ID, new Date(NOW.getTime() - 30 * 86_400_000), NOW);
    expect(gaps.filter((g) => g.gapMinor !== 0).map((g) => g.gapMinor)).toEqual([124000]);
    expect(await db().kpiSnapshot.count({ where: { brandId: DEMO_BRAND_ID } })).toBe(90);

    // Re-running replaces the brand rather than doubling it
    const again = await seedDemo({ now: NOW, enqueue: async () => {}, hireAgents: false });
    expect(again.orders).toBe(r.orders);
    expect(await db().order.count({ where: { brandId: DEMO_BRAND_ID } })).toBe(r.orders);
  });
});
