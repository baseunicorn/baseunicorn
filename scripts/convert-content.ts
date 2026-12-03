/**
 * One-off converter: rewrites company/ from the legacy front-matter (agents with `reportsTo`, teams with
 * `manager`/`includes` file paths) to `baseunicorn/v1` (ARCHITECTURE §9). Markdown bodies are kept byte for byte.
 * Safe to re-run: files already in v1 are left alone.  Usage: `pnpm exec tsx scripts/convert-content.ts`
 *
 * Mechanical choices (see docs/DECISIONS.md, Phase 2):
 *  - agent `plan`: starter for the core-ops teams in ARCHITECTURE §1.4 (leadership, CX, fulfilment, finance, data)
 *    plus the two §7.4 ops agents that sit in other teams (inventory-planner, performance-marketer); growth otherwise.
 *  - agent `tools`: get_brand + every tool its skills name; skill `tools`: built-in tools named in `backticks` in its body.
 *  - skill `name`: the body's first "# Heading"; `slug`: the folder name.
 *  - pack `skills`: skills that list a non-global pack.
 */
import fs from "node:fs";
import path from "node:path";
import * as yaml from "js-yaml";
import { frontMatter, repoRoot } from "../packages/core/src/content/index";
import { BUILTIN_TOOLS, WORK_TOOL_NAMES } from "../packages/core/src/tools/index";

const STARTER = new Set(["brand-ceo", "chief-of-staff", "cx-lead", "support-agent", "ops-lead", "logistics-coordinator", "finance-lead", "accountant", "data-analyst", "inventory-planner", "performance-marketer"]);
const GLOBAL_PACK = "global-packaged-goods";
const TOOL_NAMES = new Set(BUILTIN_TOOLS.map((t) => t.name).filter((n) => !WORK_TOOL_NAMES.has(n)));

const C = path.join(repoRoot(), "company");
const dirs = (p: string) => fs.readdirSync(p, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
const slugOfRef = (ref: string) => path.basename(path.dirname(ref));
let changed = 0;

function rewrite(file: string, convert: (fm: Record<string, unknown>, body: string) => Record<string, unknown> | null) {
  const { data, body } = frontMatter(fs.readFileSync(file, "utf8"));
  const next = convert(data, body);
  if (!next) return;
  const fm = yaml.dump(next, { lineWidth: -1, noRefs: true, quotingType: '"' });
  fs.writeFileSync(file, `---\n${fm}---\n${body}`);
  changed++;
}

// ---- skills first: agents inherit their skills' tools
const skillTools = new Map<string, string[]>();
const packSkills = new Map<string, string[]>();
for (const slug of dirs(path.join(C, "skills"))) {
  const file = path.join(C, "skills", slug, "SKILL.md");
  rewrite(file, (fm, body) => {
    const named = [...body.matchAll(/`(?:[\w-]+\.)?([a-z][a-z0-9_]*)`/g)].map((m) => m[1]).filter((n) => TOOL_NAMES.has(n));
    const tools = [...new Set(named)].sort();
    skillTools.set(slug, (fm.tools as string[] | undefined) ?? tools);
    for (const p of (fm.packs as string[]) ?? []) if (p !== GLOBAL_PACK) packSkills.set(p, [...(packSkills.get(p) ?? []), slug]);
    if (fm.slug) return null;
    const heading = body.match(/^#\s+(.+)$/m)?.[1]?.trim();
    return {
      name: heading ?? String(fm.name),
      slug,
      description: fm.description,
      status: String(fm.status).split(/\s/)[0],
      packs: fm.packs ?? [],
      tools,
      approval: String(fm.approval ?? "none"),
      ...(fm.source ? { source: fm.source } : {}),
      ...(fm.reviewed_by ? { reviewed_by: fm.reviewed_by } : {}),
    };
  });
}

// ---- agents
for (const slug of dirs(path.join(C, "agents"))) {
  rewrite(path.join(C, "agents", slug, "AGENTS.md"), (fm) => {
    if (fm.slug) return null;
    const skills = (fm.skills as string[]) ?? [];
    const tools = [...new Set(["get_brand", ...skills.flatMap((s) => skillTools.get(s) ?? [])])].sort();
    return {
      name: fm.name,
      slug,
      title: fm.title,
      manager: fm.reportsTo ?? null,
      tier: "smart",
      plan: STARTER.has(slug) ? "starter" : "growth",
      skills,
      tools,
      connectors: [],
      triggers: [],
    };
  });
}

// ---- teams
for (const slug of dirs(path.join(C, "teams"))) {
  rewrite(path.join(C, "teams", slug, "TEAM.md"), (fm) => {
    if (!String(fm.manager ?? "").includes("/")) return null;
    return {
      name: fm.name,
      slug: fm.slug ?? slug,
      description: fm.description,
      manager: slugOfRef(String(fm.manager)),
      members: ((fm.includes as string[]) ?? []).map(slugOfRef),
      tags: fm.tags ?? [],
    };
  });
}

// ---- packs
for (const slug of dirs(path.join(C, "packs"))) {
  rewrite(path.join(C, "packs", slug, "PACK.md"), (fm) => {
    if (fm.slug) return null;
    const { name, description, country, category, version, maintainer } = fm;
    const as_of = fm.as_of instanceof Date ? fm.as_of.toISOString().slice(0, 10) : fm.as_of;
    return {
      name, slug, description, country, category, version, as_of,
      ...(maintainer ? { maintainer } : {}),
      skills: (packSkills.get(slug) ?? []).sort(),
      events: [],
    };
  });
}

// ---- company
rewrite(path.join(C, "COMPANY.md"), (fm) => (fm.schema === "baseunicorn/v1" ? null : { ...fm, schema: "baseunicorn/v1" }));

console.log(`[convert-content] rewrote ${changed} files`);
