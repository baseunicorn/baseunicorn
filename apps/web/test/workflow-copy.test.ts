import { describe, expect, it } from "vitest";
import { RUN_PACK_V1, WAVE_2 } from "@baseunicorn/core/workflow-catalog";
import { WAVE_2_TITLES, WORKFLOW_COPY, WORKFLOWS } from "../lib/workflow-copy";
import { traceOf, workflowAvailability } from "../lib/availability";

describe("workflow copy", () => {
  it("covers every Run Pack v1 workflow and nothing else", () => {
    expect(Object.keys(WORKFLOW_COPY).sort()).toEqual(RUN_PACK_V1.map((w) => w.key).sort());
    expect(WORKFLOWS).toHaveLength(RUN_PACK_V1.length);
    expect(new Set(WORKFLOWS.map((w) => w.slug)).size).toBe(WORKFLOWS.length);
  });
  it("labels every step, and no step that doesn't exist", () => {
    for (const w of WORKFLOWS) expect(Object.keys(w.steps).sort(), w.key).toEqual(w.def.steps.map((s) => s.key).sort());
  });
  it("titles every Wave 2 workflow and nothing else", () => {
    expect(Object.keys(WAVE_2_TITLES).sort()).toEqual([...WAVE_2].sort());
  });
  it("keeps titles short (≤ 4 words)", () => {
    for (const w of WORKFLOWS) expect(w.title.split(/\s+/).length, w.title).toBeLessThanOrEqual(4);
  });
});

describe("honest availability", () => {
  it("only the morning brief is early access today (Shopify is beta, the rest are coming soon)", () => {
    const early = WORKFLOWS.filter((w) => workflowAvailability(w.def).status === "early").map((w) => w.key);
    expect(early).toEqual(["brief.morning"]);
  });
  it("names what a building workflow is waiting for", () => {
    const ndr = workflowAvailability({ requiredCapabilities: ["shiprocket", "messaging", "costs"] });
    expect(ndr.status).toBe("building");
    expect(ndr.needs.map((n) => [n.name, n.ready, n.label])).toEqual([
      ["Shiprocket", false, "Coming soon"],
      ["WhatsApp", false, "Coming soon"],
      ["Your product costs", false, "Coming soon"],
    ]);
  });
  it("puts 'You approve' before every automated consequential write", () => {
    for (const w of WORKFLOWS) {
      const rows = traceOf(w.def.steps, w.steps);
      rows.forEach((r, i) => {
        if (r.kind === "acts") expect(rows[i - 1]?.kind, `${w.key}: ${r.text}`).toBe("approve");
      });
    }
    const cod = traceOf(WORKFLOWS.find((w) => w.key === "orders.cod-risk")!.def.steps, WORKFLOW_COPY["orders.cod-risk"].steps);
    expect(cod.map((r) => r.kind)).toEqual(["checks", "drafts", "approve", "acts", "approve", "acts"]);
  });
});
