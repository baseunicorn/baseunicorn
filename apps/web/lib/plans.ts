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
  { id: "free", name: "Free", inr: "₹0", usd: "$0", blurb: "The leak check, store audit, brand kit and free tools.", action: { kind: "link", href: "/leak-check", label: "Check my leaks" } },
  { id: "starter", name: "Starter", inr: "₹999", usd: "$19", per: "month", blurb: "One brand. Morning brief plus the orders and delivery workflows.", action: { kind: "waitlist", plan: "starter" } },
  { id: "growth", name: "Growth", inr: "₹4,999", usd: "$79", per: "month", blurb: "All twelve workflows, checked every hour.", highlight: true, action: { kind: "waitlist", plan: "growth" } },
  { id: "scale", name: "Scale", inr: "₹14,999", usd: "$249", per: "month + usage", blurb: "Five or more brands and ten seats, for operators and agencies.", action: { kind: "waitlist", plan: "scale" } },
  { id: "local", name: "Self-host", inr: "Free", usd: "Free", blurb: "The same product on your own server, with your own AI key.", action: { kind: "link", href: "/oss", label: "Run it yourself" } },
];

/** Rows of the comparison table, one value per plan in PLANS order. "—" means not included. */
export const PLAN_ROWS: { label: string; values: [string, string, string, string, string]; note?: string }[] = [
  { label: "Leak check, store audit, brand kit, free tools", values: ["✓", "✓", "✓", "✓", "✓"], note: "All live today, no account needed." },
  { label: "Brands", values: ["1 (kits only)", "1", "1", "5+", "Unlimited"] },
  { label: "Connectors", values: ["—", "Shopify + 2", "All", "All", "All (your own app keys)"] },
  { label: "Workflows", values: ["—", "Morning brief + orders and delivery (5)", "All 12", "All 12", "All 12"], note: "In early access while we build them with our first brands." },
  { label: "Scheduled checks", values: ["—", "Daily", "Hourly", "Hourly", "Any"] },
  { label: "AI credits / month", values: ["Kit only", "Capped", "Higher cap", "Highest + usage", "Your own key"] },
  { label: "Seats", values: ["1", "1", "3", "10", "Unlimited"] },
];
