/** W10 dashboard card: yesterday's CM1–CM3 per SKU × channel, each with its status chip. */
import { db } from "@baseunicorn/core/db";
import { localDay } from "@baseunicorn/core/ops";
import type { BreakdownRow } from "@baseunicorn/core/workflows/finance-daily-pnl/compute";
import { DataChip, Empty, money, Table } from "@/components/cockpit/ui";
import type { CardProps } from "./types";

const why = (r: BreakdownRow) => (r.weak.length ? `Not verified: ${r.weak.join(", ").replace(/_/g, " ")}` : "Every input verified");

export async function PnlCard({ brandId, currency, timezone }: CardProps) {
  const day = localDay(new Date(Date.now() - 86_400_000), timezone);
  const snap = await db().kpiSnapshot.findUnique({ where: { brandId_period: { brandId, period: day } } });
  const b = (snap?.data as { breakdown?: { rows: BreakdownRow[]; formulaVersion: string; marginFloorBps: number } } | undefined)?.breakdown;
  if (!b) return <Empty>No SKU × channel numbers for {day} yet. They are written after the next store sync.</Empty>;
  if (!b.rows.length) return <Empty>No orders on {day}.</Empty>;
  return (
    <div>
      <Table head={["SKU", "Channel", "Units", "Revenue", "CM1", "CM2", "CM3"]}>
        {b.rows.slice(0, 15).map((r) => (
          <tr key={`${r.channel}:${r.sku}`} className={r.belowFloor ? "bg-rose-soft/40" : undefined}>
            <td className="font-medium">{r.sku}</td>
            <td>{r.channel.replace(/_/g, " ")}</td>
            <td>{r.units}</td>
            <td>{money(r.revenueMinor, currency)}</td>
            <td><span className="whitespace-nowrap">{money(r.cm1Minor, currency)} <DataChip status={r.status.cm1} why={why(r)} href={`/app/brand/${brandId}/costs`} /></span></td>
            <td>
              <span className="whitespace-nowrap">{money(r.cm2Minor, currency)} <DataChip status={r.status.cm2} why={why(r)} href={`/app/brand/${brandId}/settings`} /></span>
              {r.belowFloor && <span className="label block text-xs text-rose">below {b.marginFloorBps / 100}% floor</span>}
            </td>
            <td><span className="whitespace-nowrap">{money(r.cm3Minor, currency)} <DataChip status={r.status.cm3} why={why(r)} href={`/app/brand/${brandId}/connections`} /></span></td>
          </tr>
        ))}
      </Table>
      <p className="label mt-2 text-xs text-ink/50">{day} · formula {b.formulaVersion}{b.rows.length > 15 ? ` · top 15 of ${b.rows.length} by revenue` : ""}</p>
    </div>
  );
}
