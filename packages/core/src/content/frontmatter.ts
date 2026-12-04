import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as yaml from "js-yaml";

/** The repo root (holds company/). BASEUNICORN_ROOT overrides; otherwise walk up from this file and from cwd. */
export function repoRoot(): string {
  if (process.env.BASEUNICORN_ROOT) return path.resolve(process.env.BASEUNICORN_ROOT);
  let here: string | null = null;
  try {
    here = path.dirname(fileURLToPath(import.meta.url));
  } catch {
    /* bundled (Next): import.meta.url isn't a file URL; cwd still works */
  }
  for (const start of [here, process.cwd()].filter((x): x is string => Boolean(x))) {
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

/** Splits `---\nyaml\n---\nbody`. Throws on invalid YAML. */
export function frontMatter(text: string): { data: Record<string, unknown>; body: string } {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: text };
  return { data: (yaml.load(m[1]) as Record<string, unknown>) ?? {}, body: m[2] };
}
