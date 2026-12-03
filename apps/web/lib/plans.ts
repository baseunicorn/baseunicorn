export type PlanId = "oss" | "starter" | "growth" | "scale";
export const PLANS: { id: PlanId; name: string; inr: string; usd: string; blurb: string; features: string[]; highlight?: boolean; cta: string }[] = [
  { id: "oss", name: "Open source", inr: "Free", usd: "Free forever", blurb: "Self-host everything: the company package, MCP servers and web app.", features: ["All 12 departments", "Every pack and skill", "Your servers, your data", "Community support"], cta: "Self-host" },
  { id: "starter", name: "Starter", inr: "₹999/mo", usd: "$19/mo", blurb: "Hosted, 1 brand, unlimited brand kits, Build + Launch teams.", features: ["1 brand", "Unlimited brand kits", "Strategy, Product, Sourcing, Regulatory, Brand, Commerce", "AI credit cap included"], cta: "Join waitlist" },
  { id: "growth", name: "Growth", inr: "₹4,999/mo", usd: "$79/mo", blurb: "All 12 teams, integrations and autopilot routines.", features: ["All 12 teams", "Shopify, Razorpay, Meta, Google, Shiprocket", "Autopilot routines + morning brief", "Approval inbox"], highlight: true, cta: "Join waitlist" },
  { id: "scale", name: "Scale", inr: "₹14,999/mo", usd: "$249/mo", blurb: "Multi-brand, priority partner network, approval workflows. Plus usage.", features: ["Multiple brands", "Priority partner network", "Multi-step approval workflows", "Usage-based AI"], cta: "Join waitlist" },
];
