#!/usr/bin/env node
// Compiles ../company (packs, teams, agents, skills) and ../mcp/supplier-graph/seed into JSON the web app
// can bundle. The output in lib/generated/ is committed so the web app also builds on its own
// (e.g. a Vercel deploy that uploads only web/). Run from anywhere: `node web/scripts/sync-company.mjs`.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as yaml from "js-yaml";

const here = path.dirname(fileURLToPath(import.meta.url));
const web = path.resolve(here, "..");
const root = path.resolve(web, "..");
const C = path.join(root, "company");
const OUT = path.join(web, "lib", "generated");

if (!fs.existsSync(C)) {
  console.log("[sync-company] ../company not found — keeping committed lib/generated/*.json");
  process.exit(0);
}
fs.mkdirSync(OUT, { recursive: true });

function frontMatter(file) {
  const text = fs.readFileSync(file, "utf8");
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: text };
  return { data: yaml.load(m[1]) ?? {}, body: m[2] };
}
const dirs = (p) => fs.readdirSync(p, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();

// ---- packs
const packs = [];
for (const slug of dirs(path.join(C, "packs"))) {
  const pdir = path.join(C, "packs", slug);
  const { data } = frontMatter(path.join(pdir, "PACK.md"));
  const rules = [];
  const rdir = path.join(pdir, "rules");
  if (fs.existsSync(rdir)) {
    for (const f of fs.readdirSync(rdir).filter((f) => f.endsWith(".yaml")).sort()) {
      for (const r of yaml.load(fs.readFileSync(path.join(rdir, f), "utf8")) ?? []) {
        rules.push({ ...r, as_of: r.as_of ? String(r.as_of instanceof Date ? r.as_of.toISOString().slice(0, 10) : r.as_of) : undefined, file: `${slug}/rules/${f}` });
      }
    }
  }
  const asOf = data.as_of instanceof Date ? data.as_of.toISOString().slice(0, 10) : String(data.as_of ?? "");
  packs.push({ slug, name: data.name ?? slug, description: data.description ?? "", country: String(data.country ?? "global"), category: data.category ?? "all", version: String(data.version ?? "0.0.0"), as_of: asOf, maintainer: data.maintainer, rules });
}
fs.writeFileSync(path.join(OUT, "packs.json"), JSON.stringify(packs, null, 1));

// ---- company inventory
const skills = {};
for (const s of dirs(path.join(C, "skills"))) {
  const { data } = frontMatter(path.join(C, "skills", s, "SKILL.md"));
  skills[s] = { slug: s, description: String(data.description ?? ""), status: String(data.status ?? "stub").split(/\s/)[0], approval: data.approval ? String(data.approval) : null };
}
const agents = {};
for (const a of dirs(path.join(C, "agents"))) {
  const { data, body } = frontMatter(path.join(C, "agents", a, "AGENTS.md"));
  const mission = (body.match(/## Mission\n([^\n]+)/) || [])[1] ?? "";
  agents[a] = { slug: a, name: data.name, title: data.title, reportsTo: data.reportsTo ?? null, skills: data.skills ?? [], mission };
}
const teams = [];
for (const t of dirs(path.join(C, "teams"))) {
  const { data } = frontMatter(path.join(C, "teams", t, "TEAM.md"));
  const slugOf = (ref) => path.basename(path.dirname(ref));
  const manager = slugOf(data.manager);
  const members = [manager, ...(data.includes ?? []).map(slugOf)];
  teams.push({ slug: data.slug ?? t, name: data.name, description: data.description, manager, agents: members.map((m) => agents[m]).filter(Boolean) });
}
const ORDER = ["leadership", "strategy", "product", "sourcing", "regulatory", "brand", "commerce", "growth", "cx", "fulfilment", "finance", "data"];
teams.sort((a, b) => ORDER.indexOf(a.slug) - ORDER.indexOf(b.slug));
const { data: company } = frontMatter(path.join(C, "COMPANY.md"));
const statusCounts = Object.values(skills).reduce((acc, s) => ((acc[s.status] = (acc[s.status] ?? 0) + 1), acc), {});
fs.writeFileSync(
  path.join(OUT, "company.json"),
  JSON.stringify({ name: company.name, slug: company.slug, version: String(company.version), teams, skills, counts: { teams: teams.length, agents: Object.keys(agents).length, skills: Object.keys(skills).length, skillStatus: statusCounts } }, null, 1),
);

// ---- supplier seed directory
const csvPath = path.join(root, "mcp", "supplier-graph", "seed", "suppliers.csv");
const suppliers = [];
if (fs.existsSync(csvPath)) {
  const lines = fs.readFileSync(csvPath, "utf8").split(/\r?\n/).filter((l) => l.trim());
  const header = parseCsvLine(lines.shift());
  lines.forEach((line, i) => {
    const cells = parseCsvLine(line);
    const row = Object.fromEntries(header.map((h, j) => [h, (cells[j] ?? "").trim()]));
    suppliers.push({
      id: `sup_${String(i + 1).padStart(3, "0")}`,
      name: row.name, type: row.type, categories: row.categories ? row.categories.split("|").map((s) => s.trim()) : [],
      city: row.city || undefined, state: row.state || undefined, country: row.country || "IN",
      gstin: row.gstin || undefined, licence_type: row.licence_type || undefined, licence_no: row.licence_no || undefined,
      moq_note: row.moq_note || undefined, contact_url: row.contact_url || undefined,
      verified: row.verified || "unverified", source: row.source || undefined,
    });
  });
}
fs.writeFileSync(path.join(OUT, "suppliers.json"), JSON.stringify(suppliers, null, 1));

function parseCsvLine(line) {
  const out = []; let cur = ""; let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
    else if (ch === '"') q = true; else if (ch === ",") { out.push(cur); cur = ""; } else cur += ch;
  }
  out.push(cur); return out;
}

console.log(`[sync-company] packs=${packs.length} rules=${packs.reduce((n, p) => n + p.rules.length, 0)} teams=${teams.length} agents=${Object.keys(agents).length} skills=${Object.keys(skills).length} suppliers=${suppliers.length}`);
