import { z } from "zod";
import { CategorySlug, CountryCode } from "../schemas";

/** Pasted Amazon listing. We never fetch marketplace pages (CLAUDE.md rule 11); the founder pastes what they see. */
export const AmazonListing = z.object({
  asin: z.string().trim().max(20).optional(),
  title: z.string().trim().min(3, "Paste the listing title").max(500),
  bullets: z.array(z.string().trim().max(1000)).max(10).default([]),
  description: z.string().trim().max(5000).default(""),
  price: z.number().nonnegative(),
  mrp: z.number().nonnegative().optional(),
  rating: z.number().min(0).max(5).optional(),
  reviewCount: z.number().int().nonnegative().optional(),
  imageCount: z.number().int().nonnegative().optional(),
});
export type AmazonListing = z.infer<typeof AmazonListing>;

export const AuditInput = z
  .object({
    url: z.string().trim().max(500).optional(),
    amazon: AmazonListing.optional(),
    country: CountryCode.default("IN"),
    category: CategorySlug.default("supplements"),
  })
  .refine((v) => Boolean(v.url) !== Boolean(v.amazon), { message: "Paste a store URL, or the Amazon listing details (not both)" });
export type AuditInput = z.infer<typeof AuditInput>;

export const SnapshotProduct = z.object({
  title: z.string(),
  handle: z.string(),
  text: z.string(),
  /** Major units in the store currency (the store's own number). Converted to minor units only for output. */
  price: z.number(),
  compareAt: z.number().nullable(),
  images: z.number().int(),
  variants: z.number().int(),
  variantsWithoutSku: z.number().int(),
  available: z.boolean(),
  productType: z.string(),
  tags: z.array(z.string()),
  bullets: z.number().int().optional(),
  rating: z.number().optional(),
  reviewCount: z.number().int().optional(),
});
export type SnapshotProduct = z.infer<typeof SnapshotProduct>;

export const HomeSignals = z.object({
  title: z.string(),
  siteName: z.string(),
  /** False when the page renders its links with JavaScript: link-based checks are then unknown, not missing. */
  linksReadable: z.boolean(),
  /** Shopify app pixels (web pixels manager). We can't tell which network each one is. */
  appPixels: z.number().int(),
  metaDescription: z.string(),
  ogImage: z.boolean(),
  shopify: z.boolean(),
  pixels: z.object({ meta: z.boolean(), google: z.boolean(), tiktok: z.boolean() }),
  reviewsApp: z.string().nullable(),
  emailCapture: z.boolean(),
  whatsapp: z.boolean(),
  cod: z.boolean(),
  prepaidNudge: z.boolean(),
  returnsPolicy: z.boolean(),
  shippingPolicy: z.boolean(),
  tracking: z.boolean(),
  sizeChart: z.boolean(),
  freeShippingThreshold: z.boolean(),
});
export type HomeSignals = z.infer<typeof HomeSignals>;

export const Snapshot = z.object({
  platform: z.enum(["shopify", "website", "amazon"]),
  url: z.string(),
  storeName: z.string(),
  products: z.array(SnapshotProduct),
  /** True when the store has more products than we sampled. */
  truncated: z.boolean(),
  home: HomeSignals.nullable(),
  /** What we could not read and why (robots.txt, errors). Shown to the founder. */
  notes: z.array(z.string()),
});
export type Snapshot = z.infer<typeof Snapshot>;

/** Agents are in early access, so the promise is future tense (DECISIONS 2026-12-04). */
export const AUDIT_CTA = "In early access: BaseUnicorn agents will fix and watch this.";
export const FindingArea = z.enum(["listing", "pricing", "compliance", "returns", "growth"]);
export const AuditFinding = z.object({
  id: z.string(),
  area: FindingArea,
  severity: z.enum(["high", "medium", "low"]),
  title: z.string(),
  evidence: z.string(),
  fix: z.string(),
  cta: z.literal(AUDIT_CTA),
});
export type AuditFinding = z.infer<typeof AuditFinding>;

export const AuditOutput = z.object({
  store: z.object({ name: z.string(), url: z.string(), platform: Snapshot.shape.platform, products: z.number().int(), sampled: z.number().int(), truncated: z.boolean() }),
  score: z.number().int(),
  findings: z.array(AuditFinding),
  margin: z
    .object({
      currency: z.string(),
      medianPriceMinor: z.number().int(),
      channel: z.string(),
      cm2Pct: z.number(),
      verdict: z.enum(["healthy", "thin", "loss"]),
      assumptions: z.string(),
    })
    .nullable(),
  compliance: z.object({ packs: z.array(z.string()), checked: z.number().int(), failing: z.number().int(), note: z.string() }).nullable(),
  summary: z.object({ headline: z.string(), body: z.string(), firstFixes: z.array(z.string()) }),
  notes: z.array(z.string()),
});
export type AuditOutput = z.infer<typeof AuditOutput>;
