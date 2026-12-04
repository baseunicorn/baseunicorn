import { describe, expect, it } from "vitest";
import { RUN_PACK_V1, WAVE_2 } from "../src/workflow-catalog";
import { REGISTRY } from "../src/integrations";

describe("Run Pack v1 catalogue", () => {
  it("has 12 workflows with unique keys", () => {
    expect(RUN_PACK_V1).toHaveLength(12);
    const keys = [...RUN_PACK_V1.map((w) => w.key), ...WAVE_2];
    expect(new Set(keys).size).toBe(keys.length);
  });
  it("only depends on known providers or the two internal capabilities", () => {
    const known = new Set([...REGISTRY.map((r) => r.provider), "costs", "messaging"]);
    for (const w of RUN_PACK_V1) for (const c of w.requiredCapabilities) expect(known.has(c), `${w.key} → ${c}`).toBe(true);
  });
  it("never lets an agent perform an external write itself", () => {
    for (const w of RUN_PACK_V1)
      for (const s of w.steps)
        if (s.actor === "agent") expect(["read", "analysis", "draft"]).toContain(s.risk);
  });
});
