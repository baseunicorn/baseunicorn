import { describe, expect, it } from "vitest";
import { completenessLabel, metricStatus, trustScore, type MetricInput } from "../src/provenance";
import { defaultPolicy, mergePolicy, PolicyError, policyFromStored, resolve } from "../src/data-policy";
import { ChannelAccountInput, brandRevenueMeasure } from "../src/channels";
import { REGISTRY, canShowConnected } from "../src/integrations";
import { entryStage, stageProgress } from "../src/lifecycle";
import { WorkflowDefinition, canTransition, isTerminal, toToolRisk } from "../src/workflow";

const now = new Date("2026-12-04T10:00:00Z");
const hour = 3_600_000;

describe("provenance", () => {
  const ok: MetricInput = { key: "orders", kind: "actual_provider_value", source: "shopify", asOf: new Date(now.getTime() - hour) };
  it("is as weak as its worst input", () => {
    expect(metricStatus([ok], { freshForMs: 2 * hour, now })).toBe("verified");
    expect(metricStatus([ok, { key: "unit_cost", kind: "estimated_profile_default" }], { freshForMs: null, now })).toBe("estimated");
    expect(metricStatus([ok], { freshForMs: hour / 2, now })).toBe("stale");
    expect(metricStatus([ok, { key: "cost", kind: "conflicting" }, { key: "x", kind: "missing" }], { freshForMs: null, now })).toBe("conflict");
    expect(metricStatus([], { freshForMs: null, now })).toBe("missing");
  });
  it("explains itself and scores trust", () => {
    const inputs: MetricInput[] = [ok, { key: "unit_cost", kind: "estimated_profile_default" }];
    expect(completenessLabel({ status: "estimated", inputs })).toBe("estimated — 1 of 2 inputs not verified (unit_cost)");
    expect(trustScore([{ status: "verified" }, { status: "estimated" }, { status: "verified" }, { status: "stale" }])).toBe(50);
  });
});

describe("data policy", () => {
  const p = defaultPolicy();
  const t = new Date("2026-12-01");
  it("agreeing sources resolve; disagreeing ones are flagged, not overwritten", () => {
    expect(resolve("unitCost", p, [{ source: "baseunicorn", value: 100, sourceUpdatedAt: t }, { source: "shopify", value: 100, sourceUpdatedAt: t }], now).status).toBe("resolved");
    const r = resolve("unitCost", p, [{ source: "baseunicorn", value: 100, sourceUpdatedAt: t }, { source: "shopify", value: 120, sourceUpdatedAt: t }], now);
    expect(r.status).toBe("conflict");
  });
  it("prefer_master and manual overrides decide deterministically", () => {
    const r = resolve("productSpecification", p, [{ source: "baseunicorn", value: "v2", sourceUpdatedAt: t }, { source: "shopify", value: "v1", sourceUpdatedAt: t }], now);
    expect(r).toMatchObject({ status: "resolved", value: "v2" });
    const o = resolve("unitCost", p, [{ source: "shopify", value: 120, sourceUpdatedAt: t }, { source: "manual", value: 95, sourceUpdatedAt: t, manualOverride: true }], now);
    expect(o).toMatchObject({ status: "resolved", value: 95, reason: "manual override" });
    const expired = resolve("unitCost", p, [{ source: "shopify", value: 120, sourceUpdatedAt: t }, { source: "manual", value: 95, sourceUpdatedAt: t, manualOverride: true, overrideExpiresAt: t }], now);
    expect(expired.status).toBe("conflict");
  });
});

describe("stored data policy", () => {
  it("a brand with nothing stored gets the default; bad or unknown entries fall back per domain", () => {
    expect(policyFromStored({})).toEqual(defaultPolicy());
    expect(policyFromStored(null)).toEqual(defaultPolicy());
    const p = policyFromStored({ unitCost: { master: "shopify", onConflict: "prefer_master" }, inventory: { master: "my_spreadsheet" }, catalogue: 7, junk: {} });
    expect(p.unitCost).toEqual({ master: "shopify", writeBack: "none", onConflict: "prefer_master" });
    expect(p.inventory).toEqual(defaultPolicy().inventory);
    expect(p.catalogue).toEqual(defaultPolicy().catalogue);
  });
  it("saving merges over the current policy and refuses masters that aren't allowed", () => {
    const p = mergePolicy(defaultPolicy(), { unitCost: { onConflict: "prefer_master" } });
    expect(p.unitCost).toEqual({ master: "baseunicorn", writeBack: "none", onConflict: "prefer_master" });
    expect(p.inventory).toEqual(defaultPolicy().inventory);
    expect(() => mergePolicy(defaultPolicy(), { unitCost: { master: "gpt" } })).toThrow(PolicyError);
    expect(() => mergePolicy(defaultPolicy(), { unitCost: { onConflict: "whatever" } })).toThrow(PolicyError);
    expect(() => mergePolicy(defaultPolicy(), { vibes: {} } as never)).toThrow(PolicyError);
  });
});

describe("channels", () => {
  it("q-com resale books sell-in, never consumer GMV", () => {
    expect(brandRevenueMeasure("platform_purchase_resale")).toBe("sell_in");
    expect(brandRevenueMeasure("direct_consumer_sale")).toBe("consumer_net_sales");
  });
  it("rejects a commercial model that doesn't fit the channel", () => {
    const base = { providerKey: "blinkit", displayName: "Blinkit", settlementCurrency: "INR", timezone: "Asia/Kolkata" };
    expect(ChannelAccountInput.safeParse({ ...base, channelType: "qcommerce", commercialModel: "platform_purchase_resale" }).success).toBe(true);
    expect(ChannelAccountInput.safeParse({ ...base, channelType: "qcommerce", commercialModel: "direct_consumer_sale" }).success).toBe(false);
  });
});

describe("integration registry", () => {
  it("never lets a manual or report-import route look connected", () => {
    for (const r of REGISTRY) if (r.mode === "manual" || r.mode === "report_import") expect(canShowConnected(r.status)).toBe(false);
  });
  it("only Shopify claims anything beyond coming soon / manual today", () => {
    const claimed = REGISTRY.filter((r) => canShowConnected(r.status)).map((r) => r.provider);
    expect(new Set(claimed)).toEqual(new Set(["shopify"]));
  });
});

describe("lifecycle", () => {
  it("live brands start at operate; ideas at validate", () => {
    expect(entryStage("live")).toBe("operate");
    expect(entryStage("idea")).toBe("validate");
  });
  it("done without evidence or sign-off doesn't count", () => {
    expect(stageProgress([{ key: "a", state: "done", evidenceCount: 0, requiresSignOff: false }])).toEqual({ percent: 0, state: "awaiting_review" });
    expect(stageProgress([{ key: "a", state: "done", evidenceCount: 1, requiresSignOff: true }]).state).toBe("awaiting_review");
    expect(
      stageProgress([
        { key: "a", state: "done", evidenceCount: 1, requiresSignOff: true, signedOffBy: "varun" },
        { key: "b", state: "not_applicable", evidenceCount: 0, requiresSignOff: false },
      ]),
    ).toEqual({ percent: 100, state: "complete" });
    expect(stageProgress([{ key: "a", state: "blocked", evidenceCount: 0, requiresSignOff: false }]).state).toBe("blocked");
  });
});

describe("workflow contract", () => {
  const def = {
    key: "inventory.replenishment",
    version: 1,
    outcome: "Don't let a fast-selling SKU go out of stock",
    triggers: [{ kind: "event", eventType: "inventory.low_cover" }],
    steps: [
      { key: "calc", actor: "deterministic", risk: "analysis" },
      { key: "po", actor: "provider_action", risk: "money_or_legal", tool: "draft_po" },
    ],
  };
  it("requires verification on external writes", () => {
    expect(WorkflowDefinition.safeParse(def).success).toBe(false);
    const fixed = { ...def, steps: [def.steps[0], { ...def.steps[1], verify: "supplier confirmation recorded" }] };
    expect(WorkflowDefinition.safeParse(fixed).success).toBe(true);
  });
  it("maps spec risk classes onto the enforced tool risk", () => {
    expect(toToolRisk("money_or_legal")).toEqual({ risk: "irreversible", external: true, moneyOrLegal: true });
    expect(toToolRisk("draft").risk).toBe("write");
  });
  it("never blind-retries an unknown outcome", () => {
    expect(canTransition("unknown_outcome", "running")).toBe(false);
    expect(canTransition("unknown_outcome", "needs_reconciliation")).toBe(true);
    expect(isTerminal("succeeded")).toBe(true);
    expect(canTransition("succeeded", "running")).toBe(false);
  });
});
