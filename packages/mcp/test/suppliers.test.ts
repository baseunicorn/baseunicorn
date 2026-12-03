import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { loadSuppliers, makeServer, validateGstin } from "../src/servers/suppliers";

const parse = (r: unknown) => JSON.parse((r as { content: { text: string }[] }).content[0].text);
async function connect() {
  const [a, b] = InMemoryTransport.createLinkedPair();
  const c = new Client({ name: "t", version: "0" });
  await Promise.all([makeServer().connect(a), c.connect(b)]);
  return c;
}

describe("supplier-graph", () => {
  it("loads the seed", () => expect(loadSuppliers().length).toBeGreaterThan(5));
  it("validates GSTIN check digits", () => {
    expect(validateGstin("27AAPFU0939F1ZV").valid).toBe(true);
    expect(validateGstin("27AAPFU0939F1ZX").valid).toBe(false);
    expect(validateGstin("hello").valid).toBe(false);
  });
  it("search returns registries + discovery links, never scraped results", async () => {
    const c = await connect();
    const r = parse(await c.callTool({ name: "search_suppliers", arguments: { need: "lab", category: "supplements" } }));
    expect(r.results.some((s: { name: string }) => s.name.includes("NABL"))).toBe(true);
    expect(r.discovery_links[0].url).toContain("indiamart");
  });
  it("drafts RFQs awaiting approval", async () => {
    const c = await connect();
    const r = parse(await c.callTool({ name: "draft_rfq", arguments: { sku_id: "sku_1", supplier_ids: ["sup_001"], product: "Whey isolate 1 kg", spec: "Chocolate, 30 g serve", volumes: [1000, 3000, 10000] } }));
    expect(r.rfq.status).toBe("awaiting_approval");
    expect(r.rfq.messages).toHaveLength(2);
  });
});
