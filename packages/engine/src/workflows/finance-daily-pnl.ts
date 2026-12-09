/** W10 daily true P&L: writes yesterday's (final) and today's (partial) snapshot, then reads them back. */
import { db } from "@baseunicorn/core/db";
import { addDays, localDay, snapshotDay } from "@baseunicorn/core/ops";
import { BREAKDOWN_FORMULA_VERSION } from "@baseunicorn/core/workflows/finance-daily-pnl/compute";
import type { WorkflowSteps } from "./runner";

export const financeDailyPnl: WorkflowSteps = {
  async snapshot(ctx) {
    const brand = await db().brand.findUniqueOrThrow({ where: { id: ctx.run.brandId }, select: { timezone: true } });
    const today = localDay(ctx.now, brand.timezone);
    const periods = [addDays(today, -1), today];
    for (const p of periods) await snapshotDay(ctx.run.brandId, p);
    // Verify: the rows are there and carry this formula version.
    const back = await db().kpiSnapshot.findMany({ where: { brandId: ctx.run.brandId, period: { in: periods } }, select: { period: true, data: true } });
    const ok = periods.every((p) => (back.find((b) => b.period === p)?.data as { breakdown?: { formulaVersion?: string } } | undefined)?.breakdown?.formulaVersion === BREAKDOWN_FORMULA_VERSION);
    if (!ok) throw new Error("Snapshot read-back did not match what was written");
    const rows = back.map((b) => ({ period: b.period, skuChannelRows: ((b.data as { breakdown?: { rows?: unknown[] } }).breakdown?.rows ?? []).length }));
    await ctx.recordOutcome({ kind: "snapshot_written", valueMinor: null, currency: null, status: "verified", method: "read back after write", evidence: { periods } });
    return { periods, formulaVersion: BREAKDOWN_FORMULA_VERSION, rows };
  },
};
