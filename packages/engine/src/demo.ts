/**
 * `pnpm seed:demo`: 90 days of realistic operating data for a demo sports-nutrition brand in India, so every ops
 * metric and every derived event has something to show before a real store is connected.
 * Deterministic (seeded random), dated relative to `now`, source "demo". Re-running replaces the demo brand.
 *
 * Built-in story for the last week: chocolate whey is about to run out, Xpressbees COD orders to two pincodes are
 * coming back (RTO spike), yesterday's prospecting spend doubled, retargeting ROAS fell, one Razorpay payout came
 * in ₹1,240 short, a few COD orders have open NDRs, and a 1-star review landed.
 */
import type { Prisma } from "@prisma/client";
import { db } from "@baseunicorn/core/db";
import { addDays, dayStart, deriveEvents, localDay, snapshotDay } from "@baseunicorn/core/ops";
import { emitDerived } from "./sync";
import { hire } from "./hire";
import { enqueue as queueEnqueue, type EnqueueInput } from "./queue";

export const DEMO_BRAND_ID = "demo_vitalo";
const DEMO_WORKSPACE_ID = "demo_workspace";
const SRC = "demo";
const TZ = "Asia/Kolkata";
const DAYS = 90;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PRODUCTS = [
  { sku: "WPI-1KG-CHOC", product: "Whey Isolate 1kg", variant: "Chocolate", price: 249900, cost: 115000, stock: 40, weight: 0.28 },
  { sku: "WPI-1KG-VAN", product: "Whey Isolate 1kg", variant: "Vanilla", price: 249900, cost: 115000, stock: 420, weight: 0.18 },
  { sku: "CRE-250", product: "Creatine Monohydrate 250g", variant: "Default Title", price: 89900, cost: 31000, stock: 600, weight: 0.2 },
  { sku: "EAA-300", product: "EAA 300g", variant: "Watermelon", price: 129900, cost: 52000, stock: 350, weight: 0.12 },
  { sku: "MV-60", product: "Daily Multivitamin 60 tabs", variant: "Default Title", price: 59900, cost: 16000, stock: 900, weight: 0.14 },
  { sku: "SHK-700", product: "Steel Shaker 700ml", variant: "Default Title", price: 39900, cost: 9500, stock: 250, weight: 0.08 },
];
export const DEMO_SUPPLIER = {
  name: "Example Nutrition Pvt Ltd (demo)",
  type: "contract_manufacturer",
  status: "approved" as const,
  moq: "200 units per flavour, case pack 12",
  leadTime: "21 days from PO",
  notes: "Makes every powder SKU (whey, creatine, EAA). Unit prices match the catalogue cost. Shelf life 18 months; channels accept ≥ 12 months remaining. 50% advance, 50% on dispatch.",
};
const PLACES = [
  { city: "Bengaluru", region: "KA", postcode: "560034", w: 0.18 },
  { city: "Mumbai", region: "MH", postcode: "400053", w: 0.15 },
  { city: "Delhi", region: "DL", postcode: "110017", w: 0.14 },
  { city: "Pune", region: "MH", postcode: "411014", w: 0.1 },
  { city: "Hyderabad", region: "TG", postcode: "500081", w: 0.1 },
  { city: "Chennai", region: "TN", postcode: "600040", w: 0.08 },
  { city: "Jaipur", region: "RJ", postcode: "302017", w: 0.07 },
  { city: "Lucknow", region: "UP", postcode: "226010", w: 0.07 },
  { city: "Patna", region: "BR", postcode: "800001", w: 0.06 },
  { city: "Guwahati", region: "AS", postcode: "781005", w: 0.05 },
];
const SPIKE_PINCODES = new Set(["800001", "226010"]);
const COURIERS = [
  { name: "Delhivery", w: 0.55 },
  { name: "Xpressbees", w: 0.3 },
  { name: "Ekart", w: 0.15 },
];
const CAMPAIGNS = [
  { platform: "meta", id: "meta-prospecting-whey", name: "Prospecting – Whey", spend: 900000, roas: 1.8 },
  { platform: "meta", id: "meta-retargeting", name: "Retargeting – 30d visitors", spend: 300000, roas: 4.5 },
  { platform: "google", id: "google-search-brand", name: "Search – Brand", spend: 250000, roas: 6 },
];
const ASSUMPTIONS = { shippingPerOrderMinor: 6200, rtoReturnShippingMinor: 5500, packagingPerOrderMinor: 1800, paymentFeeBps: 200, codFeeMinor: 3500, lowCoverDays: 14 };
const FORWARD = 6200;
const REVERSE = 5500;

const pick = <T extends { w: number }>(r: () => number, xs: T[]) => {
  let x = r() * xs.reduce((s, i) => s + i.w, 0);
  for (const i of xs) if ((x -= i.w) <= 0) return i;
  return xs[xs.length - 1];
};
const J = (v: unknown) => v as Prisma.InputJsonValue;
const chunks = <T>(xs: T[], n = 1000) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));

export const DEMO_TABLES = ["orderLine", "shipment", "return", "order", "customer", "inventoryLevel", "variant", "product", "payout", "adSpendDaily", "review", "ticket"] as const;

/**
 * Without `brandId`: (re)creates the shared demo brand `demo_vitalo` in `demo_workspace`.
 * With `brandId`: fills that existing brand with demo data (replacing earlier demo rows, never touching store rows).
 */
export async function seedDemo(opts: { now?: Date; ownerEmail?: string; brandId?: string; enqueue?: (j: EnqueueInput) => Promise<unknown>; hireAgents?: boolean } = {}) {
  const now = opts.now ?? new Date();
  const r = rng(20261204);
  const today = localDay(now, TZ);

  let brand;
  if (opts.brandId) {
    const existing = await db().brand.findUniqueOrThrow({ where: { id: opts.brandId } });
    for (const t of DEMO_TABLES) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (db() as any)[t].deleteMany({ where: { brandId: existing.id, source: SRC } });
    }
    await db().kpiSnapshot.deleteMany({ where: { brandId: existing.id } });
    const profile = { ...((existing.profile ?? {}) as Record<string, unknown>), ops: ASSUMPTIONS, demo: true };
    brand = await db().brand.update({ where: { id: existing.id }, data: { currency: "INR", timezone: TZ, status: "active", profile: J(profile), approvalThresholdMinor: existing.approvalThresholdMinor || 2_500_000 } });
  } else {
    await db().brand.deleteMany({ where: { id: DEMO_BRAND_ID } });
    await db().workspace.upsert({ where: { id: DEMO_WORKSPACE_ID }, create: { id: DEMO_WORKSPACE_ID, name: "Demo workspace", plan: "starter" }, update: { plan: "starter" } });
    if (opts.ownerEmail) {
      const user = await db().user.upsert({ where: { email: opts.ownerEmail.toLowerCase() }, create: { email: opts.ownerEmail.toLowerCase() }, update: {} });
      await db().membership.upsert({ where: { workspaceId_userId: { workspaceId: DEMO_WORKSPACE_ID, userId: user.id } }, create: { workspaceId: DEMO_WORKSPACE_ID, userId: user.id, role: "owner" }, update: { role: "owner" } });
    }
    brand = await db().brand.create({
      data: { id: DEMO_BRAND_ID, workspaceId: DEMO_WORKSPACE_ID, name: "Vitalo (demo)", country: "IN", category: "supplements", currency: "INR", timezone: TZ, channels: ["d2c"], status: "active", approvalThresholdMinor: 2_500_000, profile: { ops: ASSUMPTIONS, demo: true } },
    });
  }
  const b = brand.id;
  const pre = b === DEMO_BRAND_ID ? "demo" : `demo_${b}`;

  // The contract manufacturer behind the catalogue, so a reorder can be drafted to someone real in the demo.
  await db().supplier.deleteMany({ where: { brandId: b, name: DEMO_SUPPLIER.name } });
  await db().supplier.create({ data: { brandId: b, ...DEMO_SUPPLIER } });

  // Catalogue and stock
  const variants: { id: string; sku: string; price: number; weight: number }[] = [];
  const productIds = new Map<string, string>();
  for (const p of PRODUCTS) {
    let productId = productIds.get(p.product);
    if (!productId) {
      productId = (await db().product.create({ data: { brandId: b, source: SRC, externalId: `demo-product-${productIds.size + 1}`, title: p.product, status: "active", vendor: "Vitalo", productType: "Nutrition" } })).id;
      productIds.set(p.product, productId);
    }
    const v = await db().variant.create({ data: { brandId: b, source: SRC, externalId: `demo-variant-${p.sku}`, productId, sku: p.sku, title: p.variant, priceMinor: p.price, costMinor: p.cost } });
    await db().inventoryLevel.create({ data: { brandId: b, source: SRC, externalId: `demo-inv-${p.sku}:bengaluru`, variantId: v.id, location: "Bengaluru warehouse", available: p.stock, at: now } });
    variants.push({ id: v.id, sku: p.sku, price: p.price, weight: p.weight });
  }

  // Customers
  const customers = Array.from({ length: 2600 }, (_, i) => {
    const place = pick(r, PLACES);
    return { id: `${pre}_c${i}`, brandId: b, source: SRC, externalId: `demo-customer-${i}`, city: place.city, region: place.region, country: "IN", postcode: place.postcode, firstSeenAt: new Date(dayStart(addDays(today, -DAYS - 30), TZ).getTime() + r() * (DAYS + 30) * 86_400_000) };
  });

  // Orders
  const orders: Prisma.OrderCreateManyInput[] = [];
  const lines: Prisma.OrderLineCreateManyInput[] = [];
  const shipments: Prisma.ShipmentCreateManyInput[] = [];
  const returns: Prisma.ReturnCreateManyInput[] = [];
  const prepaidByDay = new Map<string, { externalId: string; total: number; refunded: number }[]>();
  let n = 0;
  for (let d = DAYS - 1; d >= 0; d--) {
    const day = addDays(today, -d);
    const start = dayStart(day, TZ).getTime();
    const dow = new Date(`${day}T12:00:00Z`).getUTCDay();
    const base = 30 + (15 * (DAYS - d)) / DAYS;
    const count = d === 0 ? Math.round(base * 0.4) : Math.round(base * (dow === 0 || dow === 6 ? 1.15 : 1) * (0.8 + r() * 0.4));
    for (let k = 0; k < count; k++) {
      n++;
      const id = `${pre}_o${n}`;
      const externalId = `demo-order-${n}`;
      const placedAt = new Date(start + (8 + r() * 15.9) * 3_600_000);
      if (placedAt > now) continue;
      const cust = customers[Math.floor(r() * (r() < 0.25 ? 400 : customers.length))];
      const cod = r() < 0.42;
      const items = r() < 0.7 ? 1 : r() < 0.83 ? 2 : 3;
      const chosen = new Map<string, number>();
      for (let i = 0; i < items; i++) {
        const v = pick(r, variants.map((x) => ({ ...x, w: x.weight })));
        chosen.set(v.id, (chosen.get(v.id) ?? 0) + (r() < 0.9 ? 1 : 2));
      }
      let subtotal = 0;
      let discount = 0;
      const coupon = r() < 0.2;
      let li = 0;
      for (const [variantId, qty] of chosen) {
        const v = variants.find((x) => x.id === variantId)!;
        const gross = v.price * qty;
        const disc = coupon ? Math.round(gross * 0.1) : 0;
        subtotal += gross - disc;
        discount += disc;
        lines.push({ brandId: b, source: SRC, externalId: `${externalId}-l${++li}`, orderId: id, variantId, sku: v.sku, title: v.sku, quantity: qty, priceMinor: v.price, discountMinor: disc });
      }
      const shippingCharged = subtotal < 99900 ? 7900 : 0;
      const total = subtotal + shippingCharged;
      const tax = Math.round((total * 18) / 118);
      const age = d;
      const cancelled = r() < 0.03;
      const courier = pick(r, COURIERS).name;
      // RTO: COD ~20%, prepaid ~2%; in the last week Xpressbees COD comes back far more often, worst to two pincodes.
      const recent = age <= 7;
      const codRto = !recent ? 0.2 : courier !== "Xpressbees" ? 0.24 : SPIKE_PINCODES.has(cust.postcode) ? 0.9 : 0.6;
      const rto = !cancelled && age >= 3 && r() < (cod ? codRto : 0.02);
      const ndr = !cancelled && !rto && cod && age >= 2 && age <= 5 && r() < 0.12;
      const delivered = !cancelled && !rto && !ndr && age >= 3;
      const refunded = delivered && !cod && r() < 0.02 ? total : 0;
      const status = cancelled ? "cancelled" : age >= 8 ? "closed" : "open";
      orders.push({
        id, brandId: b, source: SRC, externalId, number: `#${10000 + n}`, status, financialStatus: cancelled ? "refunded" : refunded ? "refunded" : cod && !delivered ? "pending" : "paid",
        fulfillmentStatus: cancelled ? "unfulfilled" : age === 0 ? "unfulfilled" : "fulfilled", paymentMethod: cod ? "cod" : "prepaid", currency: "INR",
        subtotalMinor: subtotal, totalMinor: total, discountMinor: discount, shippingMinor: shippingCharged, taxMinor: tax, refundedMinor: cancelled && !cod ? total : refunded,
        channel: "online_store", customerId: cust.id, postcode: cust.postcode, tags: rto ? ["RTO"] : [], placedAt, cancelledAt: cancelled ? new Date(placedAt.getTime() + 3_600_000) : null,
      });
      if (!cancelled && age >= 1) {
        const shipped = new Date(placedAt.getTime() + 20 * 3_600_000);
        shipments.push({
          brandId: b, source: SRC, externalId: `${externalId}-s1`, orderId: id, courier, awb: `${courier.slice(0, 2).toUpperCase()}${100000000 + n}`,
          status: rto ? "rto" : ndr ? "failed" : delivered ? "delivered" : "in_transit", ndrReason: ndr ? (r() < 0.5 ? "customer_not_available" : "address_incomplete") : null,
          rto, costMinor: FORWARD + (rto ? REVERSE : 0), shippedAt: shipped, deliveredAt: delivered ? new Date(shipped.getTime() + (2 + r() * 3) * 86_400_000) : null,
        });
      }
      if (refunded) returns.push({ brandId: b, source: SRC, externalId: `${externalId}-r1`, orderId: id, amountMinor: refunded, quantity: 1, restocked: 1, reason: "Damaged in transit", returnedAt: new Date(placedAt.getTime() + 6 * 86_400_000) });
      if (!cod && !cancelled) prepaidByDay.set(day, [...(prepaidByDay.get(day) ?? []), { externalId, total, refunded }]);
    }
  }
  for (const c of chunks(customers)) await db().customer.createMany({ data: c });
  for (const c of chunks(orders)) await db().order.createMany({ data: c });
  for (const c of chunks(lines)) await db().orderLine.createMany({ data: c });
  for (const c of chunks(shipments)) await db().shipment.createMany({ data: c });
  if (returns.length) await db().return.createMany({ data: returns });

  // Razorpay settles prepaid orders T+2 at 11:00 IST, 2% fee. One payout 5 days ago came in ₹1,240 short.
  const payouts: Prisma.PayoutCreateManyInput[] = [];
  for (let d = DAYS - 1; d >= 2; d--) {
    const settleDay = addDays(today, -d + 2);
    const settledAt = new Date(dayStart(settleDay, TZ).getTime() + 11 * 3_600_000);
    if (settledAt > now) continue;
    const os = prepaidByDay.get(addDays(today, -d)) ?? [];
    if (!os.length) continue;
    const gross = os.reduce((s, o) => s + o.total - o.refunded, 0);
    const fees = os.reduce((s, o) => s + Math.round((o.total * 200) / 10_000), 0);
    const short = settleDay === addDays(today, -5) ? 124000 : 0;
    payouts.push({ brandId: b, source: SRC, externalId: `demo-payout-${settleDay}`, provider: "razorpay", amountMinor: gross - fees - short, feesMinor: fees, settledAt, orderRefs: J(os.map((o) => o.externalId)) });
  }
  await db().payout.createMany({ data: payouts });

  // Ad spend: steady, then yesterday prospecting doubles and retargeting ROAS falls.
  const ads: Prisma.AdSpendDailyCreateManyInput[] = [];
  for (let d = DAYS; d >= 1; d--) {
    const date = addDays(today, -d);
    for (const c of CAMPAIGNS) {
      const spend = Math.round(c.spend * (0.85 + r() * 0.3) * (d === 1 && c.id === "meta-prospecting-whey" ? 2.1 : 1));
      const roas = c.roas * (0.85 + r() * 0.3) * (d === 1 && c.id === "meta-retargeting" ? 0.4 : 1);
      const revenue = Math.round(spend * roas);
      const clicks = Math.round(spend / (c.platform === "google" ? 1800 : 900));
      ads.push({ brandId: b, source: SRC, externalId: `${c.id}:${date}`, platform: c.platform, campaignId: c.id, campaignName: c.name, date: new Date(date), spendMinor: spend, impressions: clicks * 55, clicks, purchases: Math.max(0, Math.round(revenue / 180000)), revenueMinor: revenue });
    }
  }
  await db().adSpendDaily.createMany({ data: ads });

  // Reviews (one 1-star two days ago) and support tickets
  const reviews: Prisma.ReviewCreateManyInput[] = [];
  const tickets: Prisma.TicketCreateManyInput[] = [];
  const subjects = ["Where is my order?", "Change delivery address", "Tub seal broken", "Invoice with GST number", "Cancel my COD order"];
  for (let d = DAYS - 1; d >= 0; d--) {
    const start = dayStart(addDays(today, -d), TZ).getTime();
    for (let k = 0; k < 2; k++) {
      const x = r();
      const rating = d === 2 && k === 0 ? 1 : x < 0.55 ? 5 : x < 0.85 ? 4 : x < 0.95 ? 3 : 2;
      // Older 2-star reviews exist; only the planted 1-star one falls inside the 7-day window.
      if (d <= 7 && rating <= 2 && !(d === 2 && k === 0)) continue;
      reviews.push({ brandId: b, source: SRC, externalId: `demo-review-${d}-${k}`, rating, body: rating === 1 ? "Tub arrived cracked and half the powder spilled. Want a replacement." : rating >= 4 ? "Mixes well, tastes good." : "Okay, a bit sweet.", productId: variants[0].id, postedAt: new Date(Math.min(now.getTime() - 60_000, start + (10 + r() * 10) * 3_600_000)) });
    }
    for (let k = 0; k < 3; k++) tickets.push({ brandId: b, source: SRC, externalId: `demo-ticket-${d}-${k}`, channel: r() < 0.6 ? "whatsapp" : "email", subject: subjects[Math.floor(r() * subjects.length)], status: d > 2 ? "closed" : "open", openedAt: new Date(Math.min(now.getTime() - 60_000, start + (9 + r() * 12) * 3_600_000)) });
  }
  await db().review.createMany({ data: reviews });
  await db().ticket.createMany({ data: tickets });

  // KPI snapshots for every day, then the derived events a sync would raise today
  for (let d = DAYS - 1; d >= 0; d--) await snapshotDay(b, addDays(today, -d));
  const hired = opts.hireAgents === false ? null : await hire(b, { now });
  const events = await emitDerived(b, await deriveEvents(b, now), opts.enqueue ?? queueEnqueue);

  return { brandId: b, orders: orders.length, customers: customers.length, payouts: payouts.length, adDays: ads.length, reviews: reviews.length, tickets: tickets.length, events: events.map((e) => e.type).sort(), agents: hired?.hired ?? null };
}
