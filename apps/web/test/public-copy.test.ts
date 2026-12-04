import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Copy rules for public pages (docs/launch/MARKETING_SITE_V2.md, CLAUDE rule 14): never claim a tool is
 * "Connected" from marketing copy, never advertise the deferred desktop app, no hype words.
 * Signed-in app (app/app), API routes and cockpit components are out of scope.
 */
const ROOT = join(__dirname, "..");
const SKIP = [/^app\/app\//, /^app\/api\//, /^components\/cockpit\//];
const BANNED: [RegExp, string][] = [
  [/\bConnected\b/, "\"Connected\" (status text comes from core/integrations.ts)"],
  [/desktop app/i, "the desktop app (deferred, D-V2-1)"],
  [/AI departments?/i, "\"AI departments\""],
  [/\bseamless(ly)?\b/i, "\"seamless\""],
  [/AI-powered/i, "\"AI-powered\""],
  [/revolutionar/i, "\"revolutionary\""],
  [/<em[\s>]|\bitalic\b/, "italics (docs/launch/DESIGN.md: emphasis is colour or weight only)"],
];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.(tsx?|mdx?)$/.test(f) ? [p] : [];
  });
}

describe("public copy", () => {
  const list = [...files(join(ROOT, "app")), ...files(join(ROOT, "components")), ...files(join(ROOT, "lib"))]
    .map((p) => relative(ROOT, p))
    .filter((p) => !SKIP.some((r) => r.test(p)));

  it("scans the public pages", () => expect(list.length).toBeGreaterThan(30));

  for (const [re, what] of BANNED)
    it(`never says ${what}`, () => {
      const hits = list.flatMap((p) =>
        readFileSync(join(ROOT, p), "utf8")
          .split("\n")
          .map((line, i) => ({ p, i: i + 1, line }))
          .filter(({ line }) => re.test(line) && !/^\s*(\/\/|\*|\/\*)/.test(line)),
      );
      expect(hits.map((h) => `${h.p}:${h.i}`)).toEqual([]);
    });
});
