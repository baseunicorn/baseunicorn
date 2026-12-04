import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AUDIT_CTA, AuditUrlError, runAudit } from "../src/audit/index";
import { amazonSnapshot, normaliseStoreUrl, parseHome, parseShopifyProducts, robotsAllows, type Fetcher } from "../src/audit/fetch";
import { labelFromText, runRules } from "../src/audit/rules";
import type { StructuredCall } from "../src/free/model";

const fx = (f: string) => readFileSync(new URL(`./fixtures/audit/${f}`, import.meta.url), "utf8");

/** Fake network: serves the recorded store; records every URL asked for. */
function store(robots = fx("robots.txt")) {
  const seen: string[] = [];
  const fetcher: Fetcher = async (url) => {
    seen.push(url);
    const u = new URL(url);
    if (u.pathname === "/robots.txt") return new Response(robots, { status: 200 });
    if (u.pathname === "/products.json") return new Response(fx("products.json"), { status: 200, headers: { "content-type": "application/json" } });
    if (u.pathname === "/") return new Response(fx("home.html"), { status: 200, headers: { "content-type": "text/html" } });
    return new Response("", { status: 404 });
  };
  return { fetcher, seen };
}

describe("polite fetching (CLAUDE.md rule 11)", () => {
  it("refuses marketplaces and private addresses", () => {
    for (const u of ["https://www.amazon.in/dp/B0TEST", "flipkart.com/x", "https://www.nykaa.com/p", "https://www.amazon.com/x"]) {
      expect(() => normaliseStoreUrl(u)).toThrow(AuditUrlError);
      try {
        normaliseStoreUrl(u);
      } catch (e) {
        expect((e as AuditUrlError).marketplace).toBe(true);
      }
    }
    for (const u of ["http://localhost:3000", "http://192.168.1.4", "http://10.0.0.1", "file:///etc/passwd", "intranet"]) expect(() => normaliseStoreUrl(u)).toThrow(AuditUrlError);
    expect(normaliseStoreUrl("brewfuel.in").origin).toBe("https://brewfuel.in");
  });
  it("reads robots.txt: * group, our own group, wildcards, longest match", () => {
    const r = fx("robots.txt");
    expect(robotsAllows(r, "/products.json")).toBe(true);
    expect(robotsAllows(r, "/")).toBe(true);
    expect(robotsAllows(r, "/checkout")).toBe(false);
    const b = fx("robots-blocks-feed.txt");
    // Our own group exists, so only its rules apply: it blocks /collections, not the feed.
    expect(robotsAllows(b, "/collections/all")).toBe(false);
    expect(robotsAllows(b, "/products.json")).toBe(true);
    expect(robotsAllows("User-agent: *\nDisallow: /*.json$", "/products.json")).toBe(false);
    expect(robotsAllows("User-agent: *\nDisallow: /\nAllow: /products/", "/products/x")).toBe(true);
    expect(robotsAllows("", "/anything")).toBe(true);
  });
  it("skips the product feed when robots.txt disallows it, and says so", async () => {
    const { fetcher, seen } = store("User-agent: *\nDisallow: /products.json");
    const r = await runAudit({ url: "https://brewfuel.in", country: "IN", category: "supplements" }, { fetcher, call: null });
    expect(seen.some((u) => u.includes("products.json"))).toBe(false);
    expect(r.output.notes.join(" ")).toMatch(/robots\.txt/);
  });
  it("makes at most five requests, including Shopify's standard policy pages", async () => {
    const { fetcher, seen } = store();
    const r = await runAudit({ url: "https://brewfuel.in", country: "IN", category: "supplements" }, { fetcher, call: null });
    expect(seen.length).toBeLessThanOrEqual(5);
    expect(seen.some((u) => u.endsWith("/policies/refund-policy"))).toBe(true);
    expect(r.output.store.name).toBe("Brewfuel & Co");
  });
  it("a refund policy page found at Shopify's standard path clears the returns finding", async () => {
    const { fetcher } = store();
    const withPolicy: Fetcher = async (url, init) => (url.endsWith("/policies/refund-policy") ? new Response("<h1>Refund policy</h1>", { status: 200 }) : fetcher(url, init));
    const r = await runAudit({ url: "https://brewfuel.in", country: "IN", category: "supplements" }, { fetcher: withPolicy, call: null });
    expect(r.output.findings.some((f) => f.id === "returns-policy")).toBe(false);
  });
  it("skips link and pixel checks it can't judge on JavaScript-rendered pages", async () => {
    const js = '<html><head><title>Shop</title><script>window.Shopify={};Shopify.theme={};webPixelsConfigList: [{"id":"1","type":"APP"},{"id":"2","type":"APP"}],</script></head><body><div id="app"></div></body></html>';
    const fetcher: Fetcher = async (url) => (new URL(url).pathname === "/" ? new Response(js, { status: 200 }) : new Response("", { status: 404 }));
    const r = await runAudit({ url: "https://jsstore.com", country: "IN", category: "fashion" }, { fetcher, call: null });
    const ids = r.output.findings.map((f) => f.id);
    for (const id of ["meta-pixel", "google-tag", "email-capture", "whatsapp", "tracking", "size-chart"]) expect(ids).not.toContain(id);
    expect(ids).toContain("returns-policy"); // Shopify store and /policies/refund-policy is 404: genuinely missing
    expect(r.output.notes.join(" ")).toMatch(/JavaScript/);
    expect(r.output.notes.join(" ")).toMatch(/2 tracking pixels/);
  });
});

describe("parsers", () => {
  it("parses the Shopify feed", () => {
    const ps = parseShopifyProducts(JSON.parse(fx("products.json")));
    expect(ps).toHaveLength(3);
    expect(ps[0]).toMatchObject({ price: 1499, compareAt: 2999, images: 4, variantsWithoutSku: 0, available: true });
    expect(ps[1]).toMatchObject({ price: 999, compareAt: 1999, variants: 2, variantsWithoutSku: 2 });
    expect(ps[2].available).toBe(false);
  });
  it("reads home-page signals", () => {
    const h = parseHome(fx("home.html"));
    expect(h).toMatchObject({ title: "Brewfuel | Protein Coffee", siteName: "Brewfuel & Co", linksReadable: true, appPixels: 0, shopify: true, cod: true, prepaidNudge: false, returnsPolicy: false, shippingPolicy: true, reviewsApp: null, emailCapture: false });
    expect(h.pixels).toEqual({ meta: false, google: true, tiktok: false });
  });
  it("extracts listing declarations from product text", () => {
    const p = parseShopifyProducts(JSON.parse(fx("products.json")))[0];
    const { label } = labelFromText(p);
    expect(label).toMatchObject({ net_quantity: "1", unit: "kg", country_of_origin: "India", fssai_license_number: "11223344556677" });
    expect(label.claims?.some((c) => /cure fatigue/.test(c))).toBe(true);
  });
});

describe("audit rules", () => {
  it("finds the expected issues on the fixture store, each ending with the CTA", async () => {
    const { fetcher } = store();
    const r = await runAudit({ url: "https://brewfuel.in", country: "IN", category: "supplements" }, { fetcher, call: null });
    const ids = r.output.findings.map((f) => f.id);
    for (const id of ["descriptions", "images", "skus", "sold-out", "returns-policy", "cod-rto", "meta-pixel", "reviews", "email-capture", "discounting"]) expect(ids).toContain(id);
    expect(ids).not.toContain("google-tag");
    expect(ids).not.toContain("shipping-policy");
    expect(r.output.findings.every((f) => f.cta === AUDIT_CTA)).toBe(true);
    // high-severity first
    const sev = r.output.findings.map((f) => f.severity);
    expect(sev.indexOf("high")).toBeLessThan(sev.lastIndexOf("low") === -1 ? Infinity : sev.lastIndexOf("low"));
    expect(r.output.score).toBeGreaterThanOrEqual(5);
    expect(r.output.score).toBeLessThan(50);
    expect(r.meta).toMatchObject({ modelCalls: 0, costMicroUsd: 0, source: "engine" });
  });
  it("checks pack label rules for India × supplements, including the disease claim", async () => {
    const { fetcher } = store();
    const r = await runAudit({ url: "https://brewfuel.in", country: "IN", category: "supplements" }, { fetcher, call: null });
    expect(r.output.compliance?.packs).toEqual(["global-packaged-goods", "in-food-supplements"]);
    const claim = r.output.findings.find((f) => f.id === "claim-IN-FSSAI-CLM-001");
    expect(claim?.severity).toBe("high");
    expect(claim?.evidence).toMatch(/cure fatigue/i);
    // IN-FSSAI-CLM-001 is verified against the FSSAI-published text, so no "confirm with a consultant" caveat.
    expect(claim?.evidence).not.toMatch(/unverified/);
    // The disease claim is reported once, by the claims scan, not again by the label rules.
    expect(r.output.findings.some((f) => f.id === "label-IN-FSSAI-NUTRA-002")).toBe(false);
  });
  it("skips label checks where no pack exists", async () => {
    const { fetcher } = store();
    const r = await runAudit({ url: "https://brewfuel.in", country: "US", category: "electronics" }, { fetcher, call: null });
    expect(r.output.compliance).toBeNull();
    expect(r.output.findings.some((f) => f.area === "compliance")).toBe(false);
    expect(r.output.findings.some((f) => f.id === "cod-rto" || f.id === "whatsapp")).toBe(false);
  });
  it("estimates margin with the costing engine, in minor units", async () => {
    const { fetcher } = store();
    const r = await runAudit({ url: "https://brewfuel.in", country: "IN", category: "supplements" }, { fetcher, call: null });
    expect(r.output.margin).toMatchObject({ currency: "INR", medianPriceMinor: 99900, channel: "D2C website" });
    expect(["healthy", "thin", "loss"]).toContain(r.output.margin?.verdict);
  });
  it("audits a pasted Amazon listing with no network", () => {
    const s = amazonSnapshot({ asin: "B0TEST1234", title: "Brewfuel Protein Coffee", bullets: ["High protein", "Tastes great"], description: "", price: 1299, mrp: 1999, rating: 3.6, reviewCount: 12, imageCount: 3 });
    const { findings, margin } = runRules(s, { country: "IN", category: "supplements" });
    const ids = findings.map((f) => f.id);
    expect(ids).toEqual(expect.arrayContaining(["amz-title", "amz-bullets", "amz-images", "amz-rating", "amz-reviews"]));
    expect(margin?.channel).toBe("Amazon.in");
  });
  it("rejects input with both or neither of url and amazon", async () => {
    await expect(runAudit({ country: "IN" }, { call: null })).rejects.toThrow();
  });
});

describe("summary", () => {
  it("uses one scripted smart-tier call and logs its cost", async () => {
    const { fetcher } = store();
    let calls = 0;
    const call: StructuredCall = async (req) => {
      calls++;
      expect(req.tier).toBe("smart");
      expect(req.user).toContain("Brewfuel");
      return { data: { headline: "Fix reviews and returns first", body: "Brewfuel has gaps.", firstFixes: ["Add reviews", "Publish returns policy", "Install Meta pixel", "extra"] } as never, usage: { inputTokens: 1500, outputTokens: 300 } };
    };
    const r = await runAudit({ url: "https://brewfuel.in", country: "IN", category: "supplements" }, { fetcher, call });
    expect(calls).toBe(1);
    expect(r.output.summary.firstFixes).toHaveLength(3);
    expect(r.meta).toMatchObject({ modelCalls: 1, costMicroUsd: 6000, source: "ai" }); // 1500×$2 + 300×$10 per MTok
  });
  it("falls back to a deterministic summary when the model returns nothing", async () => {
    const { fetcher } = store();
    const r = await runAudit({ url: "https://brewfuel.in", country: "IN", category: "supplements" }, { fetcher, call: async () => ({ data: null, usage: { inputTokens: 0, outputTokens: 0 } }) });
    expect(r.output.summary.headline).toMatch(/Brewfuel/);
    expect(r.output.summary.firstFixes.length).toBe(3);
  });
});
