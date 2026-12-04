/**
 * Shared Zod schemas. Source of truth for web/ and mcp/ (re-exported by mcp/shared).
 * Types are inferred from these schemas — never declare them separately.
 */
import { z } from "zod";

export const PATHS = ["idea", "brand"] as const;
export const KitPath = z.enum(PATHS);

export const CATEGORY_SLUGS = [
  "food-beverage",
  "supplements",
  "beauty",
  "home-care",
  "fashion",
  "footwear-accessories",
  "jewellery",
  "baby-kids",
  "pet-care",
  "home-kitchen",
  "electronics",
  "sports-fitness",
  "wellness-ayurveda",
  "alcohol-regulated",
  "gifting-stationery",
] as const;
export const CategorySlug = z.enum(CATEGORY_SLUGS);

export const COUNTRY_CODES = ["IN", "US", "GB", "AE", "SG", "AU", "CA", "DE", "OTHER"] as const;
export const CountryCode = z.enum(COUNTRY_CODES);

const optionalNumber = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)),
  z.number().finite().nonnegative().optional(),
);

/** Founder input for the "I have an idea" path. */
export const IdeaInput = z.object({
  path: z.literal("idea"),
  idea: z.string().trim().min(3, "Tell us the product idea in a line").max(280),
  details: z.string().trim().max(2000).optional().default(""),
  country: CountryCode,
  category: CategorySlug,
  targetPrice: optionalNumber,
  budget: optionalNumber,
});

/** Founder input for the "I have a brand" path. */
export const BrandInput = z.object({
  path: z.literal("brand"),
  storeUrl: z.string().trim().max(500).optional().default(""),
  productName: z.string().trim().min(2, "Product name is required").max(160),
  brandName: z.string().trim().max(80).optional().default(""),
  description: z.string().trim().max(2000).optional().default(""),
  country: CountryCode,
  category: CategorySlug,
  mrp: optionalNumber,
  netQuantity: z.string().trim().max(40).optional().default(""),
  claims: z.string().trim().max(600).optional().default(""),
  channels: z.array(z.string()).max(12).optional().default([]),
  monthlyOrders: optionalNumber,
  codShare: optionalNumber, // percent 0–100
  rtoRate: optionalNumber, // percent 0–100
  adSpendShare: optionalNumber, // percent of revenue spent on ads
  repeatRate: optionalNumber, // percent of customers who reorder within 90 days
  /** Structured label fields, filled by the founder or extracted from a label photo by Haiku. */
  label: z.lazy(() => LabelJson.partial()).optional(),
});

export const KitInput = z.discriminatedUnion("path", [IdeaInput, BrandInput]);

/** Label fields checked by compliance-engine. All optional so partial labels can be audited. */
export const LabelJson = z.object({
  product_name: z.string().optional(),
  brand: z.string().optional(),
  category: z.string().optional(),
  net_quantity: z.string().optional(),
  unit: z.string().optional(),
  mrp: z.union([z.number(), z.string()]).optional(),
  currency: z.string().optional(),
  manufacturer: z
    .object({ name: z.string().optional(), address: z.string().optional(), licence_no: z.string().optional() })
    .optional(),
  marketer: z
    .object({ name: z.string().optional(), address: z.string().optional(), licence_no: z.string().optional() })
    .optional(),
  batch: z.string().optional(),
  mfg_date: z.string().optional(),
  mfg_month_year: z.string().optional(),
  expiry_date: z.string().optional(),
  best_before: z.string().optional(),
  ingredients: z.array(z.string()).optional(),
  allergens: z.array(z.string()).optional(),
  nutrition: z.record(z.string(), z.union([z.string(), z.number()])).optional(),
  claims: z.array(z.string()).optional(),
  veg_symbol: z.string().optional(),
  fssai_license_number: z.string().optional(),
  country_of_origin: z.string().optional(),
  customer_care: z.object({ phone: z.string().optional(), email: z.string().optional() }).optional(),
  warnings: z.array(z.string()).optional(),
  usage: z.string().optional(),
});

/** Optional marketplace/listing facts some rules check (e.g. country of origin before checkout). */
export const ListingJson = z.object({
  country_of_origin: z.string().optional(),
  mrp: z.union([z.number(), z.string()]).optional(),
  net_quantity: z.string().optional(),
});

export const Severity = z.enum(["blocker", "major", "minor"]);
export const RuleStatus = z.enum(["verified", "unverified", "baseline", "superseded"]);

export const PackRule = z.object({
  id: z.string(),
  title: z.string(),
  rule: z.string().optional(),
  severity: Severity,
  check: z.string().optional(),
  applies_to: z.array(z.string()).optional(),
  source: z.string().optional(),
  as_of: z.string().optional(),
  status: RuleStatus,
  superseded_by: z.string().optional(),
  citation: z.string().optional(),
  verified_by: z.string().optional(),
  /** Claims rules (`check: claims-scan`): case-insensitive regular expressions. Any match in listing or label text fails the rule. */
  patterns: z.array(z.string()).optional(),
  /** Claims rules: the plain-language fix shown with a match. `{match}` is replaced by the matched phrase. */
  fix: z.string().optional(),
  file: z.string().optional(),
});

export const Pack = z.object({
  slug: z.string(),
  name: z.string(),
  description: z.string(),
  country: z.string(),
  category: z.union([z.string(), z.array(z.string())]),
  version: z.string(),
  as_of: z.string(),
  maintainer: z.string().optional(),
  rules: z.array(PackRule),
});

export const FindingStatus = z.enum(["pass", "fail", "unknown", "pass (llm-assessed)"]);
export const Finding = z.object({
  rule_id: z.string(),
  title: z.string(),
  severity: Severity,
  status: FindingStatus,
  evidence: z.string(),
  fix: z.string(),
  source: z.string().nullable(),
  as_of: z.string().nullable(),
  verified: z.boolean(),
  rule_status: RuleStatus,
  pack: z.string(),
});
export const Verdict = z.enum(["PASS", "FIX REQUIRED", "BLOCKED"]);
export const LabelCheckResult = z.object({
  packs: z.array(z.string()),
  findings: z.array(Finding),
  verdict: Verdict,
  summary: z.object({ pass: z.number(), fail: z.number(), unknown: z.number() }),
  disclaimer: z.string(),
  warnings: z.array(z.string()),
});

export const SupplierNeed = z.enum(["cm", "lab", "packaging", "raw_material", "directory"]);
export const Supplier = z.object({
  id: z.string(),
  name: z.string(),
  type: SupplierNeed,
  categories: z.array(z.string()),
  city: z.string().optional(),
  state: z.string().optional(),
  country: z.string(),
  gstin: z.string().optional(),
  licence_type: z.string().optional(),
  licence_no: z.string().optional(),
  moq_note: z.string().optional(),
  contact_url: z.string().optional(),
  verified: z.enum(["verified", "official-directory", "community", "unverified"]),
  source: z.string().optional(),
});

export const RfqStatus = z.enum(["draft", "awaiting_approval", "sent", "quoted", "closed"]);
export const Rfq = z.object({
  id: z.string(),
  sku: z.string(),
  supplier_ids: z.array(z.string()),
  status: RfqStatus,
  fields: z.record(z.string(), z.string()),
  messages: z
    .array(z.object({ supplier_id: z.string(), channel: z.enum(["email", "whatsapp"]), body: z.string() }))
    .default([]),
  quotes: z.array(z.record(z.string(), z.union([z.string(), z.number()]))).default([]),
});

export const SECTION_KEYS = [
  "summary",
  "names",
  "positioning",
  "spec",
  "costing",
  "compliance",
  "suppliers",
  "channels",
  "launch",
  "audit",
] as const;
export const SectionKey = z.enum(SECTION_KEYS);

export const KitSection = z.object({
  key: SectionKey,
  title: z.string(),
  team: z.string(),
  /** "ai" when Sonnet/Haiku wrote it, "engine" when the deterministic engine did. */
  source: z.enum(["ai", "engine"]),
  /** Markdown rendering, used for MD/PDF download and as a fallback view. */
  markdown: z.string(),
  data: z.unknown(),
});

export const KitStatus = z.enum(["queued", "generating", "complete", "failed"]);

/** Optional early-access answers (three taps): they decide invite order, following the connector order (D-V2-7). */
export const WaitlistProfile = z.object({
  orders: z.enum(["lt1k", "1k-5k", "5k-20k", "20k+"]).optional(),
  tools: z.array(z.enum(["shiprocket", "razorpay", "zoho_books", "meta_ads", "other"])).max(5).optional(),
  cod: z.enum(["lt25", "25-50", "gt50"]).optional(),
});
export type WaitlistProfile = z.infer<typeof WaitlistProfile>;

export const WaitlistInput = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  plan: z.enum(["starter", "growth", "scale", "updates", "ops"]),
  currency: z.enum(["INR", "USD"]),
  profile: WaitlistProfile.optional(),
});

export type KitPath = z.infer<typeof KitPath>;
export type CategorySlug = z.infer<typeof CategorySlug>;
export type CountryCode = z.infer<typeof CountryCode>;
export type IdeaInput = z.infer<typeof IdeaInput>;
export type BrandInput = z.infer<typeof BrandInput>;
export type KitInput = z.infer<typeof KitInput>;
export type LabelJson = z.infer<typeof LabelJson>;
export type ListingJson = z.infer<typeof ListingJson>;
export type PackRule = z.infer<typeof PackRule>;
export type Pack = z.infer<typeof Pack>;
export type Finding = z.infer<typeof Finding>;
export type LabelCheckResult = z.infer<typeof LabelCheckResult>;
export type Supplier = z.infer<typeof Supplier>;
export type SupplierNeed = z.infer<typeof SupplierNeed>;
export type Rfq = z.infer<typeof Rfq>;
export type SectionKey = z.infer<typeof SectionKey>;
export type KitSection = z.infer<typeof KitSection>;
export type KitStatus = z.infer<typeof KitStatus>;
export type WaitlistInput = z.infer<typeof WaitlistInput>;
