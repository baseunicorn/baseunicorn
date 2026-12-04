/**
 * Reads company/ into the compiled `baseunicorn/v1` shape and checks it (ARCHITECTURE §9).
 * Used by `pnpm content:check` / `pnpm content:build` (scripts/content.ts) and by fileContent().
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import * as yaml from "js-yaml";
import { Cron } from "croner";
import type { z } from "zod";
import { parseCondition } from "../condition";
import { CORE_EVENT_TYPES } from "../events";
import { CONNECTOR_LIMIT, PLAN_ORDER, planAtLeast, toolMinPlan } from "../plans";
import { PackRule } from "../schemas";
import { frontMatter } from "./frontmatter";
import {
  AgentFrontMatter, CompanyFrontMatter, CONTENT_SCHEMA, PackFrontMatter, RuleFile, SkillFrontMatter, TeamFrontMatter,
  type CompiledAgent, type CompiledContent, type CompiledPack, type CompiledSkill, type TeamFrontMatter as Team,
} from "./schema";

export type Problem = { file: string; message: string };
const fmt = (p: Problem) => `${p.file}: ${p.message}`;
export const formatProblems = (ps: Problem[]) => ps.map(fmt).join("\n");

const dirs = (p: string) => (fs.existsSync(p) ? fs.readdirSync(p, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort() : []);
const issues = (e: z.ZodError) => e.issues.map((i) => `${i.path.length ? i.path.join(".") + ": " : ""}${i.message}`).join("; ");
const sha = (v: unknown) => crypto.createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 12);

/**
 * Parse company/ under `root`. Files that fail their schema are reported in `problems` and left out;
 * cross-file rules are checked separately by checkContent().
 */
export function readCompany(root: string): { content: CompiledContent; problems: Problem[] } {
  const C = path.join(root, "company");
  const problems: Problem[] = [];
  const rel = (p: string) => path.relative(root, p);

  function load<S extends z.ZodTypeAny>(file: string, schema: S, slug?: string): { data: z.infer<S>; body: string } | null {
    if (!fs.existsSync(file)) return problems.push({ file: rel(file), message: "missing file" }), null;
    let parsed: { data: Record<string, unknown>; body: string };
    try {
      parsed = frontMatter(fs.readFileSync(file, "utf8"));
    } catch (e) {
      return problems.push({ file: rel(file), message: `bad YAML front-matter: ${(e as Error).message.split("\n")[0]}` }), null;
    }
    const r = schema.safeParse(parsed.data);
    if (!r.success) return problems.push({ file: rel(file), message: issues(r.error) }), null;
    if (slug && (r.data as { slug: string }).slug !== slug) problems.push({ file: rel(file), message: `slug "${(r.data as { slug: string }).slug}" must match its folder name "${slug}"` });
    return { data: r.data, body: parsed.body };
  }

  const companyFile = path.join(C, "COMPANY.md");
  const company = load(companyFile, CompanyFrontMatter);

  const teams: Team[] = [];
  for (const slug of dirs(path.join(C, "teams"))) {
    const t = load(path.join(C, "teams", slug, "TEAM.md"), TeamFrontMatter, slug);
    if (t) teams.push(t.data);
  }
  const teamOf = new Map<string, string>();
  for (const t of teams) for (const a of [t.manager, ...t.members]) teamOf.set(a, teamOf.has(a) ? `${teamOf.get(a)},${t.slug}` : t.slug);

  const agents: CompiledAgent[] = [];
  for (const slug of dirs(path.join(C, "agents"))) {
    const a = load(path.join(C, "agents", slug, "AGENTS.md"), AgentFrontMatter, slug);
    if (!a) continue;
    const body = a.body.trim();
    agents.push({ ...a.data, body, mission: body.match(/## Mission\n+([^\n]+)/)?.[1]?.trim() ?? "", team: teamOf.get(slug) ?? "", contentVersion: sha({ ...a.data, body }) });
  }

  const skills: CompiledSkill[] = [];
  for (const slug of dirs(path.join(C, "skills"))) {
    const s = load(path.join(C, "skills", slug, "SKILL.md"), SkillFrontMatter, slug);
    if (s) skills.push({ ...s.data, body: s.body.trim() });
  }

  const packs: CompiledPack[] = [];
  for (const slug of dirs(path.join(C, "packs"))) {
    const p = load(path.join(C, "packs", slug, "PACK.md"), PackFrontMatter, slug);
    if (!p) continue;
    const rules: CompiledPack["rules"] = [];
    const rdir = path.join(C, "packs", slug, "rules");
    for (const f of fs.existsSync(rdir) ? fs.readdirSync(rdir).filter((f) => f.endsWith(".yaml")).sort() : []) {
      const file = path.join(rdir, f);
      let raw: unknown;
      try {
        raw = yaml.load(fs.readFileSync(file, "utf8")) ?? [];
      } catch (e) {
        problems.push({ file: rel(file), message: `bad YAML: ${(e as Error).message.split("\n")[0]}` });
        continue;
      }
      const r = RuleFile.safeParse(raw);
      if (!r.success) {
        problems.push({ file: rel(file), message: issues(r.error) });
        continue;
      }
      for (const rule of r.data) rules.push(PackRule.parse({ ...rule, file: `${slug}/rules/${f}` }));
    }
    packs.push({ ...p.data, body: p.body.trim(), rules });
  }

  return {
    content: {
      schema: CONTENT_SCHEMA,
      company: company ? { ...company.data, body: company.body.trim() } : { name: "", description: "", slug: "missing", schema: CONTENT_SCHEMA, version: "0.0.0", license: "", body: "" },
      agents, teams, skills, packs,
    },
    problems,
  };
}

/** Anthropic tool names: letters, digits, `_` and `-`, up to 64 characters (no dots). */
const TOOL_NAME = /^[a-zA-Z0-9_-]{1,64}$/;

export type CheckOptions = {
  /** Tools in the core registry. */
  builtTools: ReadonlySet<string>;
  /** Tools named in content but not built yet (tools/planned.ts). */
  plannedTools: ReadonlySet<string>;
};

export type CheckReport = {
  errors: Problem[];
  /** agent slug → planned (not yet built) tools it names */
  plannedUse: Record<string, string[]>;
  skillStatus: Record<string, number>;
};

/** Cross-file rules from ARCHITECTURE §9 plus consistency checks. `errors` empty = content is good. */
export function checkContent(c: CompiledContent, o: CheckOptions): CheckReport {
  const errors: Problem[] = [];
  const err = (file: string, message: string) => errors.push({ file, message });
  const aFile = (s: string) => `company/agents/${s}/AGENTS.md`;
  const sFile = (s: string) => `company/skills/${s}/SKILL.md`;

  const agents = new Map(c.agents.map((a) => [a.slug, a]));
  const skills = new Map(c.skills.map((s) => [s.slug, s]));
  const packs = new Map(c.packs.map((p) => [p.slug, p]));
  const events = new Set<string>([...CORE_EVENT_TYPES, ...c.packs.flatMap((p) => p.events)]);

  for (const name of o.plannedTools) if (o.builtTools.has(name)) err("packages/core/src/tools/planned.ts", `"${name}" is built now; remove it from PLANNED_TOOLS`);
  const checkTool = (file: string, t: string) => {
    if (!TOOL_NAME.test(t)) return err(file, `tool "${t}" is not a valid tool name (letters, digits, _ and - only; use shopify_update_price, not shopify.update_price)`), false;
    if (!o.builtTools.has(t) && !o.plannedTools.has(t)) return err(file, `unknown tool "${t}": not in the core registry or in PLANNED_TOOLS`), false;
    return true;
  };

  // skills
  for (const s of c.skills) {
    for (const p of s.packs) if (!packs.has(p)) err(sFile(s.slug), `unknown pack "${p}"`);
    for (const t of s.tools) checkTool(sFile(s.slug), t);
  }

  // agents
  const plannedUse: Record<string, string[]> = {};
  const roots = c.agents.filter((a) => a.manager === null);
  if (roots.length !== 1) err("company/agents", `exactly one agent must have manager: null (the Brand CEO); found ${roots.map((a) => a.slug).join(", ") || "none"}`);
  for (const a of c.agents) {
    const f = aFile(a.slug);
    if (a.manager !== null && !agents.has(a.manager)) err(f, `manager "${a.manager}" is not an agent`);
    for (const s of a.skills) if (!skills.has(s)) err(f, `missing skill "${s}" (no company/skills/${s}/SKILL.md)`);
    for (const t of a.tools) {
      if (!checkTool(f, t)) continue;
      if (o.plannedTools.has(t)) (plannedUse[a.slug] ??= []).push(t);
      const need = toolMinPlan(t);
      if (!planAtLeast(a.plan, need)) err(f, `plan "${a.plan}" is below the "${need}" plan that tool "${t}" needs; raise the agent's plan or drop the tool`);
    }
    for (const s of a.skills) for (const t of skills.get(s)?.tools ?? []) if (!a.tools.includes(t)) err(f, `skill "${s}" uses tool "${t}", which this agent does not have`);
    if (!a.team) err(f, "agent is not in any team (add it to a TEAM.md manager or members)");
    else if (a.team.includes(",")) err(f, `agent is in more than one team (${a.team})`);
    const keys = new Set<string>();
    a.triggers.forEach((t, i) => {
      const where = `triggers[${i}]`;
      if (t.on && !events.has(t.on)) err(f, `${where}: unknown event "${t.on}". Known: ${[...events].sort().join(", ")}`);
      if (t.cron) {
        try {
          new Cron(t.cron, { paused: true });
          if (t.cron.trim().split(/\s+/).length !== 5) throw new Error("use 5 fields: minute hour day month weekday");
        } catch (e) {
          err(f, `${where}: invalid cron "${t.cron}" (${(e as Error).message})`);
        }
      }
      if (t.when) {
        try {
          parseCondition(t.when);
        } catch (e) {
          err(f, `${where}: ${(e as Error).message}`);
        }
      }
      const key = triggerKey(a.slug, t);
      if (keys.has(key)) err(f, `${where}: duplicate trigger (same ${t.on ? "event and condition" : "schedule"} as an earlier one)`);
      keys.add(key);
    });
  }

  // each plan's agents together must fit the plan's connector limit
  for (const plan of PLAN_ORDER) {
    const limit = CONNECTOR_LIMIT[plan];
    if (limit === null) continue;
    const used = [...new Set(c.agents.filter((a) => planAtLeast(plan, a.plan)).flatMap((a) => a.connectors))].sort();
    if (used.length > limit) err("company/agents", `the ${plan} plan allows ${limit} connectors but its agents need ${used.length} (${used.join(", ")}); move an agent up a plan or drop a connector`);
  }

  // manager cycles
  for (const a of c.agents) {
    const seen = [a.slug];
    let cur = a.manager;
    while (cur && agents.has(cur)) {
      if (seen.includes(cur)) {
        if (cur === a.slug) err(aFile(a.slug), `manager cycle: ${[...seen, cur].join(" → ")}`);
        break;
      }
      seen.push(cur);
      cur = agents.get(cur)!.manager;
    }
  }

  // teams
  for (const t of c.teams) {
    const f = `company/teams/${t.slug}/TEAM.md`;
    for (const m of [t.manager, ...t.members]) if (!agents.has(m)) err(f, `unknown agent "${m}"`);
    for (const m of t.members) {
      const mgr = agents.get(m)?.manager;
      if (agents.has(m) && mgr !== t.manager) err(f, `member "${m}" reports to "${mgr}", not to the team manager "${t.manager}"`);
    }
  }

  // packs
  for (const p of c.packs) {
    const f = `company/packs/${p.slug}/PACK.md`;
    for (const s of p.skills) if (!skills.has(s)) err(f, `missing skill "${s}"`);
    const ids = new Set<string>();
    for (const r of p.rules) {
      const rf = `company/packs/${r.file}`;
      if (ids.has(r.id)) err(rf, `duplicate rule id ${r.id}`);
      ids.add(r.id);
      if (r.status === "verified" && !(r.source && r.as_of)) err(rf, `rule ${r.id} is verified but has no ${!r.source ? "source" : "as_of"}; cite it or mark it unverified`);
      if (r.check?.trim() === "claims-scan") {
        if (!r.patterns?.length || !r.fix) err(rf, `claims rule ${r.id} needs patterns and fix`);
        for (const pat of r.patterns ?? []) {
          try {
            new RegExp(pat, "i");
          } catch {
            err(rf, `claims rule ${r.id} has an invalid pattern: ${pat}`);
          }
        }
      }
    }
  }

  const skillStatus: Record<string, number> = {};
  for (const s of c.skills) skillStatus[s.status] = (skillStatus[s.status] ?? 0) + 1;
  return { errors, plannedUse, skillStatus };
}

/** Stable identity of a content trigger within an agent (hire.ts upserts by it). */
export const triggerKey = (agentSlug: string, t: { on?: string; cron?: string; when?: string }) =>
  `content:${agentSlug}:${t.on ? `on:${t.on}${t.when ? `:${t.when.replace(/\s+/g, " ").trim()}` : ""}` : `cron:${t.cron!.replace(/\s+/g, " ").trim()}`}`;
