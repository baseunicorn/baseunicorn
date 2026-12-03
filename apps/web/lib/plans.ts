/**
 * Public plan table (ARCHITECTURE §1.4, draft prices). Display copy only: entitlements are enforced
 * from config in core, and checkout is waitlist-only until billing ships.
 */
export type PlanId = "free" | "starter" | "growth" | "scale" | "local";
export type WaitlistPlan = "starter" | "growth" | "scale";

export type Plan = {
  id: PlanId;
  name: string;
  inr: string;
  usd: string;
  per?: string;
  blurb: string;
  highlight?: boolean;
  /** Paid Cloud plans collect emails; free ones link out. */
  action: { kind: "waitlist"; plan: WaitlistPlan } | { kind: "link"; href: string; label: string };
};

export const PLANS: Plan[] = [
  { id: "free", name: "Free", inr: "₹0", usd: "$0", blurb: "Cloud, in your browser. The free tools and your brand kits.", action: { kind: "link", href: "/start/idea", label: "Get a free brand kit" } },
  { id: "starter", name: "Starter", inr: "₹999", usd: "$19", per: "month", blurb: "One live brand. Shopify connected and the core ops teams running daily.", action: { kind: "waitlist", plan: "starter" } },
  { id: "growth", name: "Growth", inr: "₹4,999", usd: "$79", per: "month", blurb: "Every connector and all 12 teams, with routines every hour.", highlight: true, action: { kind: "waitlist", plan: "growth" } },
  { id: "scale", name: "Scale", inr: "₹14,999", usd: "$249", per: "month + usage", blurb: "Five or more brands and ten seats, for operators and agencies.", action: { kind: "waitlist", plan: "scale" } },
  { id: "local", name: "Desktop / self-host", inr: "Free", usd: "Free", blurb: "The same product on your laptop or your server, with your own AI key.", action: { kind: "link", href: "/oss", label: "Run it yourself" } },
];

/** Rows of the comparison table, one value per plan in PLANS order. "—" means not included. */
export const PLAN_ROWS: { label: string; values: [string, string, string, string, string]; note?: string }[] = [
  { label: "Free tools, brand kit, store audit", values: ["✓", "✓", "✓", "✓", "✓"], note: "Brand kit is live today; the other free tools and the store audit are coming." },
  { label: "Brands", values: ["1 (kits only)", "1", "1", "5+", "Unlimited"] },
  { label: "Connectors", values: ["—", "Shopify + 1", "All", "All", "All (your own app keys)"] },
  { label: "Agent teams running", values: ["—", "Core ops: support, shipping, finance, data", "All 12", "All 12", "All"] },
  { label: "Routines (scheduled work)", values: ["—", "Daily", "Hourly", "Hourly", "Any"] },
  { label: "AI credits / month", values: ["Kit only", "Capped", "Higher cap", "Highest + usage", "Your own key"] },
  { label: "Seats", values: ["1", "1", "3", "10", "Unlimited"] },
];
