/**
 * The `baseunicorn/v1` content format (ARCHITECTURE §9): front-matter for agents, teams, skills and packs
 * in company/, and the compiled shape written to packages/core/generated/content.json.
 * Every type here is inferred from its Zod schema.
 */
import { z } from "zod";
import { PackRule } from "../schemas";

export const CONTENT_SCHEMA = "baseunicorn/v1";

export const Slug = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, "must be lower-case letters, digits and dashes");
/** Lowest plan that turns an agent on (order matters: free < starter < growth < scale). */
export const PlanName = z.enum(["free", "starter", "growth", "scale"]);
export type PlanName = z.infer<typeof PlanName>;
export const PLAN_ORDER: readonly PlanName[] = PlanName.options;
export const planRank = (p: PlanName) => PLAN_ORDER.indexOf(p);

export const ModelTier = z.enum(["smart", "fast"]);
/** Connector keys the content may ask for (ARCHITECTURE §7.1–7.2). Built ones are listed in packages/connectors. */
export const ConnectorKey = z.enum(["shopify", "stripe", "razorpay", "shiprocket", "shipstation", "meta_ads", "google_ads", "amazon"]);
export type ConnectorKey = z.infer<typeof ConnectorKey>;

/** YAML turns `2026-12-02` into a Date; content keeps ISO date strings. */
const IsoDate = z.preprocess((v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "must be a date like 2026-12-02"));

/** `{ on: inventory.low_cover, when: "days_cover < 14", title }` or `{ cron: "0 8 * * *", title }`. */
export const ContentTrigger = z
  .object({
    on: z.string().regex(/^[a-z][a-z_]*\.[a-z][a-z_]*$/, "event names look like inventory.low_cover").optional(),
    cron: z.string().optional(),
    when: z.string().optional(),
    title: z.string().min(3).max(200),
    body: z.string().default(""),
  })
  .strict()
  .refine((t) => Boolean(t.on) !== Boolean(t.cron), "a trigger needs exactly one of `on` (event) or `cron` (schedule)")
  .refine((t) => !(t.cron && t.when), "`when` only applies to event triggers");
export type ContentTrigger = z.infer<typeof ContentTrigger>;

export const AgentFrontMatter = z
  .object({
    name: z.string().min(1),
    slug: Slug,
    title: z.string().min(1),
    manager: Slug.nullable(),
    tier: ModelTier.default("smart"),
    plan: PlanName.exclude(["free"]),
    skills: z.array(Slug).default([]),
    tools: z.array(z.string()).default([]),
    connectors: z.array(ConnectorKey).default([]),
    triggers: z.array(ContentTrigger).default([]),
  })
  .strict();
export type AgentFrontMatter = z.infer<typeof AgentFrontMatter>;

export const TeamFrontMatter = z
  .object({
    name: z.string().min(1),
    slug: Slug,
    description: z.string().min(1),
    manager: Slug,
    members: z.array(Slug).default([]),
    tags: z.array(z.string()).default([]),
  })
  .strict();
export type TeamFrontMatter = z.infer<typeof TeamFrontMatter>;

export const SkillStatus = z.enum(["stub", "draft", "ready"]);
export const SkillFrontMatter = z
  .object({
    name: z.string().min(1),
    slug: Slug,
    description: z.string().min(1),
    status: SkillStatus,
    packs: z.array(Slug).default([]),
    tools: z.array(z.string()).default([]),
    /** "none", or when the founder must approve (e.g. "required before issuing any PO"). */
    approval: z.string().min(1),
    source: z.string().optional(),
    reviewed_by: z.string().optional(),
  })
  .strict();
export type SkillFrontMatter = z.infer<typeof SkillFrontMatter>;

export const PackFrontMatter = z
  .object({
    name: z.string().min(1),
    slug: Slug,
    description: z.string().min(1),
    country: z.string().min(2),
    category: z.union([z.string(), z.array(z.string())]),
    version: z.string(),
    as_of: IsoDate,
    maintainer: z.string().optional(),
    /** Extra skills this pack brings (slugs in company/skills). */
    skills: z.array(Slug).default([]),
    /** Extra derived events this pack's connectors or rules can emit (e.g. inventory.near_expiry). */
    events: z.array(z.string()).default([]),
  })
  .strict();
export type PackFrontMatter = z.infer<typeof PackFrontMatter>;

/** One rule in packs/<slug>/rules/*.yaml. `verified` needs a source URL and an as_of date (CLAUDE.md rule 9). */
export const RuleFile = z.array(
  z
    .object({
      id: z.string().min(1),
      title: z.string().min(1),
      rule: z.string().optional(),
      severity: PackRule.shape.severity,
      check: z.string().optional(),
      applies_to: z.array(z.string()).optional(),
      source: z.string().url().optional(),
      as_of: IsoDate.optional(),
      status: PackRule.shape.status,
      superseded_by: z.string().optional(),
      /** Exact regulation reference behind `source`, e.g. "FSS (Labelling and Display) Regulations, 2020, Reg. 5(7)". */
      citation: PackRule.shape.citation,
      /** Who checked the rule against the primary text, and when. */
      verified_by: PackRule.shape.verified_by,
      /** Claims rules (`check: claims-scan`): regex phrase patterns, matched case-insensitively. */
      patterns: PackRule.shape.patterns,
      /** Claims rules: plain-language fix; `{match}` becomes the matched phrase. */
      fix: PackRule.shape.fix,
    })
    .strict(),
);

export const CompanyFrontMatter = z.object({
  name: z.string(),
  description: z.string(),
  slug: Slug,
  schema: z.literal(CONTENT_SCHEMA),
  version: z.string(),
  license: z.string(),
  authors: z.array(z.object({ name: z.string() })).optional(),
  goals: z.array(z.string()).optional(),
});

/** Compiled content (packages/core/generated/content.json). */
export const CompiledAgent = AgentFrontMatter.extend({ body: z.string(), mission: z.string(), team: Slug, contentVersion: z.string() });
export type CompiledAgent = z.infer<typeof CompiledAgent>;
export const CompiledSkill = SkillFrontMatter.extend({ body: z.string() });
export type CompiledSkill = z.infer<typeof CompiledSkill>;
export const CompiledPack = PackFrontMatter.extend({ body: z.string(), rules: z.array(PackRule) });
export type CompiledPack = z.infer<typeof CompiledPack>;
export const CompiledContent = z.object({
  schema: z.literal(CONTENT_SCHEMA),
  company: CompanyFrontMatter.extend({ body: z.string() }),
  agents: z.array(CompiledAgent),
  teams: z.array(TeamFrontMatter),
  skills: z.array(CompiledSkill),
  packs: z.array(CompiledPack),
});
export type CompiledContent = z.infer<typeof CompiledContent>;
