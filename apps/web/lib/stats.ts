/**
 * Industry figures shown on the public site. Every entry carries its source and the date we checked it
 * (docs/WORKFLOWS.md evidence table). Shown as industry figures, never as the visitor's own numbers.
 */
export type Stat = { id: string; value: string; claim: string; source: string; url: string; asOf: string };

export const STATS: Record<string, Stat> = {
  codRto: { id: "codRto", value: "37.5% vs 5.3%", claim: "COD orders that end as RTO, vs prepaid", source: "ClickPost FY26", url: "https://www.clickpost.ai/blog/ecommerce-rto-statistics-india", asOf: "2026-12-04" },
  ndr: { id: "ndr", value: "30% vs 65%", claim: "Failed deliveries rescued: the gap between ~35% and ~17% RTO", source: "base.com", url: "https://www.base.com/en-IN/blog/india-ecommerce-benchmarks-2026-how-brands-reduce-rto-in-india-and-hit-accuracy-sla-targets", asOf: "2026-12-04" },
  weight: { id: "weight", value: "50–100 g", claim: "Typical tolerance before a courier bills you a higher weight slab", source: "Shipway", url: "https://blog.shipway.com/weight-discrepancy-courier-charges-dispute/", asOf: "2026-12-04" },
  remit: { id: "remit", value: "7–15 days", claim: "Until COD cash reaches you, sometimes short", source: "Shipmozo", url: "https://www.shipmozo.com/blog/top-cod-remittance-problems", asOf: "2026-12-04" },
  payout: { id: "payout", value: "≠ order total", claim: "Gateway settlements differ after refunds, fees and adjustments", source: "base.com", url: "https://base.com/en-IN/blog/?p=23894", asOf: "2026-12-04" },
  manual: { id: "manual", value: "37%", claim: "Operators naming manual data entry as their top problem", source: "eCommerce Fastlane", url: "https://ecommercefastlane.com/manual-workarounds-draining-ecommerce-teams/", asOf: "2026-12-04" },
};
