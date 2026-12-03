import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { capabilities, currentMode } from "../src/runtime";

const ROOT = path.resolve(__dirname, "../../..");
const CODE = /\.(ts|tsx|js|mjs|cjs)$/;
const SKIP = new Set(["node_modules", ".next", ".git", "generated", "archive", "dist"]);

function* codeFiles(dir: string): Generator<string> {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* codeFiles(p);
    else if (CODE.test(e.name)) yield p;
  }
}

describe("runtime capabilities", () => {
  it("defaults to selfhost and rejects unknown modes", () => {
    expect(currentMode({})).toBe("selfhost");
    expect(currentMode({ BASEUNICORN_MODE: "desktop" })).toBe("desktop");
    expect(() => currentMode({ BASEUNICORN_MODE: "laptop" })).toThrow(/BASEUNICORN_MODE/);
  });

  it("matches ARCHITECTURE §10.2", () => {
    expect(capabilities("cloud")).toMatchObject({ auth: "email", billing: true, aiKey: "platform", webhooks: true, pollEvery: null, storage: "s3", notify: "email", multiTenant: true, catchUp: false, workers: 4 });
    expect(capabilities("desktop")).toMatchObject({ auth: "local-owner", billing: false, aiKey: "user", webhooks: false, pollEvery: 600_000, storage: "local", notify: "os", multiTenant: false, catchUp: true, workers: 2 });
    expect(capabilities("selfhost")).toMatchObject({ auth: "email", billing: false, aiKey: "user", webhooks: true, storage: "local", notify: "email", multiTenant: false, catchUp: false });
  });

  it("only core/src/runtime.ts reads the mode", () => {
    const allowed = path.join(ROOT, "packages/core/src/runtime.ts");
    const offenders: string[] = [];
    for (const dir of ["apps", "packages", "scripts"]) {
      const abs = path.join(ROOT, dir);
      if (!fs.existsSync(abs)) continue;
      for (const f of codeFiles(abs)) {
        if (f === allowed || f.includes(`${path.sep}test${path.sep}`)) continue;
        const src = fs.readFileSync(f, "utf8");
        if (/BASEUNICORN_MODE|currentMode\s*\(/.test(src)) offenders.push(path.relative(ROOT, f));
      }
    }
    expect(offenders, "Read capabilities via caps() instead of the mode").toEqual([]);
  });
});
