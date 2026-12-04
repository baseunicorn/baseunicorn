/**
 * Per-brand source-of-truth policy (SPEC_v2 §6.2–6.3). Authority is chosen per domain, never by a
 * global provider ranking, and never by a model. Unresolved disagreements become a `conflict`.
 */
import { z } from "zod";

export const PolicyDomain = z.enum([
  "catalogue",
  "sellingPrice",
  "productSpecification",
  "unitCost",
  "inventory",
  "accountingLedger",
  "shipmentStatus",
  "paymentStatus",
  "adSpend",
  "brandAssets",
]);
export type PolicyDomain = z.infer<typeof PolicyDomain>;

export const DomainPolicy = z.object({
  /** Provider key, "baseunicorn", or "per_record" (each shipment/payment/ad record is owned by its own provider). */
  master: z.string(),
  writeBack: z.enum(["none", "draft_only", "approved"]).default("none"),
  /** What to do when another source disagrees with the master. */
  onConflict: z.enum(["prefer_master", "flag"]).default("flag"),
});
export type DomainPolicy = z.infer<typeof DomainPolicy>;

export const BrandDataPolicy = z.record(PolicyDomain, DomainPolicy);
export type BrandDataPolicy = z.infer<typeof BrandDataPolicy>;

/** Safe starting policy for a Shopify brand. Inventory master must be confirmed by the founder at onboarding. */
export const defaultPolicy = (): BrandDataPolicy => ({
  catalogue: { master: "shopify", writeBack: "approved", onConflict: "flag" },
  sellingPrice: { master: "shopify", writeBack: "approved", onConflict: "flag" },
  productSpecification: { master: "baseunicorn", writeBack: "none", onConflict: "prefer_master" },
  unitCost: { master: "baseunicorn", writeBack: "none", onConflict: "flag" },
  inventory: { master: "shopify", writeBack: "none", onConflict: "flag" },
  accountingLedger: { master: "none", writeBack: "draft_only", onConflict: "flag" },
  shipmentStatus: { master: "per_record", writeBack: "none", onConflict: "prefer_master" },
  paymentStatus: { master: "per_record", writeBack: "none", onConflict: "prefer_master" },
  adSpend: { master: "per_record", writeBack: "none", onConflict: "prefer_master" },
  brandAssets: { master: "baseunicorn", writeBack: "none", onConflict: "flag" },
});

export const SourcedValue = z.object({
  source: z.string(),
  value: z.unknown(),
  sourceUpdatedAt: z.coerce.date(),
  /** A founder's manual override always wins until it expires. */
  manualOverride: z.boolean().default(false),
  overrideExpiresAt: z.coerce.date().optional(),
});
export type SourcedValue = z.input<typeof SourcedValue>;

export type Resolution =
  | { status: "resolved"; value: unknown; source: string; reason: string }
  | { status: "conflict"; candidates: SourcedValue[]; reason: string }
  | { status: "missing"; reason: string };

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Deterministic resolution. Never silently overwrites: disagreement without a policy decision = conflict. */
export function resolve(domain: PolicyDomain, policy: BrandDataPolicy, candidates: SourcedValue[], now: Date): Resolution {
  if (candidates.length === 0) return { status: "missing", reason: `no source has ${domain}` };
  const override = candidates.find((c) => c.manualOverride && (!c.overrideExpiresAt || c.overrideExpiresAt > now));
  if (override) return { status: "resolved", value: override.value, source: override.source, reason: "manual override" };
  if (candidates.every((c) => same(c.value, candidates[0]!.value)))
    return { status: "resolved", value: candidates[0]!.value, source: candidates[0]!.source, reason: "all sources agree" };
  const p = policy[domain];
  const master = p ? candidates.find((c) => c.source === p.master) : undefined;
  if (p && master && p.onConflict === "prefer_master")
    return { status: "resolved", value: master.value, source: master.source, reason: `policy: ${p.master} is master for ${domain}` };
  return { status: "conflict", candidates, reason: p ? `sources disagree on ${domain}; policy says flag` : `no policy for ${domain}` };
}
