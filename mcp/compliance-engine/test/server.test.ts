import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { makeServer } from "../src/index";

async function connect() {
  const [a, b] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "0" });
  await Promise.all([makeServer().connect(a), client.connect(b)]);
  return client;
}
const parse = (r: unknown) => JSON.parse((r as { content: { text: string }[] }).content[0].text);

const base = {
  product_name: "Whey Isolate", net_quantity: "1", unit: "kg", mrp: 2499, manufacturer: { name: "X Pvt Ltd", address: "Bengaluru" },
  batch: "B1", mfg_date: "Nov 2026", expiry_date: "Oct 2028", ingredients: ["Whey"], allergens: ["Milk"], nutrition: { protein_g: 88 },
  veg_symbol: "green", fssai_license_number: "10019043002345", country_of_origin: "India", customer_care: { phone: "1800" },
  warnings: ["HEALTH SUPPLEMENT", "NOT FOR MEDICINAL USE"], usage: "1 scoop daily",
};

describe("compliance-engine MCP", () => {
  it("lists tools", async () => {
    const c = await connect();
    const { tools } = await c.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual(["check_claims", "check_label", "compliance_calendar", "list_packs", "required_licences"]);
  });
  it("pass / fix / blocked on 3 sample labels", async () => {
    const c = await connect();
    const call = (label_json: Record<string, unknown>) => c.callTool({ name: "check_label", arguments: { country: "IN", category: "supplements", label_json, listing: { country_of_origin: "India" } } }).then(parse);
    expect((await call(base)).verdict).toBe("PASS");
    expect((await call({ ...base, customer_care: undefined })).verdict).toBe("FIX REQUIRED"); // fails only unverified rules
    expect((await call({ ...base, veg_symbol: undefined })).verdict).toBe("BLOCKED"); // IN-FSSAI-LBL-002 is verified
    const blocked = await call({ ...base, product_name: undefined });
    expect(blocked.verdict).toBe("BLOCKED");
    for (const f of blocked.findings) expect(f).toHaveProperty("as_of");
  });
  it("required licences carry sources", async () => {
    const c = await connect();
    const r = parse(await c.callTool({ name: "required_licences", arguments: { country: "IN", category: "supplements", turnover: 5_000_000, channels: ["Amazon"] } }));
    expect(r.licences.length).toBeGreaterThan(3);
    expect(r.notes.length).toBe(2);
  });
});
