import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CARDS } from "@baseunicorn/core/workflows";

describe("workflow dashboard cards", () => {
  it("every workflow card's dashboard card is registered", () => {
    // Read the registry as text: importing it would pull server components (and the database) into the test.
    const registry = readFileSync(join(import.meta.dirname, "../components/workflows/cards/index.tsx"), "utf8");
    for (const c of CARDS) expect(registry, c.tell.dashboardCard).toMatch(new RegExp(`^\\s*"?${c.tell.dashboardCard}"?: \\w+Card,`, "m"));
  });
});
