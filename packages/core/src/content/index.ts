/**
 * Content loader: agents, skills and packs from company/ (markdown + YAML front-matter), read from disk.
 * Phase 2 swaps the source for the compiled packages/core/generated/content.json; callers keep this interface.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as yaml from "js-yaml";
import { Pack, PackRule } from "../schemas";

export type SkillDoc = { slug: string; description: string; status: string; body: string };
export interface ContentSource {
  agentBody(slug: string): string | null;
  skill(slug: string): SkillDoc | null;
  packs(): Pack[];
}

/** The repo root (holds company/). BASEUNICORN_ROOT overrides; otherwise walk up from this file and from cwd. */
export function repoRoot(): string {
  if (process.env.BASEUNICORN_ROOT) return path.resolve(process.env.BASEUNICORN_ROOT);
  for (const start of [path.dirname(fileURLToPath(import.meta.url)), process.cwd()]) {
    let dir = start;
    for (;;) {
      if (fs.existsSync(path.join(dir, "company", "COMPANY.md"))) return dir;
      const up = path.dirname(dir);
      if (up === dir) break;
      dir = up;
    }
  }
  throw new Error("Cannot find company/ — set BASEUNICORN_ROOT to the repository root");
}

export function frontMatter(text: string): { data: Record<string, unknown>; body: string } {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: text };
  return { data: (yaml.load(m[1]) as Record<string, unknown>) ?? {}, body: m[2] };
}

const iso = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : v === undefined || v === null ? undefined : String(v));

/** Read company/packs/** live from YAML. */
export function loadPacksFromDisk(dir = path.join(repoRoot(), "company", "packs")): Pack[] {
  const out: Pack[] = [];
  for (const slug of fs.readdirSync(dir).filter((d) => fs.statSync(path.join(dir, d)).isDirectory()).sort()) {
    const { data: fm } = frontMatter(fs.readFileSync(path.join(dir, slug, "PACK.md"), "utf8"));
    const rules: PackRule[] = [];
    const rdir = path.join(dir, slug, "rules");
    if (fs.existsSync(rdir))
      for (const f of fs.readdirSync(rdir).filter((f) => f.endsWith(".yaml")).sort())
        for (const r of (yaml.load(fs.readFileSync(path.join(rdir, f), "utf8")) as Record<string, unknown>[]) ?? [])
          rules.push(PackRule.parse({ ...r, as_of: iso(r.as_of), file: `${slug}/rules/${f}` }));
    out.push(
      Pack.parse({
        slug, name: String(fm.name ?? slug), description: String(fm.description ?? ""), country: String(fm.country ?? "global"),
        category: (fm.category as string | string[]) ?? "all", version: String(fm.version ?? "0.0.0"), as_of: iso(fm.as_of) ?? "",
        maintainer: fm.maintainer ? String(fm.maintainer) : undefined, rules,
      }),
    );
  }
  return out;
}

const SLUG = /^[a-z0-9][a-z0-9-]*$/;

/** Reads company/ from disk, caching each file after the first read. */
export function fileContent(root = repoRoot()): ContentSource {
  const C = path.join(root, "company");
  const cache = new Map<string, unknown>();
  const memo = <T>(key: string, f: () => T): T => {
    if (!cache.has(key)) cache.set(key, f());
    return cache.get(key) as T;
  };
  const read = (p: string) => (fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null);
  return {
    agentBody: (slug) => (SLUG.test(slug) ? memo(`a:${slug}`, () => { const t = read(path.join(C, "agents", slug, "AGENTS.md")); return t ? frontMatter(t).body.trim() : null; }) : null),
    skill: (slug) =>
      SLUG.test(slug)
        ? memo(`s:${slug}`, () => {
            const t = read(path.join(C, "skills", slug, "SKILL.md"));
            if (!t) return null;
            const { data, body } = frontMatter(t);
            return { slug, description: String(data.description ?? ""), status: String(data.status ?? "stub").split(/\s/)[0], body: body.trim() };
          })
        : null,
    packs: () => memo("packs", () => loadPacksFromDisk(path.join(C, "packs"))),
  };
}

let shared: ContentSource | null = null;
export const content = () => (shared ??= fileContent());
