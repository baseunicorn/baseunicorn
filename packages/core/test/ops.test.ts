/** Ops maths against hand-calculated fixtures (every expected number is worked out in the comment beside it). */
import { describe, expect, it } from "vitest";
import { allocateMarketing, dayRange, dayStart, daysOfCover, localDay, opsAssumptions, orderMargin, payoutGap, rtoPct, salesVelocity } from "../src/ops";

const a = opsAssumptions({ ops: { shippingPerOrderMinor: 6000, rtoReturnShippingMinor: 5000, packagingPerOrderMinor: 1500, paymentFeeBps: 200, codFeeMinor: 3000 } });

describe("contribution margin per order", () => {
  it("prepaid, delivered, no known shipping cost", () => {
    // ₹1,199 incl. 18% GST (₹182.90). Net 1016.10; COGS 400 → CM1 616.10.
    // CM2 = 616.10 − 60 ship − 15 pack − 23.98 fee (2% of 1199) = 517.12; CM3 = 517.12 − 100 ads = 417.12
    const m = orderMargin({ status: "closed", paymentMethod: "prepaid", totalMinor: 119900, taxMinor: 18290, refundedMinor: 0, lines: [{ quantity: 1, priceMinor: 119900, unitCostMinor: 40000 }], shipments: [] }, a, 10000);
    expect(m).toMatchObject({ netRevenue: 101610, cogs: 40000, cm1: 61610, shipping: 6000, packaging: 1500, paymentFee: 2398, cm2: 51712, marketing: 10000, cm3: 41712, rto: false });
  });

  it("COD returned to origin: no revenue, goods back, both legs of shipping lost", () => {
    // CM2 = 0 − (60 + 50) − 15 − 0 (no COD fee on RTO) = −125; CM3 = −125 − 100 = −225
    const m = orderMargin({ status: "closed", paymentMethod: "cod", totalMinor: 89900, taxMinor: 13714, refundedMinor: 0, lines: [{ quantity: 1, priceMinor: 89900, unitCostMinor: 30000 }], shipments: [{ costMinor: null, rto: true }] }, a, 10000);
    expect(m).toMatchObject({ rto: true, netRevenue: 0, cogs: 0, cm1: 0, shipping: 11000, paymentFee: 0, cm2: -12500, cm3: -22500 });
  });

  it("COD delivered with a partial refund and a known courier cost", () => {
    // ex-tax 2000 − 305.08 = 1694.92; refund ex-tax = 500 × 1694.92/2000 = 423.73 → net 1271.19
    // COGS 2 × 300 = 600 → CM1 671.19; CM2 = 671.19 − 80 courier − 15 − 30 COD fee = 546.19
    const m = orderMargin({ status: "closed", paymentMethod: "cod", totalMinor: 200000, taxMinor: 30508, refundedMinor: 50000, lines: [{ quantity: 2, priceMinor: 100000, unitCostMinor: 30000 }], shipments: [{ costMinor: 8000, rto: false }] }, a);
    expect(m).toMatchObject({ netRevenue: 127119, cogs: 60000, cm1: 67119, shipping: 8000, paymentFee: 3000, cm2: 54619, cm3: 54619 });
  });

  it("cancelled before shipping costs nothing; missing unit costs are counted, or use the default COGS %", () => {
    expect(orderMargin({ status: "cancelled", paymentMethod: "prepaid", totalMinor: 50000, taxMinor: 0, refundedMinor: 50000, lines: [{ quantity: 1, priceMinor: 50000, unitCostMinor: 10000 }], shipments: [] }, a, 999)).toMatchObject({ cm1: 0, cm2: 0, cm3: 0 });
    const noCost = { status: "closed", paymentMethod: "cod" as const, totalMinor: 50000, taxMinor: 0, refundedMinor: 0, lines: [{ quantity: 2, priceMinor: 25000, unitCostMinor: null }], shipments: [] };
    expect(orderMargin(noCost, a)).toMatchObject({ cogs: 0, missingCostLines: 1 });
    expect(orderMargin(noCost, opsAssumptions({ ops: { defaultCogsBps: 3000 } }))).toMatchObject({ cogs: 15000, missingCostLines: 0 }); // 30% of 500
  });

  it("bad profile values fall back to defaults", () => {
    expect(opsAssumptions({ ops: { paymentFeeBps: "lots", lowCoverDays: 21 } })).toMatchObject({ paymentFeeBps: 200, lowCoverDays: 21 });
    expect(opsAssumptions(null).lowCoverDays).toBe(14);
  });
});

describe("other metrics", () => {
  it("allocates a day's ad spend across its orders and adds back up exactly", () => {
    const m = allocateMarketing(new Map([["2026-12-01", 10001]]), [
      { id: "a", day: "2026-12-01", cancelled: false },
      { id: "b", day: "2026-12-01", cancelled: true },
      { id: "c", day: "2026-12-01", cancelled: false },
      { id: "d", day: "2026-12-01", cancelled: false },
      { id: "e", day: "2026-12-02", cancelled: false },
    ]);
    expect([m.get("a"), m.get("b"), m.get("c"), m.get("d"), m.get("e")]).toEqual([3333, 0, 3333, 3335, 0]);
  });

  it("RTO %, velocity, days of cover, payout gap", () => {
    expect(rtoPct([{ status: "delivered", rto: false }, { status: "delivered", rto: false }, { status: "rto", rto: true }, { status: "in_transit", rto: false }])).toBe(33.3);
    expect(rtoPct([{ status: "in_transit", rto: false }])).toBeNull();
    expect(salesVelocity(56, 28)).toBe(2);
    expect(daysOfCover(100, 2)).toBe(50);
    expect(daysOfCover(-3, 2)).toBe(0);
    expect(daysOfCover(10, 0)).toBeNull();
    // expected = (1000 + 500 − 100 refund) − 30 fees = 1370; paid 1300 → gap 70
    const orders = new Map([["1", { totalMinor: 100000, refundedMinor: 0 }], ["2", { totalMinor: 50000, refundedMinor: 10000 }]]);
    expect(payoutGap({ amountMinor: 130000, feesMinor: 3000, orderRefs: ["1", "2", "9"] }, orders)).toEqual({ expectedMinor: 137000, paidMinor: 130000, gapMinor: 7000, missingOrders: ["9"] });
  });

  it("local days in the brand's timezone", () => {
    expect(localDay(new Date("2026-12-03T20:00:00Z"), "Asia/Kolkata")).toBe("2026-12-04"); // 01:30 IST
    expect(dayStart("2026-12-04", "Asia/Kolkata").toISOString()).toBe("2026-12-03T18:30:00.000Z");
    expect(dayStart("2026-03-08", "America/New_York").toISOString()).toBe("2026-03-08T05:00:00.000Z"); // DST starts later that day
    expect(dayRange("2026-12-04", 7, "UTC")).toEqual({ from: new Date("2026-11-28T00:00:00Z"), to: new Date("2026-12-05T00:00:00Z") });
  });
});
