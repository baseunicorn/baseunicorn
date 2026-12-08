/**
 * Provider capability registry (SPEC_v2 §38) — the single source for what the UI may claim.
 * Update `status` only when the capability is built, tested and (for Live) checked against a real account.
 */
import { z } from "zod";

export const IntegrationMode = z.enum(["api", "mcp", "partner", "file", "report_import", "manual"]);
export type IntegrationMode = z.infer<typeof IntegrationMode>;

export const CapabilityStatus = z.enum(["live", "beta", "partner_required", "report_import", "manual_handoff", "coming_soon"]);
export type CapabilityStatus = z.infer<typeof CapabilityStatus>;

export const STATUS_LABEL: Record<CapabilityStatus, string> = {
  live: "Live",
  beta: "Beta",
  partner_required: "Partner required",
  report_import: "Report import",
  manual_handoff: "Manual handoff",
  coming_soon: "Coming soon",
};

/** Only these statuses may show a "Connected" state once an account is linked. */
export const canShowConnected = (s: CapabilityStatus) => s === "live" || s === "beta";

export const ProviderCapability = z.object({
  provider: z.string(),
  capability: z.string(), // e.g. "read_orders", "settlement_report", "seller_onboarding"
  mode: IntegrationMode,
  status: CapabilityStatus,
  write: z.boolean().default(false),
  regions: z.array(z.string()).default(["global"]),
  /** True when the provider must approve our app or the seller needs a programme/partner agreement. */
  gated: z.boolean().default(false),
  docsUrl: z.string().url().optional(),
  docsCheckedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  limits: z.string().optional(),
});
export type ProviderCapability = z.infer<typeof ProviderCapability>;

const c = (x: z.input<typeof ProviderCapability>) => ProviderCapability.parse(x);

/** Honest as of 2026-12-04: only Shopify code exists. Everything else is planned or manual. */
export const REGISTRY: ProviderCapability[] = [
  c({ provider: "shopify", capability: "read_catalogue_orders_inventory", mode: "api", status: "beta", docsUrl: "https://shopify.dev/docs/api/admin-graphql", docsCheckedAt: "2026-12-04", limits: "Not yet validated against a live store" }),
  c({ provider: "shopify", capability: "update_price_create_discount", mode: "api", status: "beta", write: true }),
  c({ provider: "blinkit", capability: "seller_onboarding", mode: "manual", status: "manual_handoff", regions: ["IN"], docsUrl: "https://seller.blinkit.com/onboarding", docsCheckedAt: "2026-12-04" }),
  c({ provider: "blinkit", capability: "po_sales_settlement_reports", mode: "report_import", status: "coming_soon", regions: ["IN"] }),
  c({ provider: "zepto", capability: "brand_onboarding", mode: "manual", status: "manual_handoff", regions: ["IN"], docsUrl: "https://brands.zepto.co.in/", docsCheckedAt: "2026-12-04" }),
  c({ provider: "zepto", capability: "po_sales_settlement_reports", mode: "report_import", status: "coming_soon", regions: ["IN"] }),
  c({ provider: "instamart", capability: "seller_onboarding", mode: "manual", status: "manual_handoff", regions: ["IN"], docsUrl: "https://www.swiggy.com/instamart-partner", docsCheckedAt: "2026-12-04", limits: "Swiggy's consumer MCP is not seller data" }),
  c({ provider: "amazon", capability: "settlement_report", mode: "report_import", status: "coming_soon" }),
  c({ provider: "amazon", capability: "sp_api", mode: "api", status: "coming_soon", gated: true, docsUrl: "https://developer-docs.amazon/sp-api/docs/what-is-the-selling-partner-api" }),
  c({ provider: "razorpay", capability: "payments_refunds_settlements", mode: "api", status: "coming_soon", regions: ["IN"], docsUrl: "https://razorpay.com/docs/api/" }),
  c({ provider: "shiprocket", capability: "shipments_tracking_ndr", mode: "api", status: "coming_soon", regions: ["IN"], docsUrl: "https://apidocs.shiprocket.in/" }),
  c({ provider: "zoho_books", capability: "read_accounting", mode: "api", status: "coming_soon", docsUrl: "https://www.zoho.com/books/api/v3/oauth/" }),
  c({ provider: "canva", capability: "design_handoff", mode: "manual", status: "manual_handoff" }),
  c({ provider: "meta_ads", capability: "read_insights", mode: "api", status: "coming_soon", gated: true }),
  c({ provider: "google_ads", capability: "read_reporting", mode: "api", status: "coming_soon", gated: true }),
  c({ provider: "whatsapp_cloud", capability: "send_messages", mode: "api", status: "coming_soon", docsUrl: "https://developers.facebook.com/docs/whatsapp/cloud-api", docsCheckedAt: "2026-12-08", limits: "Founder channel only, one central BaseUnicorn number; fixture-tested, not yet live against Meta. Customer messaging is wave 2 and always founder-approved" }),
];

export const capabilitiesFor = (provider: string) => REGISTRY.filter((r) => r.provider === provider);
