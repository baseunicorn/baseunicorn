/**
 * W10 daily true P&L: CM1/CM2/CM3 per SKU × channel for one day, each with a status (IDEA law 6).
 * Pure: the caller passes each order's margin (ops/metrics.ts orderMargin) and its lines; this splits order-level
 * amounts across lines and groups them. Integer minor units throughout; every split adds back to the order exactly,
 * so the rows sum to the brand's P&L (except ad spend on days with no orders, which no SKU can carry).
 */
import { metricStatus, type DataStatus, type InputKind, type MetricInput } from "../../provenance";
import { lineCogs, type Margin, type OpsAssumptions } from "../../ops/metrics";

export const BREAKDOWN_FORMULA_VERSION = "pnl-breakdown.v1";

/** How one line's unit cost was known (ops/data.ts tallies the same five). */
export type CostKnown = "verified" | "estimated" | "defaulted" | "missing" | "conflict";

export type BreakdownOrder = {
  id: string;
  channel: string;
  margin: Margin;
  /** True when no shipment carried a real cost, so shipping is the per-order setting. */
  shippingAssumed: boolean;
  lines: { sku: string; quantity: number; priceMinor: number; discountMinor: number; unitCostMinor: number | null; cost: CostKnown }[];
};

/** Where the order-level settings came from (set in Settings = verified, else a default = estimate). */
export type BreakdownSettings = { shipping: InputKind; packaging: InputKind; paymentFee: InputKind; adSpend: InputKind };

export type BreakdownRow = {
  sku: string;
  channel: string;
  orders: number;
  units: number;
  revenueMinor: number;
  cogsMinor: number;
  cm1Minor: number;
  shippingMinor: number;
  packagingMinor: number;
  paymentFeeMinor: number;
  cm2Minor: number;
  marketingMinor: number;
  cm3Minor: number;
  /** CM2 as basis points of revenue; null without revenue. */
  cm2Bps: number | null;
  status: { cm1: DataStatus; cm2: DataStatus; cm3: DataStatus };
  /** Inputs that aren't verified, by key (e.g. "unit_cost", "shipping"). */
  weak: string[];
  belowFloor: boolean;
};

/** Splits `total` across `weights` so the parts add back exactly (largest remainder). All-zero weights split evenly. */
export function splitByWeight(total: number, weights: number[]): number[] {
  if (!weights.length) return [];
  const w = weights.some((x) => x > 0) ? weights.map((x) => Math.max(0, x)) : weights.map(() => 1);
  const sum = w.reduce((s, x) => s + x, 0);
  const sign = total < 0 ? -1 : 1;
  const abs = Math.abs(total);
  const raw = w.map((x) => (abs * x) / sum);
  const parts = raw.map(Math.floor);
  let left = abs - parts.reduce((s, x) => s + x, 0);
  const order = raw.map((r, i) => ({ i, frac: r - Math.floor(r) })).sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (const { i } of order) {
    if (left <= 0) break;
    parts[i]++;
    left--;
  }
  return parts.map((p) => sign * p);
}

const COST_INPUT: Record<CostKnown, InputKind> = {
  verified: "actual_manual_verified",
  estimated: "estimated_profile_default",
  defaulted: "estimated_profile_default",
  missing: "missing",
  conflict: "conflicting",
};

type Acc = Omit<BreakdownRow, "cm2Bps" | "status" | "weak" | "belowFloor"> & { orderIds: Set<string>; costInputs: Set<CostKnown>; shippingAssumed: boolean };

export function pnlBreakdown(orders: BreakdownOrder[], settings: BreakdownSettings, a: Pick<OpsAssumptions, "defaultCogsBps" | "marginFloorBps">): BreakdownRow[] {
  const rows = new Map<string, Acc>();
  for (const o of orders) {
    if (!o.lines.length) continue;
    const m = o.margin;
    const weights = o.lines.map((l) => l.quantity * l.priceMinor - l.discountMinor);
    const rev = splitByWeight(m.netRevenue, weights);
    const ship = splitByWeight(m.shipping, weights);
    const pack = splitByWeight(m.packaging, weights);
    const fee = splitByWeight(m.paymentFee, weights);
    const mkt = splitByWeight(m.marketing, weights);
    o.lines.forEach((l, i) => {
      const key = `${o.channel}\u0000${l.sku}`;
      const r: Acc = rows.get(key) ?? { sku: l.sku, channel: o.channel, orders: 0, units: 0, revenueMinor: 0, cogsMinor: 0, cm1Minor: 0, shippingMinor: 0, packagingMinor: 0, paymentFeeMinor: 0, cm2Minor: 0, marketingMinor: 0, cm3Minor: 0, orderIds: new Set(), costInputs: new Set(), shippingAssumed: false };
      // Cancelled and RTO orders earn nothing and carry no COGS, exactly as orderMargin counts them; a cancelled
      // order that already shipped still carries its shipping and packaging, so it stays in the rows.
      const sold = !m.rto && !m.cancelled;
      const cogs = sold ? lineCogs(l, a) ?? 0 : 0;
      const cm1 = rev[i] - cogs;
      const cm2 = cm1 - ship[i] - pack[i] - fee[i];
      if (!m.cancelled) {
        r.orderIds.add(o.id);
        r.units += l.quantity;
      }
      r.revenueMinor += rev[i];
      r.cogsMinor += cogs;
      r.cm1Minor += cm1;
      r.shippingMinor += ship[i];
      r.packagingMinor += pack[i];
      r.paymentFeeMinor += fee[i];
      r.cm2Minor += cm2;
      r.marketingMinor += mkt[i];
      r.cm3Minor += cm2 - mkt[i];
      if (sold) r.costInputs.add(l.cost);
      if (o.shippingAssumed) r.shippingAssumed = true;
      rows.set(key, r);
    });
  }
  return [...rows.values()]
    .map(({ orderIds, costInputs, shippingAssumed, ...r }) => {
      const cost: MetricInput[] = [...costInputs].map((c) => ({ key: "unit_cost", kind: COST_INPUT[c] }));
      const cm2In: MetricInput[] = [...cost, ...(shippingAssumed ? [{ key: "shipping", kind: settings.shipping }] : []), { key: "packaging", kind: settings.packaging }, { key: "payment_fee", kind: settings.paymentFee }];
      const cm3In: MetricInput[] = [...cm2In, { key: "ad_spend", kind: settings.adSpend }];
      const st = (inputs: MetricInput[]) => (inputs.length ? metricStatus(inputs, { freshForMs: null, now: new Date(0) }) : "verified");
      const status = { cm1: st(cost), cm2: st(cm2In), cm3: st(cm3In) };
      const cm2Bps = r.revenueMinor > 0 ? Math.round((r.cm2Minor * 10_000) / r.revenueMinor) : null;
      const weak = [...new Set(cm3In.filter((i) => i.kind !== "actual_manual_verified" && i.kind !== "actual_provider_value").map((i) => i.key))];
      return { ...r, orders: orderIds.size, cm2Bps, status, weak, belowFloor: status.cm2 !== "missing" && status.cm2 !== "conflict" && (cm2Bps == null ? r.cm2Minor < 0 : cm2Bps < a.marginFloorBps) };
    })
    .sort((x, y) => y.revenueMinor - x.revenueMinor || x.sku.localeCompare(y.sku) || x.channel.localeCompare(y.channel));
}
