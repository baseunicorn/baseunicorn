import { afterEach, describe, expect, it } from "vitest";
import { amazonSnapshot } from "../src/audit/fetch";
import { runRules } from "../src/audit/rules";
import { checkLabel, matchClaims, PACKS, setPacks } from "../src/compliance";
import type { Pack, PackRule } from "../src/schemas";

const ORIGINAL = PACKS;
afterEach(() => setPacks(ORIGINAL));

const rule = (id: string) => PACKS.flatMap((p) => p.rules).find((r) => r.id === id)!;
const claims = (id: string, text: string) => matchClaims(rule(id), text);

/** The live listing that scored 67/100 with the claim missed (Dec 2026). */
const proteinCoffee = amazonSnapshot({
  title: "Brewfuel Protein Coffee with Whey, Instant Coffee Powder, 500 g",
  bullets: [
    "Boosts immunity and burns fat fast",
    "20 g protein per serving",
    "Made with Arabica coffee",
  ],
  description: "Mix one scoop in 200 ml milk.",
  price: 899,
  mrp: 1199,
  rating: 3.9,
  reviewCount: 41,
  imageCount: 4,
});

const clean = amazonSnapshot({
  title: "Brewfuel Protein Coffee with Whey, Instant Coffee Powder, 500 g, 25 Servings",
  bullets: [
    "20 g protein per serving from whey protein concentrate",
    "Made with Arabica coffee and no added sugar",
    "Mix one scoop in 200 ml cold milk or water",
    "Ingredients: whey protein concentrate, instant coffee, cocoa, stevia",
    "Packed in India; FSSAI Lic. No. 11223344556677",
  ],
  description: "A high-protein iced coffee for busy mornings. Store in a cool, dry place.",
  price: 899,
  mrp: 1199,
});

describe("claims rules in the India food & supplements pack", () => {
  it("every claims rule is cited: source URL, as_of date and regulation reference", () => {
    const rules = PACKS.flatMap((p) => p.rules).filter((r) => r.check === "claims-scan");
    expect(rules.map((r) => r.id)).toEqual(["IN-FSSAI-CLM-001", "IN-FSSAI-CLM-002", "IN-FSSAI-CLM-003", "IN-FSSAI-CLM-004", "IN-FSSAI-CLM-005", "IN-FSSAI-CLM-006"]);
    for (const r of rules) {
      expect(r.source).toMatch(/^https:\/\/(www\.)?fssai\.gov\.in\//);
      expect(r.as_of).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(r.citation).toMatch(/Reg\. /);
      expect(r.patterns?.length).toBeGreaterThan(0);
      expect(r.fix).toContain("{match}");
    }
  });
  it("matches the claim types it is for", () => {
    expect(claims("IN-FSSAI-CLM-001", "Helps cure diabetes naturally. Controls blood sugar. Anti-cancer herbs.")).toEqual(["cure diabetes", "Controls blood sugar", "Anti-cancer"]);
    expect(claims("IN-FSSAI-CLM-001", "Reduces the risk of heart disease")).toEqual([]); // risk-reduction wording is not a treatment claim pattern
    expect(claims("IN-FSSAI-CLM-002", "Boosts immunity. An immunity booster that strengthens your immune system.")).toEqual(["Boosts immunity", "immunity booster", "strengthens your immune system"]);
    expect(claims("IN-FSSAI-CLM-003", "Burns fat fast! Best fat burner for weight loss; lose 5 kg")).toEqual(["Burns fat fast", "fat burner", "weight loss", "lose 5 kg"]);
    expect(claims("IN-FSSAI-CLM-004", "Doctor recommended. Approved by 500 dermatologists.")).toEqual(["Doctor recommended", "Approved by 500 dermatologists"]);
    expect(claims("IN-FSSAI-CLM-005", "Clinically proven formula")).toEqual(["Clinically proven"]);
    expect(claims("IN-FSSAI-CLM-006", "100% natural and home-made with natural goodness")).toEqual(["100% natural", "home-made", "natural goodness"]);
  });
  it("does not match ordinary product copy", () => {
    const copy = "20 g protein per serving. Reduced fat. No added sugar. Treat yourself to a cold coffee. Made with natural flavours. Pure whey isolate. Cured in oak barrels. Prevents clumping. Supports muscle recovery.";
    for (const r of PACKS.flatMap((p) => p.rules).filter((x) => x.check === "claims-scan")) expect({ id: r.id, hits: matchClaims(r, copy) }).toEqual({ id: r.id, hits: [] });
  });
  it("the label checker uses the same rules on declared claims", () => {
    const res = checkLabel(["in-food-supplements"], { product_name: "X", claims: ["Boosts immunity"] }, { category: "supplements" });
    const f = res.findings.find((x) => x.rule_id === "IN-FSSAI-CLM-002");
    expect(f).toMatchObject({ status: "fail", verified: true });
    expect(f?.fix).toContain('Remove "Boosts immunity"');
    expect(res.findings.find((x) => x.rule_id === "IN-FSSAI-CLM-003")?.status).toBe("pass");
  });
});

describe("store audit claims check", () => {
  it("flags the protein-coffee listing: immunity and fat-burning claims, high severity, phrase, fix and source", () => {
    const { findings } = runRules(proteinCoffee, { country: "IN", category: "supplements" });
    const immunity = findings.find((f) => f.id === "claim-IN-FSSAI-CLM-002");
    const fat = findings.find((f) => f.id === "claim-IN-FSSAI-CLM-003");
    expect(immunity).toMatchObject({ area: "compliance", severity: "high" });
    expect(immunity?.evidence).toContain('"Boosts immunity"');
    expect(immunity?.fix).toMatch(/^Remove "Boosts immunity"\./);
    expect(fat).toMatchObject({ area: "compliance", severity: "high" });
    expect(fat?.evidence).toContain('"burns fat fast"');
    expect(fat?.evidence).toMatch(/Reg\. 5\(13\)\(c\)/);
    expect(fat?.fix).toMatch(/^Remove "burns fat fast"\./);
    expect(fat?.fix).toContain("Source: https://www.fssai.gov.in/");
    expect(fat?.evidence).not.toMatch(/unverified/);
    // Risky claims lead the report.
    expect(findings[0].id).toMatch(/^claim-/);
  });
  it("also flags it when the category is food & beverage (same India pack)", () => {
    const { findings } = runRules(proteinCoffee, { country: "IN", category: "food-beverage" });
    expect(findings.filter((f) => f.id.startsWith("claim-")).map((f) => f.id)).toEqual(["claim-IN-FSSAI-CLM-002", "claim-IN-FSSAI-CLM-003"]);
  });
  it("does not flag a clean listing", () => {
    const { findings } = runRules(clean, { country: "IN", category: "supplements" });
    expect(findings.filter((f) => f.id.startsWith("claim-"))).toEqual([]);
  });
  it("runs no claims rules where no pack covers the country", () => {
    const { findings } = runRules(proteinCoffee, { country: "US", category: "supplements" });
    expect(findings.some((f) => f.id.startsWith("claim-"))).toBe(false);
  });
  it("an unverified claims rule says so and is never high", () => {
    const fake: PackRule = { id: "IN-TEST-CLM-999", title: "Test claim", severity: "blocker", check: "claims-scan", status: "unverified", patterns: ["\\bfast\\b"], fix: 'Remove "{match}".' };
    setPacks(ORIGINAL.map((p): Pack => (p.slug === "in-food-supplements" ? { ...p, rules: [...p.rules, fake] } : p)));
    const f = runRules(proteinCoffee, { country: "IN", category: "supplements" }).findings.find((x) => x.id === "claim-IN-TEST-CLM-999");
    expect(f?.severity).toBe("medium");
    expect(f?.title).toMatch(/^Unverified rule: /);
    expect(f?.evidence).toMatch(/unverified in our pack: confirm it with a regulatory consultant/);
  });
});
