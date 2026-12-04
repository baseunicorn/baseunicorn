/**
 * Sales channel archetypes (SPEC_v2 §28). A D2C order, a marketplace order, a quick-commerce PO and a
 * distributor invoice are different commercial events. Never collapse them into one "order" or one "revenue".
 */
import { z } from "zod";

export const ChannelType = z.enum(["d2c", "marketplace", "qcommerce", "retail", "distributor", "social", "ondc", "b2b", "export", "other"]);
export type ChannelType = z.infer<typeof ChannelType>;

export const CommercialModel = z.enum([
  "direct_consumer_sale",
  "marketplace_sale",
  "platform_purchase_resale",
  "consignment",
  "wholesale",
  "distributor_sell_in",
  "other",
]);
export type CommercialModel = z.infer<typeof CommercialModel>;

/** Which money series a channel produces. Labels on screen must name the measure. */
export const RevenueMeasure = z.enum(["consumer_net_sales", "marketplace_net_sales", "sell_in", "sell_through", "settled_cash"]);
export type RevenueMeasure = z.infer<typeof RevenueMeasure>;

/** The brand's revenue measure for a commercial model. Sell-through/GMV is tracked separately, never as brand revenue. */
export const brandRevenueMeasure = (m: CommercialModel): RevenueMeasure => {
  switch (m) {
    case "direct_consumer_sale":
      return "consumer_net_sales";
    case "marketplace_sale":
    case "consignment":
      return "marketplace_net_sales";
    case "platform_purchase_resale":
    case "wholesale":
    case "distributor_sell_in":
      return "sell_in";
    default:
      return "settled_cash";
  }
};

/** Plausible models per channel type; onboarding asks the founder which one their contract uses. */
export const ALLOWED_MODELS: Record<ChannelType, CommercialModel[]> = {
  d2c: ["direct_consumer_sale"],
  marketplace: ["marketplace_sale", "consignment"],
  qcommerce: ["platform_purchase_resale", "consignment", "marketplace_sale"],
  retail: ["wholesale"],
  distributor: ["distributor_sell_in"],
  social: ["direct_consumer_sale"],
  ondc: ["marketplace_sale"],
  b2b: ["wholesale"],
  export: ["wholesale", "marketplace_sale", "direct_consumer_sale"],
  other: ["other"],
};

/** Quick-commerce onboarding is a business process, not an API connection (SPEC_v2 §29.7). */
export const QcomOnboardingState = z.enum([
  "not_started",
  "readiness_incomplete",
  "application_ready",
  "application_submitted",
  "commercials_pending",
  "approved_setup_pending",
  "listing_pending",
  "live_manual_reporting",
  "live_connected",
  "attention_required",
  "paused",
  "rejected",
  "disconnected",
]);
export type QcomOnboardingState = z.infer<typeof QcomOnboardingState>;

export const ChannelAccountInput = z
  .object({
    channelType: ChannelType,
    commercialModel: CommercialModel,
    providerKey: z.string(), // "shopify", "blinkit", "amazon_in", …
    displayName: z.string().min(1),
    sellerOrVendorCode: z.string().optional(),
    settlementCurrency: z.string().length(3),
    timezone: z.string(),
  })
  .refine((c) => ALLOWED_MODELS[c.channelType].includes(c.commercialModel), {
    message: "commercial model doesn't fit this channel type",
    path: ["commercialModel"],
  });
export type ChannelAccountInput = z.infer<typeof ChannelAccountInput>;
