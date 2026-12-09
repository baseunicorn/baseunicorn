/**
 * Ops metrics from the normalised operating data (ARCHITECTURE §7.3). Every query filters by brandId.
 * Tools return aggregates or single orders, never customer lists (§13).
 */
import type { Prisma } from "@prisma/client";
import { loadCostBook, unitCostFrom, type CostBook } from "../costs";
import type { BrandDataPolicy } from "../data-policy";
import { db } from "../db";
import { metric, type InputKind, type MetricInput, type MetricValue } from "../provenance";
import { BREAKDOWN_FORMULA_VERSION, pnlBreakdown, type BreakdownOrder, type CostKnown } from "../workflows/finance-daily-pnl/compute";
import { loadDataPolicy } from "../reconcile";
import { allocateMarketing, daysOfCover, opsAssumptions, orderMargin, payoutGap, round1, round2, rtoPct, salesVelocity, type Margin, type OpsAssumptions } from "./metrics";
import { addDays, dayRange, localDay } from "./time";

export type BrandRef = { id: string; timezone: string; currency: string; profile: unknown };

export async function loadBrand(brandId: string): Promise<BrandRef> {
  const b = await db().brand.findUniqueOrThrow({ where: { id: brandId }, select: { id: true, timezone: true, currency: true, profile: true } });
  return b;
}

const orderInclude = {
  lines: { select: { quantity: true, priceMinor: true, discountMinor: true, sku: true, title: true, variantId: true, variant: { select: { costMinor: true, sku: true } } } },
  shipments: { select: { costMinor: true, rto: true, status: true, courier: true } },
} satisfies Prisma.OrderInclude;
type LoadedOrder = Prisma.OrderGetPayload<{ include: typeof orderInclude }>;

async function ordersIn(brandId: string, from: Date, to: Date, where: Prisma.OrderWhereInput = {}) {
  return db().order.findMany({ where: { brandId, placedAt: { gte: from, lt: to }, ...where }, include: orderInclude, orderBy: { placedAt: "asc" } });
}

async function adSpendByDay(brandId: string, fromDay: string, toDayExcl: string) {
  const rows = await db().adSpendDaily.groupBy({ by: ["date"], where: { brandId, date: { gte: new Date(fromDay), lt: new Date(toDayExcl) } }, _sum: { spendMinor: true, revenueMinor: true, purchases: true } });
  return new Map(rows.map((r) => [r.date.toISOString().slice(0, 10), r._sum.spendMinor ?? 0]));
}

/** Unit cost per line at the order date: cost book vs the store's cost field, decided by the brand's policy (core/costs.ts). */
const lineCost = (o: LoadedOrder, l: LoadedOrder["lines"][number], book: CostBook, policy: BrandDataPolicy) =>
  unitCostFrom(book, l.sku || l.variant?.sku, o.placedAt, l.variant?.costMinor ?? null, policy);

const toMarginOrder = (o: LoadedOrder, book: CostBook, policy: BrandDataPolicy) => ({
  status: o.status,
  paymentMethod: o.paymentMethod,
  totalMinor: o.totalMinor,
  taxMinor: o.taxMinor,
  refundedMinor: o.refundedMinor,
  lines: o.lines.map((l) => ({ quantity: l.quantity, priceMinor: l.priceMinor, unitCostMinor: lineCost(o, l, book, policy).unitCostMinor })),
  shipments: o.shipments,
});

/** Margins for every order placed in [from, to), with that period's ad spend allocated per day. */
async function marginsFor(brand: BrandRef, from: Date, to: Date, a: OpsAssumptions, where?: Prisma.OrderWhereInput) {
  const [orders, book, policy] = await Promise.all([ordersIn(brand.id, from, to, where), loadCostBook(brand.id), loadDataPolicy(brand.id)]);
  const days = orders.map((o) => ({ id: o.id, day: localDay(o.placedAt, brand.timezone), cancelled: o.status === "cancelled" }));
  const spend = await adSpendByDay(brand.id, localDay(from, brand.timezone), addDays(localDay(new Date(to.getTime() - 1), brand.timezone), 1));
  const alloc = allocateMarketing(spend, days);
  const conflictLines = orders.filter((o) => o.status !== "cancelled").reduce((n, o) => n + o.lines.filter((l) => lineCost(o, l, book, policy).conflict).length, 0);
  // How each line's unit cost was known, for the metric's inputs (IDEA law 6: never hide an estimate in a clean number).
  const cost = { verified: 0, estimated: 0, defaulted: 0, missing: 0, conflict: 0 };
  for (const o of orders) {
    if (o.status === "cancelled") continue;
    for (const l of o.lines) {
      const c = lineCost(o, l, book, policy);
      if (c.conflict) cost.conflict++;
      else if (c.unitCostMinor == null) cost[a.defaultCogsBps != null ? "defaulted" : "missing"]++;
      else if (c.confidence === "estimated") cost.estimated++;
      else cost.verified++;
    }
  }
  const assumedShipping = orders.filter((o) => o.status !== "cancelled" && !o.shipments.some((s) => s.costMinor != null)).length;
  return { orders, spend, conflictLines, cost, assumedShipping, book, policy, margins: new Map(orders.map((o) => [o.id, orderMargin(toMarginOrder(o, book, policy), a, alloc.get(o.id) ?? 0)])) };
}

const SUM_KEYS = ["netRevenue", "cogs", "cm1", "shipping", "packaging", "paymentFee", "cm2", "marketing", "cm3", "missingCostLines"] as const;
function sumMargins(ms: Iterable<Margin>) {
  const t = Object.fromEntries(SUM_KEYS.map((k) => [k, 0])) as Record<(typeof SUM_KEYS)[number], number>;
  for (const m of ms) for (const k of SUM_KEYS) t[k] += m[k];
  return t;
}

/** P&L for [from, to): orders, revenue, CM1–CM3, ad spend (all of it, including days with no orders), RTO %. */
export async function pnl(brandId: string, from: Date, to: Date) {
  const brand = await loadBrand(brandId);
  const a = opsAssumptions(brand.profile);
  const { orders, spend, margins, conflictLines, cost, assumedShipping } = await marginsFor(brand, from, to, a);
  const live = orders.filter((o) => o.status !== "cancelled");
  const t = sumMargins(margins.values());
  const adSpend = [...spend.values()].reduce((s, x) => s + x, 0);
  const unallocated = adSpend - t.marketing;
  const grossSales = live.reduce((s, o) => s + o.totalMinor, 0);
  const cod = live.filter((o) => o.paymentMethod === "cod").length;
  const cm3 = t.cm3 - unallocated;
  const metrics = await pnlMetrics(brand, { orders: live.length, netRevenue: t.netRevenue, cm1: t.cm1, cm2: t.cm2, cm3, adSpend }, { cost, assumedShipping, adDays: spend.size, sources: [...new Set(orders.map((o) => o.source))] });
  return {
    currency: brand.currency,
    from: from.toISOString(),
    to: to.toISOString(),
    orders: live.length,
    cancelled: orders.length - live.length,
    units: live.reduce((s, o) => s + o.lines.reduce((u, l) => u + l.quantity, 0), 0),
    grossSalesMinor: grossSales,
    aovMinor: live.length ? Math.round(grossSales / live.length) : 0,
    codSharePct: live.length ? round1((100 * cod) / live.length) : null,
    netRevenueMinor: t.netRevenue,
    cogsMinor: t.cogs,
    cm1Minor: t.cm1,
    shippingMinor: t.shipping,
    packagingMinor: t.packaging,
    paymentFeesMinor: t.paymentFee,
    cm2Minor: t.cm2,
    adSpendMinor: adSpend,
    cm3Minor: cm3,
    roas: adSpend ? round2(t.netRevenue / adSpend) : null,
    rtoPct: rtoPct(orders.flatMap((o) => o.shipments)),
    rtoOrders: [...margins.values()].filter((m) => m.rto).length,
    missingCostLines: t.missingCostLines,
    costConflictLines: conflictLines,
    /** The same numbers with status, inputs and formula version (core/provenance.ts). */
    metrics,
    notes: [
      ...(t.missingCostLines ? [`${t.missingCostLines} order line(s) have no unit cost, so COGS is understated. Add them on the Costs page (or in Shopify).`] : []),
      ...(conflictLines ? [`${conflictLines} order line(s) use a cost where your cost book and Shopify disagree (conflict). COGS uses your cost book until you resolve it; see Tasks.`] : []),
    ],
  };
}

/** Bump when a margin formula in ops/metrics.ts changes, so stored snapshots say which maths made them. */
export const OPS_FORMULA_VERSION = "ops-margin.v1";
/** Provider data older than this (last successful sync) makes a metric stale. */
export const OPS_FRESH_MS = 26 * 60 * 60_000;

type CostTally = { verified: number; estimated: number; defaulted: number; missing: number; conflict: number };

/** Inputs behind each P&L number, and the numbers as MetricValues. Settings the founder never set count as estimates. */
async function pnlMetrics(
  brand: BrandRef,
  v: { orders: number; netRevenue: number; cm1: number; cm2: number; cm3: number; adSpend: number },
  f: { cost: CostTally; assumedShipping: number; adDays: number; sources: string[] },
): Promise<Record<"orders" | "revenue" | "cm1" | "cm2" | "cm3" | "ad_spend", MetricValue>> {
  const now = new Date();
  const integrations = f.sources.length ? await db().integration.findMany({ where: { brandId: brand.id, key: { in: f.sources } }, select: { key: true, lastSyncAt: true } }) : [];
  const set = (k: string) => {
    const ops = brand.profile && typeof brand.profile === "object" ? (brand.profile as Record<string, unknown>).ops : undefined;
    return Boolean(ops && typeof ops === "object" && k in (ops as object));
  };
  const orders: MetricInput[] = f.sources.length
    ? f.sources.map((s) => ({ key: "orders", kind: "actual_provider_value", source: s, asOf: integrations.find((i) => i.key === s)?.lastSyncAt ?? undefined }))
    : [{ key: "orders", kind: "actual_provider_value", note: "no orders in this period" }];
  const c = f.cost;
  const costLines = c.verified + c.estimated + c.defaulted + c.missing + c.conflict;
  const unitCost: MetricInput[] = !costLines
    ? []
    : [
        ...(c.conflict ? [{ key: "unit_cost", kind: "conflicting" as const, note: `${c.conflict} line(s): cost book and Shopify disagree` }] : []),
        ...(c.missing ? [{ key: "unit_cost", kind: "missing" as const, note: `${c.missing} line(s) have no unit cost` }] : []),
        ...(c.defaulted ? [{ key: "unit_cost", kind: "estimated_profile_default" as const, note: `${c.defaulted} line(s) use the default COGS %` }] : []),
        ...(c.estimated ? [{ key: "unit_cost", kind: "estimated_profile_default" as const, source: "manual", note: `${c.estimated} line(s) use a cost marked as an estimate` }] : []),
        ...(c.verified ? [{ key: "unit_cost", kind: "actual_manual_verified" as const, note: `${c.verified} line(s) with a known cost` }] : []),
      ];
  const setting = (key: string, label: string): MetricInput =>
    set(key) ? { key, kind: "actual_manual_verified", source: "manual", note: `${label} from Settings` } : { key, kind: "estimated_profile_default", note: `${label}: default, not set in Settings` };
  const shipping: MetricInput[] = f.assumedShipping
    ? [{ ...setting("shippingPerOrderMinor", "shipping per order"), note: `${f.assumedShipping} order(s) use the per-order shipping assumption` }]
    : [];
  const cm2Extra = [...shipping, setting("packagingPerOrderMinor", "packaging per order"), setting("paymentFeeBps", "payment fee %")];
  const ad: MetricInput[] = f.adDays ? [{ key: "ad_spend", kind: "actual_provider_value", source: "ads" }] : [{ key: "ad_spend", kind: "missing", note: "no ad spend recorded for this period" }];
  const o = { formulaVersion: OPS_FORMULA_VERSION, asOf: now, freshForMs: OPS_FRESH_MS };
  const m = { ...o, currency: brand.currency };
  return {
    orders: metric("orders", v.orders, orders, o),
    revenue: metric("revenue", v.netRevenue, orders, m),
    cm1: metric("cm1", v.cm1, [...orders, ...unitCost], m),
    cm2: metric("cm2", v.cm2, [...orders, ...unitCost, ...cm2Extra], m),
    cm3: metric("cm3", v.cm3, [...orders, ...unitCost, ...cm2Extra, ...ad], m),
    ad_spend: metric("ad_spend", v.adSpend, ad, m),
  };
}

/** Revenue, units and orders grouped by day, SKU or channel. */
export async function sales(brandId: string, from: Date, to: Date, groupBy: "day" | "sku" | "channel") {
  const brand = await loadBrand(brandId);
  const orders = (await ordersIn(brandId, from, to)).filter((o) => o.status !== "cancelled");
  const groups = new Map<string, { key: string; orders: Set<string>; units: number; revenueMinor: number }>();
  const add = (key: string, orderId: string, units: number, revenue: number) => {
    const g = groups.get(key) ?? { key, orders: new Set(), units: 0, revenueMinor: 0 };
    g.orders.add(orderId);
    g.units += units;
    g.revenueMinor += revenue;
    groups.set(key, g);
  };
  for (const o of orders) {
    if (groupBy === "sku") for (const l of o.lines) add(l.sku || l.variant?.sku || l.title || "unknown", o.id, l.quantity, l.quantity * l.priceMinor - l.discountMinor);
    else add(groupBy === "day" ? localDay(o.placedAt, brand.timezone) : o.channel, o.id, o.lines.reduce((u, l) => u + l.quantity, 0), o.totalMinor - o.taxMinor);
  }
  const rows = [...groups.values()].map((g) => ({ [groupBy]: g.key, orders: g.orders.size, units: g.units, revenueMinor: g.revenueMinor }));
  if (groupBy === "day") rows.sort((x, y) => String(x.day).localeCompare(String(y.day)));
  else rows.sort((x, y) => y.revenueMinor - x.revenueMinor);
  return { currency: brand.currency, groupBy, revenueIs: groupBy === "sku" ? "line price after line discounts, ex shipping" : "order total ex tax", rows };
}

/** Stock on hand, sales velocity and days of cover per variant. */
export async function inventory(brandId: string, now = new Date(), opts: { lowOnly?: boolean; sku?: string } = {}) {
  const brand = await loadBrand(brandId);
  const a = opsAssumptions(brand.profile);
  const since = new Date(now.getTime() - a.velocityDays * 86_400_000);
  const [variants, book, policy] = await Promise.all([
    db().variant.findMany({
      where: { brandId, ...(opts.sku ? { sku: opts.sku } : {}), product: { status: { not: "archived" } } },
      include: { inventory: { select: { available: true } }, product: { select: { title: true } } },
    }),
    loadCostBook(brandId),
    loadDataPolicy(brandId),
  ]);
  const sold = await db().orderLine.groupBy({
    by: ["variantId"],
    where: { brandId, variantId: { not: null }, order: { placedAt: { gte: since, lt: now }, status: { not: "cancelled" } } },
    _sum: { quantity: true },
  });
  const units = new Map(sold.map((s) => [s.variantId, s._sum.quantity ?? 0]));
  const rows = variants
    .filter((v) => v.inventory.length) // untracked variants have no levels
    .map((v) => {
      const available = v.inventory.reduce((s, l) => s + l.available, 0);
      const velocity = salesVelocity(units.get(v.id) ?? 0, a.velocityDays);
      const cover = daysOfCover(available, velocity);
      return {
        variantId: v.id,
        sku: v.sku,
        name: v.title && v.title !== "Default Title" ? `${v.product.title} — ${v.title}` : v.product.title,
        available,
        unitsSold: units.get(v.id) ?? 0,
        velocityPerDay: round2(velocity),
        daysOfCover: cover,
        low: cover != null && cover < a.lowCoverDays,
        unitCostMinor: unitCostFrom(book, v.sku, now, v.costMinor, policy).unitCostMinor,
      };
    })
    .filter((r) => !opts.lowOnly || r.low)
    .sort((x, y) => (x.daysOfCover ?? Infinity) - (y.daysOfCover ?? Infinity));
  return { windowDays: a.velocityDays, lowCoverDays: a.lowCoverDays, rows };
}

/** Orders with payment method, RTO and CM1–CM3. Up to 50 per call; no customer details. */
export async function orders(brandId: string, f: { from: Date; to: Date; status?: string; paymentMethod?: "prepaid" | "cod"; rto?: boolean; number?: string; limit?: number }) {
  const brand = await loadBrand(brandId);
  const a = opsAssumptions(brand.profile);
  const where: Prisma.OrderWhereInput = {
    ...(f.status ? { status: f.status } : {}),
    ...(f.paymentMethod ? { paymentMethod: f.paymentMethod } : {}),
    ...(f.rto != null ? (f.rto ? { shipments: { some: { rto: true } } } : { shipments: { none: { rto: true } } }) : {}),
    ...(f.number ? { number: f.number } : {}),
  };
  const { orders: list, margins } = await marginsFor(brand, f.from, f.to, a, where);
  const limit = Math.min(f.limit ?? 20, 50);
  const recent = list.slice(-limit).reverse();
  return {
    currency: brand.currency,
    total: list.length,
    shown: recent.length,
    orders: recent.map((o) => {
      const m = margins.get(o.id)!;
      return {
        number: o.number,
        placedAt: o.placedAt.toISOString(),
        status: o.status,
        financialStatus: o.financialStatus,
        fulfillmentStatus: o.fulfillmentStatus,
        paymentMethod: o.paymentMethod,
        channel: o.channel,
        postcode: o.postcode,
        totalMinor: o.totalMinor,
        refundedMinor: o.refundedMinor,
        items: o.lines.map((l) => `${l.quantity} × ${l.sku || l.title}`).join(", "),
        courier: o.shipments[0]?.courier || null,
        rto: m.rto,
        cm1Minor: m.cm1,
        cm2Minor: m.cm2,
        cm3Minor: m.cm3,
      };
    }),
  };
}

/** Payouts with their expected amount and gap (where payout data exists). */
export async function payoutGaps(brandId: string, from: Date, to: Date) {
  const payouts = await db().payout.findMany({ where: { brandId, settledAt: { gte: from, lt: to } }, orderBy: { settledAt: "asc" } });
  const refs = [...new Set(payouts.flatMap((p) => (p.orderRefs as string[]) ?? []))];
  const os = await db().order.findMany({ where: { brandId, externalId: { in: refs } }, select: { externalId: true, totalMinor: true, refundedMinor: true } });
  const byExt = new Map(os.map((o) => [o.externalId, o]));
  return payouts.map((p) => ({ id: p.id, externalId: p.externalId, provider: p.provider, settledAt: p.settledAt.toISOString(), ...payoutGap({ amountMinor: p.amountMinor, feesMinor: p.feesMinor, orderRefs: (p.orderRefs as string[]) ?? [] }, byExt) }));
}

const costKnown = (c: ReturnType<typeof unitCostFrom>, a: OpsAssumptions): CostKnown =>
  c.conflict ? "conflict" : c.unitCostMinor == null ? (a.defaultCogsBps != null ? "defaulted" : "missing") : c.confidence === "estimated" ? "estimated" : "verified";

/** W10: CM1–CM3 per SKU × channel for [from, to), each row with a status (workflows/finance-daily-pnl). */
export async function pnlBySkuChannel(brandId: string, from: Date, to: Date) {
  const brand = await loadBrand(brandId);
  const a = opsAssumptions(brand.profile);
  const { orders, margins, spend, book, policy } = await marginsFor(brand, from, to, a);
  const ops = brand.profile && typeof brand.profile === "object" ? ((brand.profile as Record<string, unknown>).ops as Record<string, unknown> | undefined) : undefined;
  const setting = (k: string): InputKind => (ops && typeof ops === "object" && k in ops ? "actual_manual_verified" : "estimated_profile_default");
  const input: BreakdownOrder[] = orders.map((o) => ({
    id: o.id,
    channel: o.channel,
    margin: margins.get(o.id)!,
    shippingAssumed: !o.shipments.some((s) => s.costMinor != null),
    lines: o.lines.map((l) => {
      const c = lineCost(o, l, book, policy);
      return { sku: l.sku || l.variant?.sku || l.title || "unknown", quantity: l.quantity, priceMinor: l.priceMinor, discountMinor: l.discountMinor, unitCostMinor: c.unitCostMinor, cost: costKnown(c, a) };
    }),
  }));
  const settings = { shipping: setting("shippingPerOrderMinor"), packaging: setting("packagingPerOrderMinor"), paymentFee: setting("paymentFeeBps"), adSpend: (spend.size ? "actual_provider_value" : "missing") as InputKind };
  return { currency: brand.currency, formulaVersion: BREAKDOWN_FORMULA_VERSION, marginFloorBps: a.marginFloorBps, rows: pnlBreakdown(input, settings, a) };
}

/** Writes the KPI snapshot for one local day (period "YYYY-MM-DD"). Idempotent. */
export async function snapshotDay(brandId: string, day: string) {
  const brand = await loadBrand(brandId);
  const { from, to } = dayRange(day, 1, brand.timezone);
  const p = await pnl(brandId, from, to);
  const b = await pnlBySkuChannel(brandId, from, to);
  const data = {
    source: "ops",
    currency: p.currency,
    revenue: p.netRevenueMinor,
    gross_sales: p.grossSalesMinor,
    orders: p.orders,
    units: p.units,
    aov: p.aovMinor,
    cm1: p.cm1Minor,
    cm2: p.cm2Minor,
    cm3: p.cm3Minor,
    ad_spend: p.adSpendMinor,
    roas: p.roas,
    rto_pct: p.rtoPct,
    cod_share_pct: p.codSharePct,
    /** Status, inputs and formula version per number (read back with currentStatus for staleness). */
    metrics: JSON.parse(JSON.stringify(p.metrics)) as Prisma.InputJsonValue,
    /** W10: one row per SKU × channel with CM1–CM3 and a status each. */
    breakdown: { formulaVersion: b.formulaVersion, marginFloorBps: b.marginFloorBps, rows: b.rows } as unknown as Prisma.InputJsonValue,
  };
  await db().kpiSnapshot.upsert({ where: { brandId_period: { brandId, period: day } }, update: { data }, create: { brandId, period: day, data } });
  return { period: day, ...data };
}

export type DerivedEvent = { type: string; source: "ops"; payload: Record<string, unknown>; dedupeKey: string; occurredAt: Date };

/**
 * Built-in derived events (ARCHITECTURE §6.4), computed from the normalised data after each sync.
 * Each has a dedupe key, so running this after every sync (webhook-driven or polled) raises each fact once.
 */
export async function deriveEvents(brandId: string, now = new Date()): Promise<DerivedEvent[]> {
  const brand = await loadBrand(brandId);
  const a = opsAssumptions(brand.profile);
  const today = localDay(now, brand.timezone);
  const out: DerivedEvent[] = [];
  const ev = (type: string, key: string, payload: Record<string, unknown>) => out.push({ type, source: "ops", payload, dedupeKey: `${type}:${key}`, occurredAt: now });

  // inventory.low_cover — once per variant per local day
  for (const r of (await inventory(brandId, now, { lowOnly: true })).rows)
    ev("inventory.low_cover", `${r.variantId}:${today}`, { variant: r.sku || r.name, sku: r.sku, variant_id: r.variantId, name: r.name, days_cover: r.daysOfCover, available: r.available, velocity_per_day: r.velocityPerDay, threshold_days: a.lowCoverDays });

  // orders.rto_spike — last 7 days vs the 28 before (by order date)
  const recent = dayRange(today, 7, brand.timezone);
  const before = dayRange(addDays(today, -7), 28, brand.timezone);
  const ships = async (from: Date, to: Date) =>
    db().shipment.findMany({ where: { brandId, order: { placedAt: { gte: from, lt: to } } }, select: { status: true, rto: true, courier: true, order: { select: { postcode: true } } } });
  const [r7, r28] = await Promise.all([ships(recent.from, recent.to), ships(before.from, before.to)]);
  const p7 = rtoPct(r7);
  const p28 = rtoPct(r28);
  const closed7 = r7.filter((s) => s.rto || s.status === "delivered").length;
  if (p7 != null && p28 != null && closed7 >= a.rtoMinShipments && p7 >= p28 * a.rtoSpikeRatio && p7 - p28 >= 2) {
    const top = (pick: (s: (typeof r7)[number]) => string) => {
      const c = new Map<string, number>();
      for (const s of r7) if (s.rto && pick(s)) c.set(pick(s), (c.get(pick(s)) ?? 0) + 1);
      return [...c.entries()].sort((x, y) => y[1] - x[1])[0]?.[0] ?? null;
    };
    ev("orders.rto_spike", today, { rto_pct: p7, avg_pct: p28, closed_shipments: closed7, courier: top((s) => s.courier), pincode: top((s) => s.order.postcode) });
  }

  // order.ndr_raised — a courier reported a failed delivery attempt (orders from the last 14 days), once per shipment
  for (const s of await db().shipment.findMany({ where: { brandId, ndrReason: { not: null }, rto: false, status: "failed", order: { placedAt: { gte: new Date(now.getTime() - 14 * 86_400_000) } } }, include: { order: { select: { number: true, paymentMethod: true, postcode: true } } } }))
    ev("order.ndr_raised", s.id, { order: s.order.number, awb: s.awb, courier: s.courier, ndr_reason: s.ndrReason, payment_method: s.order.paymentMethod, pincode: s.order.postcode });

  // payout.mismatch — payouts settled in the last 30 days
  for (const g of await payoutGaps(brandId, new Date(now.getTime() - 30 * 86_400_000), now))
    if (Math.abs(g.gapMinor) > a.payoutGapToleranceMinor) ev("payout.mismatch", g.id, { provider: g.provider, payout_id: g.externalId, gap_minor: g.gapMinor, expected_minor: g.expectedMinor, paid_minor: g.paidMinor, missing_orders: g.missingOrders.length });

  // ads.spend_spike / ads.roas_drop — each campaign's latest day vs its 7 days before
  const ads = await db().adSpendDaily.findMany({ where: { brandId, date: { gte: new Date(addDays(today, -9)), lte: new Date(today) } }, orderBy: { date: "asc" } });
  const byCampaign = new Map<string, typeof ads>();
  for (const r of ads) byCampaign.set(`${r.platform}:${r.campaignId}`, [...(byCampaign.get(`${r.platform}:${r.campaignId}`) ?? []), r]);
  for (const rows of byCampaign.values()) {
    const last = rows[rows.length - 1];
    const prior = rows.slice(0, -1).slice(-7);
    if (prior.length < 3) continue;
    const day = last.date.toISOString().slice(0, 10);
    const avgSpend = prior.reduce((s, r) => s + r.spendMinor, 0) / prior.length;
    const base = { platform: last.platform, campaign: last.campaignName || last.campaignId, campaign_id: last.campaignId, date: day };
    if (avgSpend > 0 && last.spendMinor >= avgSpend * a.adSpikeRatio) ev("ads.spend_spike", `${last.platform}:${last.campaignId}:${day}`, { ...base, spend_minor: last.spendMinor, avg_minor: Math.round(avgSpend) });
    const priorSpend = prior.reduce((s, r) => s + r.spendMinor, 0);
    const avgRoas = priorSpend ? prior.reduce((s, r) => s + r.revenueMinor, 0) / priorSpend : 0;
    const roas = last.spendMinor ? last.revenueMinor / last.spendMinor : null;
    if (roas != null && avgRoas > 0 && roas <= avgRoas * a.roasDropRatio) ev("ads.roas_drop", `${last.platform}:${last.campaignId}:${day}`, { ...base, roas: round2(roas), avg_roas: round2(avgRoas), spend_minor: last.spendMinor });
  }

  // ticket.created — tickets opened in the last 24 hours that are still open
  for (const t of await db().ticket.findMany({ where: { brandId, status: "open", openedAt: { gte: new Date(now.getTime() - 86_400_000), lte: now } } }))
    ev("ticket.created", t.id, { ticket: t.id, channel: t.channel, subject: t.subject, order: t.orderId });

  // reviews.negative — new reviews at or below 2 stars in the last 7 days
  for (const r of await db().review.findMany({ where: { brandId, rating: { lte: 2 }, postedAt: { gte: new Date(now.getTime() - 7 * 86_400_000) } } }))
    ev("reviews.negative", r.id, { source: r.source, rating: r.rating, product: r.productId, review_id: r.id });

  return out;
}
