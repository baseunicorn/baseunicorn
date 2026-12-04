/**
 * Leak check (free tool, /leak-check): what COD returns and slow COD remittance cost a D2C brand.
 * Deterministic, no model, nothing stored (DECISIONS, Marketing site v2). Money is integer paise;
 * percentages are converted to basis points and every product is computed in BigInt, so a large brand's
 * numbers can't lose precision. Every output is an estimate built from the founder's own inputs.
 */
import { z } from "zod";

/** Cited defaults offered behind "Not sure?". Industry figures, never presented as the brand's own. */
export const LEAK_DEFAULTS = {
  rtoPct: {
    value: 37.51,
    claim: "COD orders that ended as RTO on ClickPost's FY26 D2C network",
    source: "ClickPost",
    url: "https://www.clickpost.ai/blog/ecommerce-rto-statistics-india",
    asOf: "2026-12-04",
  },
  remitDays: {
    value: 10,
    claim: "Typical COD remittance cycle is 7–15 days",
    source: "Shipmozo",
    url: "https://www.shipmozo.com/blog/top-cod-remittance-problems",
    asOf: "2026-12-04",
  },
} as const;

const pct = z.number().min(0).max(100);

export const LeakCheckInput = z.object({
  ordersPerMonth: z.number().int().min(1).max(1_000_000),
  /** Average order value in paise. */
  aovMinor: z.number().int().min(100).max(10_000_000),
  codSharePct: pct,
  /** Share of COD orders that come back (RTO). */
  rtoPct: pct,
  /** Forward shipping cost per order in paise; a return is assumed to cost the same again. */
  shippingMinor: z.number().int().min(0).max(1_000_000),
  /** Days from delivery until the courier pays out COD. */
  remitDays: z.number().int().min(0).max(90),
});
export type LeakCheckInput = z.infer<typeof LeakCheckInput>;

export type LeakCheckResult = {
  currency: "INR";
  codOrders: number;
  rtoOrders: number;
  /** Forward + return shipping lost on COD orders that come back, per month. */
  returnsCostMinor: number;
  /** What each 1-point cut in the COD RTO rate is worth per month. */
  perRtoPointMinor: number;
  /** COD money delivered but not yet paid out, at any moment. */
  codWaitingMinor: number;
  /** Formula text for the "why" under each number. */
  formulas: { returnsCost: string; perRtoPoint: string; codWaiting: string };
};

const bps = (p: number) => BigInt(Math.round(p * 100)); // 37.51% → 3751
// BigInt() calls rather than `n` literals: the web app compiles this file for an ES2017 target.
const TEN_K = BigInt(10_000);
const TWO = BigInt(2);
/** Round-half-up integer division for non-negative BigInts. Input limits keep every result a safe integer. */
const div = (n: bigint, d: bigint) => {
  const q = (n * TWO + d) / (TWO * d);
  if (q > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error("leak check result out of range");
  return Number(q);
};

export function leakCheck(raw: LeakCheckInput): LeakCheckResult {
  const i = LeakCheckInput.parse(raw);
  const orders = BigInt(i.ordersPerMonth);
  const cod = bps(i.codSharePct);
  const rto = bps(i.rtoPct);
  const ship = BigInt(i.shippingMinor);
  const aov = BigInt(i.aovMinor);
  const days = BigInt(i.remitDays);

  return {
    currency: "INR",
    codOrders: div(orders * cod, TEN_K),
    rtoOrders: div(orders * cod * rto, TEN_K * TEN_K),
    returnsCostMinor: div(orders * cod * rto * TWO * ship, TEN_K * TEN_K),
    perRtoPointMinor: div(orders * cod * BigInt(100) * TWO * ship, TEN_K * TEN_K),
    codWaitingMinor: div(orders * cod * (TEN_K - rto) * aov * days, TEN_K * TEN_K * BigInt(30)),
    formulas: {
      returnsCost: "COD orders × RTO rate × (shipping out + shipping back)",
      perRtoPoint: "COD orders × 1% × (shipping out + shipping back)",
      codWaiting: "Delivered COD orders × order value × days until payout ÷ 30",
    },
  };
}
