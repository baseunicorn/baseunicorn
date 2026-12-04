/**
 * Content loader: agents, teams, skills, triggers and packs in the `baseunicorn/v1` format.
 * Two sources behind one interface:
 *   compiledContent() — packages/core/generated/content.json (built by `pnpm content:build`); the default
 *   fileContent()     — reads company/ live from disk (tests, and editing content without rebuilding)
 */
import fs from "node:fs";
import path from "node:path";
import type { Pack } from "../schemas";
import { formatProblems, readCompany } from "./compile";
import { repoRoot } from "./frontmatter";
import { CompiledContent, type CompiledAgent, type ContentTrigger, type TeamFrontMatter } from "./schema";

export { frontMatter, repoRoot } from "./frontmatter";
export * from "./schema";

export type SkillDoc = { slug: string; description: string; status: string; body: string };
export type AgentTrigger = ContentTrigger & { agentSlug: string };

export interface ContentSource {
  agentBody(slug: string): string | null;
  skill(slug: string): SkillDoc | null;
  packs(): Pack[];
  agents(): CompiledAgent[];
  agent(slug: string): CompiledAgent | null;
  teams(): TeamFrontMatter[];
  /** Every agent's triggers, or one agent's. */
  triggers(agentSlug?: string): AgentTrigger[];
}

/** A ContentSource over compiled content (lazily supplied). */
export function contentFrom(get: () => CompiledContent): ContentSource {
  let idx: { c: CompiledContent; agents: Map<string, CompiledAgent>; skills: Map<string, SkillDoc> } | null = null;
  const I = () =>
    (idx ??= (() => {
      const c = get();
      return {
        c,
        agents: new Map(c.agents.map((a) => [a.slug, a])),
        skills: new Map(c.skills.map((s) => [s.slug, { slug: s.slug, description: s.description, status: s.status, body: s.body }])),
      };
    })());
  return {
    agentBody: (slug) => I().agents.get(slug)?.body ?? null,
    skill: (slug) => I().skills.get(slug) ?? null,
    packs: () => I().c.packs.map(({ body: _body, skills: _skills, events: _events, ...p }) => p),
    agents: () => I().c.agents,
    agent: (slug) => I().agents.get(slug) ?? null,
    teams: () => I().c.teams,
    triggers: (agentSlug) => I().c.agents.filter((a) => !agentSlug || a.slug === agentSlug).flatMap((a) => a.triggers.map((t) => ({ ...t, agentSlug: a.slug }))),
  };
}

/** Reads company/ from disk on first use. Throws if a file doesn't match the schema (run `pnpm content:check`). */
export function fileContent(root?: string): ContentSource {
  return contentFrom(() => {
    const { content, problems } = readCompany(root ?? repoRoot());
    if (problems.length) throw new Error(`company/ has invalid files (run pnpm content:check):\n${formatProblems(problems)}`);
    return content;
  });
}

/** Resolved lazily: bundlers (Next) rewrite import.meta.url, so computing it at load time breaks the web build. */
export const compiledPath = () => path.join(repoRoot(), "packages/core/generated/content.json");

/** The compiled content.json (falls back to reading company/ when it hasn't been built). */
export function compiledContent(file = compiledPath()): ContentSource {
  if (!fs.existsSync(file)) return fileContent();
  return contentFrom(() => CompiledContent.parse(JSON.parse(fs.readFileSync(file, "utf8"))));
}


let shared: ContentSource | null = null;
export const content = () => (shared ??= compiledContent());
