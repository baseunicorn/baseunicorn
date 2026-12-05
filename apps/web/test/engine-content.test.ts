import { describe, expect, it } from "vitest";
import compiled from "@baseunicorn/core/generated/content.json";
import { contentFrom } from "@baseunicorn/core/content";
import { CompiledContent } from "@baseunicorn/core/content/schema";

// The serverless engine runs agents from the content compiled into the web build (lib/cockpit webContent): there is
// no company/ folder in a Vercel function. This is the same construction.
describe("engine content in the web build", () => {
  it("has every agent body and the skills the hired team uses", () => {
    const c = contentFrom(() => CompiledContent.parse(compiled));
    for (const slug of ["brand-ceo", "chief-of-staff", "inventory-planner", "support-agent", "logistics-coordinator", "accountant", "performance-marketer"]) {
      expect(c.agentBody(slug)?.length ?? 0, slug).toBeGreaterThan(100);
    }
    expect(c.skill("morning-brief")?.body.length).toBeGreaterThan(100);
  });
});
