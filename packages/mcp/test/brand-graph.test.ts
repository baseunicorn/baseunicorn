import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { makeServer } from "../src/servers/brand-graph";

const parse = (r: unknown) => JSON.parse((r as { content: { text: string }[] }).content[0].text);

// Needs a Postgres with the core schema pushed (CI provides one). Skipped when DATABASE_URL is unset.
describe.skipIf(!process.env.DATABASE_URL)("brand-graph", () => {
  it("round-trips brand, sku, claim, decision and kpis", async () => {
    const [a, b] = InMemoryTransport.createLinkedPair();
    const c = new Client({ name: "t", version: "0" });
    await Promise.all([makeServer().connect(a), c.connect(b)]);
    const call = (name: string, args: Record<string, unknown>) => c.callTool({ name, arguments: args }).then(parse);
    const brand = await call("create_brand", { name: "Vitalo", country: "IN", category: "supplements", currency: "INR", channels: ["d2c"] });
    expect(brand.channels).toEqual(["d2c"]);
    const sku = await call("upsert_sku", { brand_id: brand.id, sku: { code: "WPI-1KG", name: "Whey 1 kg", mrp: 2499, spec: { protein_g: 25 } } });
    expect(sku.spec.protein_g).toBe(25);
    await call("add_claim", { brand_id: brand.id, claim: "25 g protein per serve", source_url: "https://example.com/coa.pdf", as_of: "2026-12-02" });
    expect((await call("list_claims", { brand_id: brand.id })).claims).toHaveLength(1);
    await call("record_decision", { brand_id: brand.id, title: "CM", decision: "Pick CM A", rationale: "Lowest landed cost", approved_by: "board" });
    expect((await call("get_kpis", { brand_id: brand.id })).note).toMatch(/No KPI/);
    const check = await call("save_label_check", { brand_id: brand.id, sku_id: sku.id, findings: [], verdict: "PASS" });
    expect(check.verdict).toBe("PASS");
    expect(sku.mrpMinor).toBe(249900);
    await call("record_kpis", { brand_id: brand.id, period: "2026-12", kpis: { revenue: 100000, rto_pct: 18 } });
    expect((await call("get_kpis", { brand_id: brand.id })).rto_pct).toBe(18);
  });
});
