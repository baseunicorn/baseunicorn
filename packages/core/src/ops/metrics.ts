/**
 * Ops maths, pure (no database) so every number can be checked against a hand-calculated fixture.
 * All money is integer minor units in the brand's currency.
 *
 * Contribution margin per order (definitions in docs/DECISIONS.md, Phase 4):
 *   net revenue = total − tax − refunds (ex-tax share); 0 when the order came back (RTO) or was cancelled
 *   CM1 = net revenue − COGS (units × unit cost; 0 on RTO/cancel because the goods come back)
 *   CM2 = CM1 − shipping (forward, + reverse on RTO) − packaging − payment fees (prepaid % / COD fee on delivery)
 *   CM3 = CM2 − marketing (the day's ad spend shared equally across that day's orders)
 */
import { z } from "zod";

export const OpsAssumptions = z.object({
  /** Forward shipping per order when the shipment's own cost is unknown. */
  shippingPerOrderMinor: z.number().int().nonnegative().default(0),
  /** Extra reverse shipping when an order is returned to origin (RTO), when the shipment's cost is unknown. */
  rtoReturnShippingMinor: z.number().int().nonnegative().default(0),
  packagingPerOrderMinor: z.number().int().nonnegative().default(0),
  /** Payment gateway fee on prepaid orders, in basis points of the order total (200 = 2%). */
  paymentFeeBps: z.number().int().nonnegative().default(200),
  /** Courier COD remittance fee per delivered COD order. */
  codFeeMinor: z.number().int().nonnegative().default(0),
  /** COGS as basis points of the line price when a variant has no unit cost; null = count 0 and report it. */
  defaultCogsBps: z.number().int().nonnegative().nullable().default(null),
  /** Raise inventory.low_cover below this many days of cover. */
  lowCoverDays: z.number().positive().default(14),
  /** Sales velocity window. */
  velocityDays: z.number().int().positive().default(28),
  /** orders.rto_spike: last 7 days ≥ ratio × the 28 days before, and at least this many closed shipments. */
  rtoSpikeRatio: z.number().positive().default(1.5),
  rtoMinShipments: z.number().int().positive().default(20),
  /** payout.mismatch when |expected − paid| exceeds this. */
  payoutGapToleranceMinor: z.number().int().nonnegative().default(100),
  adSpikeRatio: z.number().positive().default(1.5),
  /** W10 flags a SKU × channel whose CM2 is below this share of its net revenue (1000 = 10%). */
  marginFloorBps: z.number().int().default(1000),
  roasDropRatio: z.number().positive().default(0.7),
});
export type OpsAssumptions = z.infer<typeof OpsAssumptions>;

/** Reads `brand.profile.ops`; anything missing or invalid falls back to the default. */
export function opsAssumptions(profile: unknown): OpsAssumptions {
  const raw = (profile && typeof profile === "object" ? (profile as Record<string, unknown>).ops : undefined) ?? {};
  const parsed = OpsAssumptions.safeParse(raw);
  if (parsed.success) return parsed.data;
  const ok = Object.fromEntries(Object.entries(raw as Record<string, unknown>).filter(([k, v]) => OpsAssumptions.shape[k as keyof OpsAssumptions]?.safeParse(v).success));
  return OpsAssumptions.parse(ok);
}

export type MarginOrder = {
  status: string;
  paymentMethod: "prepaid" | "cod";
  totalMinor: number;
  taxMinor: number;
  refundedMinor: number;
  lines: { quantity: number; priceMinor: number; unitCostMinor: number | null }[];
  shipments: { costMinor: number | null; rto: boolean }[];
};

export type Margin = {
  rto: boolean;
  cancelled: boolean;
  netRevenue: number;
  cogs: number;
  cm1: number;
  shipping: number;
  packaging: number;
  paymentFee: number;
  cm2: number;
  marketing: number;
  cm3: number;
  missingCostLines: number;
};

/** COGS of one line: its unit cost, else the default COGS % of its price, else null (missing). */
export const lineCogs = (l: { quantity: number; priceMinor: number; unitCostMinor: number | null }, a: Pick<OpsAssumptions, "defaultCogsBps">): number | null =>
  l.unitCostMinor != null ? l.quantity * l.unitCostMinor : a.defaultCogsBps != null ? Math.round((l.quantity * l.priceMinor * a.defaultCogsBps) / 10_000) : null;

export function orderMargin(o: MarginOrder, a: OpsAssumptions, marketingMinor = 0): Margin {
  const cancelled = o.status === "cancelled";
  const rto = o.shipments.some((s) => s.rto);
  const exTax = o.totalMinor - o.taxMinor;
  const refundExTax = o.totalMinor > 0 ? Math.round((o.refundedMinor * exTax) / o.totalMinor) : 0;
  const netRevenue = cancelled || rto ? 0 : Math.max(0, exTax - refundExTax);

  let missingCostLines = 0;
  let cogs = 0;
  if (!cancelled && !rto)
    for (const l of o.lines) {
      const c = lineCogs(l, a);
      if (c == null) missingCostLines++;
      else cogs += c;
    }
  const cm1 = netRevenue - cogs;

  // A cancelled order that never shipped costs nothing more; one that shipped still paid the courier.
  const shipped = o.shipments.length > 0;
  const known = o.shipments.filter((s) => s.costMinor != null);
  const shipping = known.length
    ? known.reduce((s, x) => s + (x.costMinor ?? 0), 0)
    : cancelled && !shipped
      ? 0
      : a.shippingPerOrderMinor + (rto ? a.rtoReturnShippingMinor : 0);
  const packaging = cancelled && !shipped ? 0 : a.packagingPerOrderMinor;
  const paymentFee = cancelled ? 0 : o.paymentMethod === "prepaid" ? Math.round((o.totalMinor * a.paymentFeeBps) / 10_000) : rto ? 0 : a.codFeeMinor;
  const cm2 = cm1 - shipping - packaging - paymentFee;
  const marketing = cancelled ? 0 : marketingMinor;
  return { rto, cancelled, netRevenue, cogs, cm1, shipping, packaging, paymentFee, cm2, marketing, cm3: cm2 - marketing, missingCostLines };
}

/** Shares each day's ad spend equally across that day's non-cancelled orders. Days with spend and no orders stay unallocated. */
export function allocateMarketing(spendByDay: Map<string, number>, orderDays: { id: string; day: string; cancelled: boolean }[]) {
  const counts = new Map<string, number>();
  for (const o of orderDays) if (!o.cancelled) counts.set(o.day, (counts.get(o.day) ?? 0) + 1);
  const out = new Map<string, number>();
  const given = new Map<string, number>();
  for (const o of orderDays) {
    const n = counts.get(o.day) ?? 0;
    const spend = spendByDay.get(o.day) ?? 0;
    if (o.cancelled || !n || !spend) {
      out.set(o.id, 0);
      continue;
    }
    // Integer split that adds back up exactly: the last order of the day takes the remainder.
    const each = Math.floor(spend / n);
    const done = (given.get(o.day) ?? 0) + 1;
    given.set(o.day, done);
    out.set(o.id, done === n ? spend - each * (n - 1) : each);
  }
  return out;
}

/** RTO % over closed shipments (delivered or returned to origin). Null when there are none. */
export function rtoPct(shipments: { status: string; rto: boolean }[]): number | null {
  const closed = shipments.filter((s) => s.rto || s.status === "delivered");
  if (!closed.length) return null;
  return round1((100 * closed.filter((s) => s.rto).length) / closed.length);
}

export const salesVelocity = (units: number, days: number) => (days > 0 ? units / days : 0);

/** Days the stock on hand lasts at the current velocity. Null when nothing is selling. */
export const daysOfCover = (available: number, velocityPerDay: number) => (velocityPerDay > 0 ? round1(Math.max(0, available) / velocityPerDay) : null);

/** Expected payout = Σ(order total − refunds) − fees. Gap > 0 means the provider paid less than expected. */
export function payoutGap(p: { amountMinor: number; feesMinor: number; orderRefs: string[] }, orders: Map<string, { totalMinor: number; refundedMinor: number }>) {
  let expected = -p.feesMinor;
  const missing: string[] = [];
  for (const ref of p.orderRefs) {
    const o = orders.get(ref);
    if (!o) missing.push(ref);
    else expected += o.totalMinor - o.refundedMinor;
  }
  return { expectedMinor: expected, paidMinor: p.amountMinor, gapMinor: expected - p.amountMinor, missingOrders: missing };
}

export const round1 = (n: number) => Math.round(n * 10) / 10;
export const round2 = (n: number) => Math.round(n * 100) / 100;
