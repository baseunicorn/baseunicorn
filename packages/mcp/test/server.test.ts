import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { BUILTIN_TOOLS, defineTool, makeRegistry } from "@baseunicorn/core/tools";
import { z } from "zod";
import { makeServer, type ServerOptions } from "../src/server";

async function connect(opts: ServerOptions = {}) {
  const [a, b] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "0" });
  await Promise.all([makeServer(opts).connect(a), client.connect(b)]);
  return client;
}
const parse = (r: unknown) => JSON.parse((r as { content: { text: string }[] }).content[0].text);

const base = {
  product_name: "Whey Isolate", net_quantity: "1", unit: "kg", mrp: 2499, manufacturer: { name: "X Pvt Ltd", address: "Bengaluru" },
  batch: "B1", mfg_date: "Nov 2026", expiry_date: "Oct 2028", ingredients: ["Whey"], allergens: ["Milk"], nutrition: { protein_g: 88 },
  veg_symbol: "green", fssai_license_number: "10019043002345", country_of_origin: "India", customer_care: { phone: "1800" },
  warnings: ["HEALTH SUPPLEMENT", "NOT FOR MEDICINAL USE"], usage: "1 scoop daily",
};

describe("baseunicorn MCP server", () => {
  it("lists only brandless reference tools when no brand is set", async () => {
    const { tools } = await (await connect()).listTools();
    const names = tools.map((t) => t.name).sort();
    expect(names).toEqual(["check_claims", "check_label", "compliance_calendar", "cost_to_mrp", "list_packs", "read_pack_rules", "read_skill", "required_licences", "search_suppliers", "verify_gstin", "verify_licence"]);
    expect(tools.find((t) => t.name === "check_label")!.inputSchema.type).toBe("object");
  });

  it("runs the compliance tool: pass / fix / blocked on 3 sample labels", async () => {
    const c = await connect();
    const check = (label_json: Record<string, unknown>) => c.callTool({ name: "check_label", arguments: { country: "IN", category: "supplements", label_json, listing: { country_of_origin: "India" } } }).then(parse);
    expect((await check(base)).verdict).toBe("PASS");
    expect((await check({ ...base, customer_care: undefined })).verdict).toBe("FIX REQUIRED"); // fails only unverified rules
    expect((await check({ ...base, veg_symbol: undefined })).verdict).toBe("BLOCKED"); // IN-FSSAI-LBL-002 is verified
    const blocked = await check({ ...base, product_name: undefined });
    expect(blocked.verdict).toBe("BLOCKED");
    for (const f of blocked.findings) expect(f).toHaveProperty("as_of");
  });

  it("supplier search returns registries and discovery links; GSTIN check digits", async () => {
    const c = await connect();
    const r = parse(await c.callTool({ name: "search_suppliers", arguments: { need: "lab", category: "supplements" } }));
    expect(r.results.some((s: { name: string }) => s.name.includes("NABL"))).toBe(true);
    expect(r.discovery_links[0].url).toContain("indiamart");
    expect(parse(await c.callTool({ name: "verify_gstin", arguments: { gstin: "27AAPFU0939F1ZV" } })).valid).toBe(true);
    expect(parse(await c.callTool({ name: "verify_gstin", arguments: { gstin: "27AAPFU0939F1ZX" } })).valid).toBe(false);
  });

  it("rejects bad input and never exports irreversible or task-bound tools", async () => {
    const danger = defineTool({ name: "danger", description: "x", input: z.object({}), risk: "irreversible", brandless: true, summarize: () => "x", run: async () => "boom" });
    const c = await connect({ brandId: "any", tools: makeRegistry([...BUILTIN_TOOLS, danger]) });
    const names = (await c.listTools()).tools.map((t) => t.name);
    for (const n of ["danger", "create_task", "ask_founder", "complete_task", "comment"]) expect(names).not.toContain(n);
    expect(names).toContain("upsert_sku");
    const bad = await c.callTool({ name: "check_claims", arguments: { claims: [] } });
    expect(bad.isError).toBe(true);
  });
});
