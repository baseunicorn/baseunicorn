import { describe, expect, it } from "vitest";
import { generateKit } from "../lib/kit/generate";
import { KitInput } from "../lib/schemas";

describe("generateKit (engine only)", () => {
  it("builds all idea sections fast and sensibly", async () => {
    const input = KitInput.parse({ path: "idea", idea: "Protein coffee for gym-goers", country: "IN", category: "supplements", targetPrice: 899, budget: 400000 });
    const t = Date.now();
    const sections = [];
    for await (const s of generateKit(input, { useAI: false, skipNetwork: true })) sections.push(s);
    expect(Date.now() - t).toBeLessThan(2000);
    expect(sections.map((s) => s.key).sort()).toEqual(["channels", "compliance", "costing", "launch", "names", "positioning", "spec", "summary", "suppliers"]);
    const costing = sections.find((s) => s.key === "costing")!.data as { mrp: number; channels: { key: string; netRevenue: number }[] };
    expect(costing.mrp).toBe(899);
    const d2c = costing.channels.find((c) => c.key === "d2c")!;
    expect(d2c.netRevenue).toBeCloseTo((899 * 0.9) / 1.18, 1);
    expect(sections.every((s) => s.markdown.length > 20)).toBe(true);
  });

  it("brand path leads with an audit and runs the label check", async () => {
    const input = KitInput.parse({ path: "brand", productName: "Ashwagandha gummies", brandName: "Calmora", country: "IN", category: "wellness-ayurveda", mrp: 599, rtoRate: 28, codShare: 70, claims: "Reduces stress, cures insomnia", label: { net_quantity: "60", unit: "gummies", mrp: 599 } });
    const sections = [];
    for await (const s of generateKit(input, { useAI: false, skipNetwork: true })) sections.push(s);
    expect(sections[0].key).toBe("audit");
    const audit = sections[0].data as { score: number; items: { area: string; status: string }[] };
    expect(audit.items.find((i) => i.area === "RTO risk")?.status).toBe("bad");
    expect(audit.items.find((i) => i.area === "Claims")?.status).toBe("bad");
    const compliance = sections.find((s) => s.key === "compliance")!.data as { labelCheck: { verdict: string } | null };
    expect(compliance.labelCheck?.verdict).toBe("BLOCKED");
  });

  it("works for a country without a pack", async () => {
    const input = KitInput.parse({ path: "idea", idea: "Linen co-ords", country: "US", category: "fashion" });
    const sections = [];
    for await (const s of generateKit(input, { useAI: false, skipNetwork: true })) sections.push(s);
    const c = sections.find((s) => s.key === "compliance")!.data as { warnings: string[] };
    expect(c.warnings[0]).toMatch(/pack coming soon/);
    expect(sections.find((s) => s.key === "channels")!.markdown).not.toContain("Quick commerce");
  });
});
