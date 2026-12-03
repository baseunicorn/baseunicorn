import { describe, expect, it } from "vitest";
import { checkClaims, checkLabel, requiredLicences } from "../src/compliance";
import type { LabelJson } from "../src/schemas";

const PACKS = ["global-packaged-goods", "in-food-supplements"];

const good: LabelJson = {
  product_name: "Whey Protein Isolate — Chocolate",
  brand: "Vitalo",
  net_quantity: "1",
  unit: "kg",
  mrp: 2499,
  manufacturer: { name: "Example Nutrition Pvt Ltd", address: "Plot 12, Industrial Area, Bengaluru 560058" },
  batch: "VB2412",
  mfg_date: "Nov 2026",
  expiry_date: "Oct 2028",
  ingredients: ["Whey protein isolate", "Cocoa powder", "Sucralose (INS 955)"],
  allergens: ["Milk"],
  nutrition: { energy_kcal: 380, protein_g: 88 },
  claims: ["25 g protein per serve"],
  veg_symbol: "green",
  fssai_license_number: "10019043002345",
  country_of_origin: "India",
  customer_care: { phone: "+91 80 0000 0000", email: "care@example.com" },
  warnings: ["HEALTH SUPPLEMENT", "NOT FOR MEDICINAL USE", "Do not exceed the recommended daily usage"],
  usage: "Mix 1 scoop (30 g) in 200 ml water once daily",
};

describe("check_label", () => {
  it("passes a complete supplement label", () => {
    const r = checkLabel(PACKS, good, { listing: { country_of_origin: "India" }, category: "supplements" });
    expect(r.summary.fail).toBe(0);
    expect(r.verdict).toBe("PASS");
    for (const f of r.findings) {
      if (f.pack !== "global-packaged-goods") expect(f.source).toMatch(/^https?:\/\//);
      expect(f.status).not.toBe("pass (llm-assessed)");
    }
  });

  it("asks for fixes when only unverified rules fail", () => {
    const r = checkLabel(PACKS, { ...good, customer_care: undefined }, { category: "supplements" });
    expect(r.verdict).toBe("FIX REQUIRED");
    expect(r.findings.find((f) => f.rule_id === "IN-LM-001")?.status).toBe("fail");
    expect(r.findings.find((f) => f.rule_id === "IN-LM-2026-001")?.status).toBe("unknown"); // no listing given
  });

  it("blocks when a verified FSSAI blocker fails", () => {
    const r = checkLabel(PACKS, { ...good, veg_symbol: undefined, fssai_license_number: "12345" }, { category: "supplements" });
    expect(r.verdict).toBe("BLOCKED");
    const fssai = r.findings.find((f) => f.rule_id === "IN-FSSAI-LBL-001");
    expect(fssai?.status).toBe("fail");
    expect(fssai?.evidence).toContain("14 digits");
    expect(r.findings.find((f) => f.rule_id === "IN-FSSAI-LBL-002")?.status).toBe("fail");
  });

  it("blocks a label with no allergen declaration (FSS L&D Reg. 5(14))", () => {
    const r = checkLabel(PACKS, { ...good, allergens: undefined }, { category: "supplements" });
    expect(r.findings.find((f) => f.rule_id === "IN-FSSAI-LBL-005")?.status).toBe("fail");
    expect(r.verdict).toBe("BLOCKED");
  });

  it("does not accept Best before in place of Expiry/Use by (FSS L&D Reg. 5(10))", () => {
    const r = checkLabel(PACKS, { ...good, expiry_date: undefined, best_before: "Oct 2028" }, { category: "supplements" });
    expect(r.findings.find((f) => f.rule_id === "IN-FSSAI-LBL-006")?.status).toBe("fail");
    expect(r.verdict).toBe("BLOCKED");
  });

  it("blocks when a baseline blocker fails", () => {
    const r = checkLabel(PACKS, { ...good, batch: undefined, mfg_date: undefined, expiry_date: undefined }, { category: "supplements" });
    expect(r.verdict).toBe("BLOCKED");
    expect(r.findings.find((f) => f.rule_id === "GL-LBL-004")?.status).toBe("fail");
  });

  it("flags disease claims", () => {
    const r = checkLabel(PACKS, { ...good, claims: ["Cures diabetes"] }, { category: "supplements" });
    expect(r.findings.find((f) => f.rule_id === "GL-CLM-001")?.status).toBe("fail");
    expect(checkClaims(["Boosts immunity", "Treats arthritis"])[1].risk).toBe("high");
  });

  it("skips category-specific rules for other categories", () => {
    const r = checkLabel(PACKS, { ...good, warnings: undefined }, { category: "food-beverage" });
    expect(r.findings.find((f) => f.rule_id === "IN-FSSAI-NUTRA-001")?.status).toBe("pass");
  });

  it("lists licences with sources", () => {
    const l = requiredLicences(PACKS);
    expect(l.length).toBeGreaterThan(3);
    expect(l.every((x) => x.source && x.as_of)).toBe(true);
  });
});
