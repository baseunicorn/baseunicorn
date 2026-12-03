import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as yaml from "js-yaml";
import { Pack, PackRule } from "@baseunicorn/core/schemas";

export const repoRoot = () => process.env.BASEUNICORN_ROOT ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

const iso = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : v === undefined || v === null ? undefined : String(v));

/** Read company/packs/** live from YAML (so edits apply without a rebuild). */
export function loadPacksFromDisk(dir = path.join(repoRoot(), "company", "packs")): Pack[] {
  const out: Pack[] = [];
  for (const slug of fs.readdirSync(dir).filter((d) => fs.statSync(path.join(dir, d)).isDirectory()).sort()) {
    const md = fs.readFileSync(path.join(dir, slug, "PACK.md"), "utf8");
    const fm = (yaml.load(md.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "") ?? {}) as Record<string, unknown>;
    const rules: PackRule[] = [];
    const rdir = path.join(dir, slug, "rules");
    if (fs.existsSync(rdir))
      for (const f of fs.readdirSync(rdir).filter((f) => f.endsWith(".yaml")).sort())
        for (const r of (yaml.load(fs.readFileSync(path.join(rdir, f), "utf8")) as Record<string, unknown>[]) ?? [])
          rules.push(PackRule.parse({ ...r, as_of: iso(r.as_of), file: `${slug}/rules/${f}` }));
    out.push(Pack.parse({ slug, name: String(fm.name ?? slug), description: String(fm.description ?? ""), country: String(fm.country ?? "global"), category: (fm.category as string | string[]) ?? "all", version: String(fm.version ?? "0.0.0"), as_of: iso(fm.as_of) ?? "", maintainer: fm.maintainer ? String(fm.maintainer) : undefined, rules }));
  }
  return out;
}
