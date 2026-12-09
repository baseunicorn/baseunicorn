/** W10 daily true P&L (docs/WORKFLOWS.md). Foundation: W01, W17 and the Today screen read what it writes. */
import { WorkflowCard } from "../../workflow";

export const card = WorkflowCard.parse({
  key: "finance.daily-pnl",
  id: "W10",
  title: "Daily true P&L",
  gather: ["orders + lines placed in the day (ops/data.ts ordersIn)", "cost book + data policy (costs.ts unitCostFrom)", "ad spend by day", "ops settings (Brand.profile.ops)"],
  compute: ["ops/data.ts pnl (brand totals with provenance)", "workflows/finance-daily-pnl/compute.ts pnlBreakdown (SKU × channel)"],
  decide: { rules: ["CM2 below marginFloorBps of revenue (default 10%) → belowFloor", "a SKU × channel losing money with no revenue → belowFloor"], modelTier: null },
  act: [{ tool: "kpiSnapshot.upsert", risk: "reversible_write" }],
  verify: "snapshot for yesterday and today read back with formula version",
  tell: { message: null, dashboardCard: "pnl" },
  value: { method: "none (foundation for other workflows)", basis: "none" },
  limits: { maxMessagesPerDay: 0, quietHours: false },
  defaults: { mode: "on", autonomy: "auto" },
  foundation: true,
});
