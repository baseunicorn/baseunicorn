import { describe, expect, it } from "vitest";
import { LEAK_DEFAULTS, leakCheck } from "../src/free/leak-check";
import { WaitlistInput } from "../src/schemas";
import { REGISTRY } from "../src/integrations";

const base = { ordersPerMonth: 3000, aovMinor: 79_900, codSharePct: 50, rtoPct: 20, shippingMinor: 7_000, remitDays: 10 };

describe("leak check", () => {
  it("computes the returns cost in paise", () => {
    // 3000 × 50% = 1500 COD; × 20% = 300 RTO; × (₹70 + ₹70) = ₹42,000
    const r = leakCheck(base);
    expect(r.codOrders).toBe(1500);
    expect(r.rtoOrders).toBe(300);
    expect(r.returnsCostMinor).toBe(4_200_000);
    // 1500 × 1% × ₹140 = ₹2,100
    expect(r.perRtoPointMinor).toBe(210_000);
  });

  it("computes COD cash waiting for payout", () => {
    // delivered COD = 1500 × 80% = 1200; × ₹799 × 10/30 = ₹3,19,600
    expect(leakCheck(base).codWaitingMinor).toBe(31_960_000);
  });

  it("handles fractional percentages without drift and returns integers", () => {
    const r = leakCheck({ ...base, ordersPerMonth: 1234, codSharePct: 33.33, rtoPct: LEAK_DEFAULTS.rtoPct.value, shippingMinor: 6_550 });
    for (const v of [r.returnsCostMinor, r.perRtoPointMinor, r.codWaitingMinor]) expect(Number.isInteger(v)).toBe(true);
    // 1234 × .3333 × .3751 × 13100 = 2,021,011.73 paise → rounds half up
    expect(r.returnsCostMinor).toBe(2_021_012);
  });

  it("stays exact for very large brands", () => {
    const r = leakCheck({ ...base, ordersPerMonth: 1_000_000, aovMinor: 10_000_000, codSharePct: 100, rtoPct: 0, shippingMinor: 1_000_000, remitDays: 90 });
    expect(r.codWaitingMinor).toBe(30_000_000_000_000);
    expect(Number.isSafeInteger(r.perRtoPointMinor)).toBe(true);
  });

  it("is zero with no COD and rejects bad input", () => {
    const r = leakCheck({ ...base, codSharePct: 0 });
    expect([r.returnsCostMinor, r.codWaitingMinor, r.perRtoPointMinor]).toEqual([0, 0, 0]);
    expect(() => leakCheck({ ...base, rtoPct: 101 })).toThrow();
    expect(() => leakCheck({ ...base, ordersPerMonth: 0 })).toThrow();
  });

  it("cites every default", () => {
    for (const d of Object.values(LEAK_DEFAULTS)) {
      expect(d.url).toMatch(/^https:\/\//);
      expect(d.asOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(d.source.length).toBeGreaterThan(0);
    }
  });
});

describe("early-access sign-up", () => {
  it("accepts the ops plan with an optional three-tap profile", () => {
    expect(WaitlistInput.parse({ email: "A@B.co", plan: "ops", currency: "INR", profile: { orders: "1k-5k", tools: ["shiprocket"], cod: "gt50" } }).email).toBe("a@b.co");
    expect(WaitlistInput.safeParse({ email: "a@b.co", plan: "ops", currency: "INR", profile: { tools: ["unicorn"] } }).success).toBe(false);
  });
  it("has a real registry status for WhatsApp (messaging) and does not claim it", () => {
    const w = REGISTRY.find((r) => r.provider === "whatsapp_cloud");
    expect(w?.status).toBe("coming_soon");
  });
});
