/**
 * pnpm content:check — validate company/ (baseunicorn/v1, ARCHITECTURE §9). Exit 1 with one line per problem.
 * pnpm content:build — check, then write packages/core/generated/{content,company,packs,suppliers}.json.
 * Options: --root <dir> checks another tree that holds a company/ folder (used by the broken-fixture test).
 */
import fs from "node:fs";
import path from "node:path";
import { checkContent, formatProblems, readCompany } from "../packages/core/src/content/compile";
import { repoRoot } from "../packages/core/src/content/frontmatter";
import type { CompiledContent } from "../packages/core/src/content/schema";
import { BUILTIN_TOOLS } from "../packages/core/src/tools/index";
import { PLANNED_TOOL_NAMES } from "../packages/core/src/tools/planned";

const [cmd, ...args] = process.argv.slice(2);
if (cmd !== "check" && cmd !== "build") {
  console.error("usage: content.ts check|build [--root <dir>]");
  process.exit(2);
}
const rootArg = args.indexOf("--root");
const root = rootArg >= 0 ? path.resolve(args[rootArg + 1]) : repoRoot();

const { content, problems } = readCompany(root);
const report = checkContent(content, { builtTools: new Set(BUILTIN_TOOLS.map((t) => t.name)), plannedTools: PLANNED_TOOL_NAMES });
const all = [...problems, ...report.errors];
const status = Object.entries(report.skillStatus).map(([k, v]) => `${k} ${v}`).join(", ");
console.log(`[content] ${content.agents.length} agents, ${content.teams.length} teams, ${content.skills.length} skills (${status}), ${content.packs.length} packs, ${content.packs.reduce((n, p) => n + p.rules.length, 0)} rules`);
const planned = Object.entries(report.plannedUse);
if (planned.length) {
  console.log(`[content] not built yet (tools/planned.ts):`);
  for (const [a, ts] of planned) console.log(`  ${a}: ${ts.join(", ")}`);
}
if (all.length) {
  console.error(`[content] ${all.length} problem${all.length === 1 ? "" : "s"}:\n${formatProblems(all)}`);
  process.exit(1);
}
console.log("[content] OK");
if (cmd === "build") build(content, root);

function build(c: CompiledContent, root: string) {
  const OUT = path.join(root, "packages", "core", "generated");
  fs.mkdirSync(OUT, { recursive: true });
  const write = (name: string, data: unknown) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1));

  write("content.json", c);

  // packs.json: what the compliance engine bundles
  write("packs.json", c.packs.map(({ body: _b, skills: _s, events: _e, ...p }) => p));

  // company.json: the web app's org chart and skill inventory (small: no bodies)
  const agents = new Map(c.agents.map((a) => [a.slug, a]));
  const ORDER = ["leadership", "strategy", "product", "sourcing", "regulatory", "brand", "commerce", "growth", "cx", "fulfilment", "finance", "data"];
  const teams = [...c.teams]
    .sort((a, b) => ORDER.indexOf(a.slug) - ORDER.indexOf(b.slug))
    .map((t) => ({
      slug: t.slug, name: t.name, description: t.description, manager: t.manager,
      agents: [t.manager, ...t.members].map((m) => agents.get(m)).filter((a) => a !== undefined)
        .map((a) => ({ slug: a.slug, name: a.name, title: a.title, reportsTo: a.manager, skills: a.skills, mission: a.mission, plan: a.plan })),
    }));
  const skills = Object.fromEntries(c.skills.map((s) => [s.slug, { slug: s.slug, description: s.description, status: s.status, approval: s.approval }]));
  const skillStatus = c.skills.reduce<Record<string, number>>((acc, s) => ((acc[s.status] = (acc[s.status] ?? 0) + 1), acc), {});
  write("company.json", { name: c.company.name, slug: c.company.slug, version: c.company.version, teams, skills, counts: { teams: teams.length, agents: c.agents.length, skills: c.skills.length, skillStatus } });

  // suppliers.json: the public seed directory
  const csv = path.join(root, "packages", "core", "data", "suppliers.csv");
  const suppliers = fs.existsSync(csv) ? parseSuppliers(fs.readFileSync(csv, "utf8")) : [];
  write("suppliers.json", suppliers);
  console.log(`[content] wrote content.json, company.json, packs.json, suppliers.json (${suppliers.length} suppliers) to ${path.relative(process.cwd(), OUT) || "."}`);
}

function parseSuppliers(text: string) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const header = parseCsvLine(lines.shift() ?? "");
  return lines.map((line, i) => {
    const cells = parseCsvLine(line);
    const row = Object.fromEntries(header.map((h, j) => [h, (cells[j] ?? "").trim()]));
    const opt = (v: string) => v || undefined;
    return {
      id: `sup_${String(i + 1).padStart(3, "0")}`,
      name: row.name, type: row.type, categories: row.categories ? row.categories.split("|").map((s) => s.trim()) : [],
      city: opt(row.city), state: opt(row.state), country: row.country || "IN",
      gstin: opt(row.gstin), licence_type: opt(row.licence_type), licence_no: opt(row.licence_no),
      moq_note: opt(row.moq_note), contact_url: opt(row.contact_url),
      verified: row.verified || "unverified", source: opt(row.source),
    };
  });
}

function parseCsvLine(line: string) {
  const out: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) {
      if (ch === '"' && line[i + 1] === '"') (cur += '"'), i++;
      else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") out.push(cur), (cur = "");
    else cur += ch;
  }
  out.push(cur);
  return out;
}
