import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { runFreeTool } from "../src/free/index";
import { checkPalette, contrastRatio, FONT_PAIRS, MOODS, PALETTES, brandSheetSvg, monogramSvg, runIdentity, wordmarkSvg } from "../src/free/identity";
import type { StructuredCall } from "../src/free/model";
import { pronounceability, runNames, screenName } from "../src/free/names";
import { candidateDomains, memoryCache, parseRdap, runDomain, serverFor, type Fetcher } from "../src/free/rdap";
import { runTrademark, similarity } from "../src/free/trademark";

const fx = (f: string) => readFileSync(new URL(`./fixtures/rdap/${f}`, import.meta.url), "utf8");
const json = (f: string) => JSON.parse(fx(f));

describe("RDAP parsing", () => {
  it("reads a taken .com with registration date and registrar", () => {
    const a = parseRdap(200, json("com-taken.json"), true);
    expect(a).toMatchObject({ status: "taken", registeredOn: "1997-09-15", registrar: "MarkMonitor Inc." });
  });
  it("reads a taken .in from the NIXI registry", () => {
    const a = parseRdap(200, json("in-taken.json"), true);
    expect(a.status).toBe("taken");
    expect(a.registeredOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  it("404 from the registry means available", () => {
    expect(parseRdap(404, null, true).status).toBe("available");
  });
  it("404 from rdap.org (no RDAP service for the TLD) is unknown, never available", () => {
    expect(JSON.parse(fx("rdaporg-404.txt")).title).toMatch(/No RDAP service/);
    expect(parseRdap(404, null, false).status).toBe("unknown");
  });
  it("429 and 5xx are unknown", () => {
    expect(parseRdap(429, null, true).status).toBe("unknown");
    expect(parseRdap(503, null, true).status).toBe("unknown");
  });
  it("finds the registry server from the IANA bootstrap (co.uk → uk, de → none)", () => {
    const b = json("iana-dns.json");
    expect(serverFor(b, "x.com")).toMatch(/verisign/);
    expect(serverFor(b, "x.co.uk")).toMatch(/nominet/);
    expect(serverFor(b, "x.de")).toBeNull();
  });
  it("checks .com, the country TLD and 2 alternates, and caches answers", async () => {
    expect(candidateDomains("Vital Pulse", "IN").map((c) => c.domain)).toEqual(["vitalpulse.com", "vitalpulse.in", "getvitalpulse.com", "vitalpulse.shop"]);
    const calls: string[] = [];
    const fetcher: Fetcher = async (url) => {
      calls.push(url);
      if (url.includes("data.iana.org")) return new Response(fx("iana-dns.json"), { status: 200 });
      if (url.endsWith("/domain/vitalpulse.com")) return new Response(fx("com-taken.json"), { status: 200 });
      return new Response("", { status: 404 });
    };
    const cache = memoryCache();
    const out = await runDomain({ name: "Vital Pulse", country: "DE" }, { fetcher, cache });
    const by = Object.fromEntries(out.checks.map((c) => [c.domain, c.status]));
    expect(by).toEqual({ "vitalpulse.com": "taken", "vitalpulse.de": "unknown", "getvitalpulse.com": "available", "vitalpulse.shop": "available" });
    expect(calls.some((u) => u.includes(".de"))).toBe(false); // .de has no RDAP: never queried, never "available"
    const n = calls.length;
    const again = await runDomain({ name: "Vital Pulse", country: "DE" }, { fetcher, cache });
    expect(calls.length).toBe(n);
    expect(again.checks.every((c) => c.cached)).toBe(true);
  });
  it("network failure gives unknown, not available", async () => {
    const fetcher: Fetcher = async () => {
      throw new Error("offline");
    };
    const out = await runDomain({ name: "Zorvo", country: "IN" }, { fetcher, cache: memoryCache() });
    expect(out.checks.every((c) => c.status === "unknown")).toBe(true);
  });
});

describe("contrast and identity", () => {
  it("computes WCAG ratios", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBe(21);
    expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.48, 1);
    expect(contrastRatio("#ffffff", "#ffffff")).toBe(1);
  });
  it("every shipped palette passes 4.5:1 on the pairs a brand uses", () => {
    for (const p of PALETTES) {
      const c = checkPalette(p);
      expect(c.ok, `${p.id} ${JSON.stringify(c.contrast)}`).toBe(true);
    }
  });
  it("rejects a palette with low contrast", () => {
    expect(checkPalette({ id: "x", name: "x", primary: "#9ad0c2", accent: "#ffffff", ink: "#999999", paper: "#ffffff", muted: "#aaaaaa" }).ok).toBe(false);
  });
  it("every mood references real palettes and OFL font pairs", () => {
    for (const m of Object.values(MOODS)) {
      for (const id of m.palettes) expect(PALETTES.some((p) => p.id === id)).toBe(true);
      for (const id of m.fonts) expect(FONT_PAIRS.find((f) => f.id === id)?.licence).toBe("OFL-1.1");
    }
  });
  it("builds identity and escapes SVG text", () => {
    const out = runIdentity({ name: "Tom & <Co>", category: "beauty", country: "IN" });
    expect(out.palettes).toHaveLength(3);
    expect(out.initials).toBe("T&");
    const p = out.palettes[0];
    const f = out.fonts[0];
    for (const svg of [wordmarkSvg(out.name, f, p), monogramSvg(out.initials, f, p), brandSheetSvg(out)]) {
      expect(svg.startsWith("<svg")).toBe(true);
      expect(svg).not.toContain("<Co>");
    }
  });
});

describe("names", () => {
  it("scores pronounceability", () => {
    expect(pronounceability("Lumora")).toBeGreaterThan(80);
    expect(pronounceability("Xkrtzpq")).toBeLessThan(40);
  });
  it("filters banned words, length and near-brands", () => {
    expect(screenName("CureVita", "supplements")).toMatchObject({ ok: false });
    expect(screenName("Curevita", "supplements")).toMatchObject({ ok: false });
    expect(screenName("Dr Bean", "supplements")).toMatchObject({ ok: false });
    // claim words inside a longer word are fine (found live: Haiku's "Dreamora" was wrongly dropped for "dr")
    expect(screenName("Dreamora", "supplements").ok).toBe(true);
    expect(screenName("Nidravi", "supplements").ok).toBe(true);
    expect(screenName("Abc", "supplements")).toMatchObject({ ok: false });
    expect(screenName("Muscleblaze", "supplements")).toMatchObject({ ok: false });
    expect(screenName("Lumora", "supplements").ok).toBe(true);
  });
  it("works with no model: 8-12 deterministic candidates, zero cost", async () => {
    const { output, meta } = await runNames({ idea: "protein coffee for gym-goers", country: "IN", category: "supplements" });
    expect(output.candidates.length).toBeGreaterThanOrEqual(8);
    expect(output.candidates.length).toBeLessThanOrEqual(12);
    expect(meta).toMatchObject({ modelCalls: 0, costMicroUsd: 0, source: "engine" });
  });
  it("uses one scripted fast-tier call, filters its output and logs the cost", async () => {
    let calls = 0;
    const call: StructuredCall = async (req) => {
      calls++;
      expect(req.tier).toBe("fast");
      return { data: { names: [{ name: "Brewva", rationale: "Brew + va." }, { name: "Dr Bean", rationale: "x" }, { name: "Kaffora", rationale: "y" }] } as never, usage: { inputTokens: 300, outputTokens: 400 } };
    };
    const { output, meta } = await runNames({ idea: "protein coffee", country: "IN", category: "supplements" }, call);
    expect(calls).toBe(1);
    expect(output.candidates[0]).toMatchObject({ name: "Brewva", source: "ai" });
    expect(output.rejected.some((r) => r.name === "Dr Bean")).toBe(true);
    expect(meta.costMicroUsd).toBe(230); // 300 × $0.10 + 400 × $0.50 per MTok
  });
});

describe("trademark knockout", () => {
  it("scores exact, sound-alike and contained names", () => {
    expect(similarity("Mamaearth", "Mamaearth").score).toBe(100);
    expect(similarity("Mamaerth", "Mamaearth").score).toBeGreaterThanOrEqual(85);
    expect(similarity("Kwiklumo", "Lumora").score).toBeLessThan(60);
  });
  it("flags a close name as high risk and always carries the label and registry links", () => {
    const hi = runTrademark({ name: "Mama Earthy", category: "beauty", country: "IN" });
    expect(hi.risk).toBe("high");
    expect(hi.label).toBe("Knockout search, not legal clearance");
    expect(hi.registries[0].registry).toMatch(/IP India/);
    expect(hi.registries.map((r) => r.registry).join()).toMatch(/USPTO.*EUIPO.*WIPO/);
    const lo = runTrademark({ name: "Zorvelle", category: "beauty", country: "US" });
    expect(lo.risk).toBe("low");
    expect(lo.registries[0].registry).toMatch(/USPTO/);
  });
});

describe("runFreeTool", () => {
  it("measures every deterministic tool under 5 s with zero model cost", async () => {
    for (const [kind, input] of [["trademark", { name: "Lumora" }], ["identity", { name: "Lumora" }], ["names", { idea: "millet cookies for kids" }]] as const) {
      const r = await runFreeTool(kind, input, { call: null });
      expect(r.meta.ms).toBeLessThan(5000);
      expect(r.meta.costMicroUsd).toBe(0);
    }
  });
});
