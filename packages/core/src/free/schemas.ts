/**
 * Shared types for the free tools and the store audit (ARCHITECTURE §1.3, §5).
 * Every tool output carries `meta` (latency, model calls, cost) so the cost per use is logged with the result.
 */
import { z } from "zod";
import { CategorySlug, CountryCode } from "../schemas";

export const FreeToolKind = z.enum(["names", "domain", "trademark", "identity", "audit"]);
export type FreeToolKind = z.infer<typeof FreeToolKind>;

export const ToolMeta = z.object({
  ms: z.number().int(),
  modelCalls: z.number().int(),
  inputTokens: z.number().int(),
  outputTokens: z.number().int(),
  costMicroUsd: z.number().int(),
  /** "ai" when a model call produced part of the result, "engine" when it was fully deterministic. */
  source: z.enum(["ai", "engine"]),
});
export type ToolMeta = z.infer<typeof ToolMeta>;

const BrandName = z.string().trim().min(2, "Enter a name").max(40, "Keep the name under 40 characters");

// ── Inputs
export const NamesInput = z.object({
  idea: z.string().trim().min(3, "Describe the product in a few words").max(280),
  country: CountryCode.default("IN"),
  category: CategorySlug.default("supplements"),
});
export const DomainInput = z.object({ name: BrandName, country: CountryCode.default("IN") });
export const TrademarkInput = z.object({ name: BrandName, country: CountryCode.default("IN"), category: CategorySlug.default("supplements") });
export const IdentityInput = z.object({ name: BrandName, category: CategorySlug.default("supplements"), country: CountryCode.default("IN") });
export type NamesInput = z.infer<typeof NamesInput>;
export type DomainInput = z.infer<typeof DomainInput>;
export type TrademarkInput = z.infer<typeof TrademarkInput>;
export type IdentityInput = z.infer<typeof IdentityInput>;

// ── Outputs
export const NameCandidate = z.object({
  name: z.string(),
  rationale: z.string(),
  /** 0-100: vowel/consonant rhythm, cluster and length checks. */
  pronounceability: z.number().int(),
  source: z.enum(["ai", "engine"]),
});
export const NamesOutput = z.object({ candidates: z.array(NameCandidate), rejected: z.array(z.object({ name: z.string(), reason: z.string() })) });
export type NameCandidate = z.infer<typeof NameCandidate>;
export type NamesOutput = z.infer<typeof NamesOutput>;

export const DomainStatus = z.enum(["available", "taken", "unknown"]);
export const DomainCheck = z.object({
  domain: z.string(),
  kind: z.enum(["com", "country", "alternate"]),
  status: DomainStatus,
  /** Why the status is what it is, in plain words. */
  note: z.string(),
  registeredOn: z.string().nullable(),
  registrar: z.string().nullable(),
  checkUrl: z.string(),
  cached: z.boolean(),
});
export const DomainOutput = z.object({ name: z.string(), checks: z.array(DomainCheck) });
export type DomainCheck = z.infer<typeof DomainCheck>;
export type DomainOutput = z.infer<typeof DomainOutput>;

export const RegistryLink = z.object({ registry: z.string(), url: z.string(), how: z.string() });
export const BrandMatch = z.object({ brand: z.string(), score: z.number().int(), why: z.string() });
export const TrademarkOutput = z.object({
  name: z.string(),
  label: z.literal("Knockout search, not legal clearance"),
  risk: z.enum(["low", "medium", "high"]),
  /** Highest similarity 0-100 against the local list of known brands in the category. */
  topScore: z.number().int(),
  matches: z.array(BrandMatch),
  classes: z.string(),
  registries: z.array(RegistryLink),
  descriptive: z.array(z.string()),
  nextSteps: z.array(z.string()),
});
export type TrademarkOutput = z.infer<typeof TrademarkOutput>;

export const Swatch = z.object({ role: z.enum(["primary", "accent", "ink", "paper", "muted"]), hex: z.string() });
export const Palette = z.object({
  id: z.string(),
  name: z.string(),
  swatches: z.array(Swatch),
  /** Contrast ratios that were checked (all ≥ 4.5). */
  contrast: z.object({ inkOnPaper: z.number(), paperOnPrimary: z.number(), inkOnAccent: z.number() }),
});
export const FontPair = z.object({ id: z.string(), heading: z.string(), body: z.string(), headingWeight: z.number().int(), licence: z.literal("OFL-1.1"), feel: z.string(), cssUrl: z.string() });
export const IdentityOutput = z.object({
  name: z.string(),
  mood: z.string(),
  palettes: z.array(Palette),
  fonts: z.array(FontPair),
  /** Chosen defaults; the page lets the founder switch. */
  pick: z.object({ palette: z.string(), font: z.string() }),
  initials: z.string(),
});
export type Palette = z.infer<typeof Palette>;
export type FontPair = z.infer<typeof FontPair>;
export type IdentityOutput = z.infer<typeof IdentityOutput>;
