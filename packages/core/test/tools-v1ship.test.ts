import { describe, expect, it } from "vitest";
import { categoryBySlug, countryByCode } from "../src/catalog";
import { buildCostModel } from "../src/kit/costing";
import { registry } from "../src/tools";

const ctx = {} as never;

describe("cost_to_mrp", () => {
  it("returns the deterministic cost model for the inputs it was given", async () => {
    const tool = registry.get("cost_to_mrp")!;
    expect(tool.risk).toBe("read");
    const input = tool.input.parse({ country: "in", category: "supplements", mrp: 1999, product_cost: 320, packaging_cost: 60, cod_share: 40, rto_rate: 20, ad_share: 25 });
    const out = (await tool.run(input, ctx)) as { channels: { key: string; cm2: number; verdict: string }[]; unit: { landed: number } };
    const m = buildCostModel({ country: countryByCode("IN"), category: categoryBySlug("supplements"), mrp: 1999, productCost: 320, packagingCost: 60, codShare: 40, rtoRate: 20, adShare: 25 });
    expect(out.unit.landed).toBe(m.unit.landed);
    expect(out.channels.map((c) => [c.key, c.cm2, c.verdict])).toEqual(m.channels.map((c) => [c.key, c.cm2, c.verdict]));
  });

  it("rejects an unknown category instead of silently using a default", () => {
    expect(registry.get("cost_to_mrp")!.input.safeParse({ country: "IN", category: "rockets", mrp: 100 }).success).toBe(false);
  });
});

describe("send_supplier_message", () => {
  it("is an external write in its own autonomy group, so every send asks the founder by default", () => {
    const tool = registry.get("send_supplier_message")!;
    expect(tool).toMatchObject({ risk: "write", external: true, group: "supplier_messages" });
  });
});
