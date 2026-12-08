/** Cost book against the database: a clean timeline when costs change, and P&L COGS follows the book. */
import { beforeEach, describe, expect, it } from "vitest";
import { CostError, costOverview, detectCostConflicts, saveCostComponents } from "@baseunicorn/core/costs";
import { defaultPolicy } from "@baseunicorn/core/data-policy";
import { loadDataPolicy, saveDataPolicy } from "@baseunicorn/core/reconcile";
import { db } from "@baseunicorn/core/db";
import { dayRange, pnl } from "@baseunicorn/core/ops";
import { hasTestDb, resetDb } from "./db";
import { DEMO_BRAND_ID, seedDemo } from "../src/demo";

const NOW = new Date("2026-12-04T06:30:00Z");
const SKU = "WPI-1KG-CHOC";
const meta = { source: "manual", createdBy: "test" };

describe.skipIf(!hasTestDb)("cost book", () => {
  beforeEach(async () => {
    await resetDb();
    await seedDemo({ now: NOW, enqueue: async () => {}, hireAgents: false });
  }, 30_000); // seeds 90 days of demo data each time

  it("keeps one timeline per SKU and kind, whatever order changes arrive in", async () => {
    await saveCostComponents(DEMO_BRAND_ID, [{ sku: SKU, amountMinor: 100000, currency: "INR", effectiveFrom: "2026-06-01" }], meta);
    await saveCostComponents(DEMO_BRAND_ID, [{ sku: SKU, amountMinor: 90000, currency: "INR" }], meta); // from the start, arrives later
    await saveCostComponents(DEMO_BRAND_ID, [{ sku: SKU, amountMinor: 120000, currency: "INR", effectiveFrom: "2026-09-01" }], meta);
    await saveCostComponents(DEMO_BRAND_ID, [{ sku: SKU, amountMinor: 105000, currency: "INR", effectiveFrom: "2026-06-01" }], meta); // correction
    const rows = await db().costComponent.findMany({ where: { brandId: DEMO_BRAND_ID, sku: SKU }, orderBy: { effectiveFrom: "asc" } });
    expect(rows.map((r) => [r.amountMinor, r.effectiveFrom.toISOString().slice(0, 10), r.effectiveTo?.toISOString().slice(0, 10) ?? null])).toEqual([
      [90000, "2000-01-01", "2026-06-01"],
      [105000, "2026-06-01", "2026-09-01"],
      [120000, "2026-09-01", null],
    ]);
    const o = await costOverview(DEMO_BRAND_ID, NOW);
    expect(o.rows.find((r) => r.sku === SKU)?.landed).toMatchObject({ unitCostMinor: 120000, source: "cost_book", confidence: "verified" });
  });

  it("refuses another currency", async () => {
    await expect(saveCostComponents(DEMO_BRAND_ID, [{ sku: SKU, amountMinor: 1000, currency: "USD" }], meta)).rejects.toBeInstanceOf(CostError);
  });

  it("P&L COGS uses the cost book on each order's date", async () => {
    const { from, to } = dayRange("2026-12-03", 30, "Asia/Kolkata");
    const before = await pnl(DEMO_BRAND_ID, from, to);
    // Units of the SKU in orders that count for COGS (not cancelled, not returned to origin)
    const lines = await db().orderLine.findMany({ where: { brandId: DEMO_BRAND_ID, sku: SKU, order: { placedAt: { gte: from, lt: to }, status: { not: "cancelled" }, shipments: { none: { rto: true } } } }, select: { quantity: true, variant: { select: { costMinor: true } } } });
    const units = lines.reduce((s, l) => s + l.quantity, 0);
    const storeCost = lines[0].variant!.costMinor!;
    expect(units).toBeGreaterThan(0);

    // A cost that starts after the period changes nothing
    await saveCostComponents(DEMO_BRAND_ID, [{ sku: SKU, amountMinor: storeCost + 50000, currency: "INR", effectiveFrom: "2027-01-01" }], meta);
    expect((await pnl(DEMO_BRAND_ID, from, to)).cogsMinor).toBe(before.cogsMinor);

    // From the start: +₹100 COGS and +₹20 packaging per unit
    await saveCostComponents(DEMO_BRAND_ID, [{ sku: SKU, amountMinor: storeCost + 10000, currency: "INR" }, { sku: SKU, kind: "packaging", amountMinor: 2000, currency: "INR" }], meta);
    const after = await pnl(DEMO_BRAND_ID, from, to);
    expect(after.cogsMinor - before.cogsMinor).toBe(units * 12000);
    expect(after.cm1Minor).toBe(before.cm1Minor - units * 12000);
  });

  it("a brand without a stored policy gets the default; a saved one round-trips", async () => {
    expect(await loadDataPolicy(DEMO_BRAND_ID)).toEqual(defaultPolicy());
    await saveDataPolicy(DEMO_BRAND_ID, { unitCost: { master: "shopify", onConflict: "prefer_master" } });
    expect((await loadDataPolicy(DEMO_BRAND_ID)).unitCost).toEqual({ master: "shopify", writeBack: "none", onConflict: "prefer_master" });
    expect((await db().brand.findUniqueOrThrow({ where: { id: DEMO_BRAND_ID } })).dataPolicy).toMatchObject({ unitCost: { master: "shopify" } });
  });

  it("book vs Shopify cost: one reconciliation task per conflict, never repeated, closed when the policy decides", async () => {
    const v = await db().variant.findFirstOrThrow({ where: { brandId: DEMO_BRAND_ID, sku: SKU } });
    const book = v.costMinor! + 5000;
    await saveCostComponents(DEMO_BRAND_ID, [{ sku: SKU, amountMinor: book, currency: "INR" }], meta);

    expect(await detectCostConflicts(DEMO_BRAND_ID, NOW)).toEqual({ created: 1 });
    expect(await detectCostConflicts(DEMO_BRAND_ID, NOW)).toEqual({ created: 0 }); // same conflict, no repeat
    const tasks = await db().task.findMany({ where: { brandId: DEMO_BRAND_ID, dedupeKey: { startsWith: `conflict:${DEMO_BRAND_ID}:unitCost:` } } });
    expect(tasks).toHaveLength(1);
    expect(tasks[0]).toMatchObject({ origin: "system", status: "todo", agentId: null });
    expect(tasks[0].body).toContain("Your cost book (COGS)");
    expect(tasks[0].body).toContain("Shopify unit cost");
    expect(tasks[0].body).toMatch(/saved \d{4}-\d{2}-\d{2}/);
    expect(tasks[0].body).toMatch(/synced \d{4}-\d{2}-\d{2}/);

    // The value shown is the cost book's, marked conflict; P&L says so
    const row = (await costOverview(DEMO_BRAND_ID, NOW)).rows.find((r) => r.sku === SKU)!;
    expect(row.landed.unitCostMinor).toBe(book);
    expect(row.landed.conflict).toMatchObject({ bookMinor: book, storeMinor: v.costMinor });
    const { from, to } = dayRange("2026-12-03", 30, "Asia/Kolkata");
    const p = await pnl(DEMO_BRAND_ID, from, to);
    expect(p.costConflictLines).toBeGreaterThan(0);
    expect(p.notes.join(" ")).toMatch(/conflict/);

    // Shopify wins by policy: Shopify's figure in margins, no conflict, the open task is closed
    await saveDataPolicy(DEMO_BRAND_ID, { unitCost: { master: "shopify", onConflict: "prefer_master" } });
    const after = (await costOverview(DEMO_BRAND_ID, NOW)).rows.find((r) => r.sku === SKU)!;
    expect(after.landed).toMatchObject({ unitCostMinor: v.costMinor, source: "store", conflict: null });
    expect(await detectCostConflicts(DEMO_BRAND_ID, NOW)).toEqual({ created: 0 });
    expect((await db().task.findUniqueOrThrow({ where: { id: tasks[0].id } })).status).toBe("done");
    expect((await pnl(DEMO_BRAND_ID, from, to)).costConflictLines).toBe(0);
  });

  it("a new disagreement (different values) raises a new task", async () => {
    const v = await db().variant.findFirstOrThrow({ where: { brandId: DEMO_BRAND_ID, sku: SKU } });
    await saveCostComponents(DEMO_BRAND_ID, [{ sku: SKU, amountMinor: v.costMinor! + 100, currency: "INR" }], meta);
    await detectCostConflicts(DEMO_BRAND_ID, NOW);
    await saveCostComponents(DEMO_BRAND_ID, [{ sku: SKU, amountMinor: v.costMinor! + 200, currency: "INR" }], meta);
    expect(await detectCostConflicts(DEMO_BRAND_ID, NOW)).toEqual({ created: 1 });
    const open = await db().task.findMany({ where: { brandId: DEMO_BRAND_ID, status: "todo", dedupeKey: { startsWith: "conflict:" } } });
    expect(open).toHaveLength(1); // the old one is closed as stale
    expect(open[0].body).toContain("₹");
  });
});
