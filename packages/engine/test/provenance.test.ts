/** Ops metrics carry status, inputs and formula version; the weakest input decides the status. */
import { beforeEach, describe, expect, it } from "vitest";
import { saveCostComponents } from "@baseunicorn/core/costs";
import { db } from "@baseunicorn/core/db";
import { dayRange, OPS_FORMULA_VERSION, OPS_FRESH_MS, pnl, snapshotDay } from "@baseunicorn/core/ops";
import { currentStatus, MetricValue } from "@baseunicorn/core/provenance";
import { hasTestDb, resetDb } from "./db";
import { DEMO_BRAND_ID, seedDemo } from "../src/demo";

const NOW = new Date("2026-12-04T06:30:00Z");

describe.skipIf(!hasTestDb)("ops metric provenance", () => {
  beforeEach(async () => {
    await resetDb();
    await seedDemo({ now: NOW, enqueue: async () => {}, hireAgents: false });
  }, 30_000);

  it("every P&L number is a valid MetricValue whose value matches the plain figure", async () => {
    const { from, to } = dayRange("2026-12-03", 30, "Asia/Kolkata");
    const p = await pnl(DEMO_BRAND_ID, from, to);
    for (const m of Object.values(p.metrics)) {
      expect(MetricValue.safeParse(m).success).toBe(true);
      expect(m.formulaVersion).toBe(OPS_FORMULA_VERSION);
    }
    expect(p.metrics.revenue.value).toBe(p.netRevenueMinor);
    expect(p.metrics.cm2.value).toBe(p.cm2Minor);
    expect(p.metrics.cm3.value).toBe(p.cm3Minor);
    expect(p.metrics.revenue.status).toBe("verified");
    expect(p.metrics.cm2.inputs.find((i) => i.key === "paymentFeeBps")?.kind).toBe("actual_manual_verified"); // demo brand sets it

    // A brand that never set payment fee or packaging: CM2 is an estimate, not a clean number.
    await db().brand.update({ where: { id: DEMO_BRAND_ID }, data: { profile: {} } });
    const q = await pnl(DEMO_BRAND_ID, from, to);
    expect(q.metrics.revenue.status).toBe("verified");
    expect(q.metrics.cm2.status).toBe("estimated");
    expect(q.metrics.cm2.inputs.find((i) => i.key === "paymentFeeBps")?.kind).toBe("estimated_profile_default");
  });

  it("a SKU with no cost makes CM1 missing-status, a cost-book/Shopify disagreement makes it conflict", async () => {
    const { from, to } = dayRange("2026-12-03", 30, "Asia/Kolkata");
    await db().variant.updateMany({ where: { brandId: DEMO_BRAND_ID, sku: "WPI-1KG-CHOC" }, data: { costMinor: null } });
    expect((await pnl(DEMO_BRAND_ID, from, to)).metrics.cm1.status).toBe("missing");
    await db().variant.updateMany({ where: { brandId: DEMO_BRAND_ID, sku: "WPI-1KG-CHOC" }, data: { costMinor: 50000 } });
    await saveCostComponents(DEMO_BRAND_ID, [{ sku: "WPI-1KG-CHOC", amountMinor: 60000, currency: "INR" }], { source: "manual", createdBy: "test" });
    expect((await pnl(DEMO_BRAND_ID, from, to)).metrics.cm1.status).toBe("conflict");
  });

  it("the daily snapshot stores the metrics, and a stored metric turns stale once its sync is old", async () => {
    const snap = await snapshotDay(DEMO_BRAND_ID, "2026-12-03");
    const revenue = MetricValue.parse((snap.metrics as Record<string, unknown>).revenue);
    expect(currentStatus(revenue, OPS_FRESH_MS, NOW)).toBe("verified");
    const synced = { ...revenue, inputs: revenue.inputs.map((i) => ({ ...i, asOf: NOW })) };
    expect(currentStatus(synced, OPS_FRESH_MS, new Date(NOW.getTime() + OPS_FRESH_MS + 1))).toBe("stale");
  });
});
