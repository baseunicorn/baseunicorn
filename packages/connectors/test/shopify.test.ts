import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret } from "../src/crypto";
import {
  authorizeUrl, decToMinor, desktopHandoffUrl, isCod, isRtoTagged, normaliseCustomer, normaliseInventoryItem, normaliseOrder, normaliseShop, normaliseVariant,
  shopifyGql, signState, verifyCallbackHmac, verifyState, verifyWebhookHmac,
} from "../src/shopify";

const store = JSON.parse(readFileSync(new URL("./fixtures/shopify/store.json", import.meta.url), "utf8"));
const order = (name: string) => normaliseOrder(store.orders.find((o: { name: string }) => o.name === name));

describe("normalisers (recorded-shape payloads)", () => {
  it("money strings to minor units without floating point", () => {
    expect(decToMinor("2499.00", "INR")).toBe(249900);
    expect(decToMinor("823.27", "INR")).toBe(82327);
    expect(decToMinor("0.1", "INR")).toBe(10);
    expect(decToMinor("19.999", "USD")).toBe(2000);
    expect(decToMinor("-5.50", "USD")).toBe(-550);
    expect(decToMinor("1500", "JPY")).toBe(1500);
    expect(decToMinor(null, "INR")).toBe(0);
  });

  it("variants carry product, price and unit cost", () => {
    const { product, variant } = normaliseVariant(store.variants[0], "INR");
    expect(product).toMatchObject({ externalId: "gid://shopify/Product/1", title: "Whey Protein 1kg", status: "active" });
    expect(variant).toMatchObject({ sku: "WPI-1KG-CHOC", priceMinor: 249900, costMinor: 110000, inventoryItemId: "gid://shopify/InventoryItem/111" });
    expect(normaliseVariant(store.variants[2], "INR").variant.costMinor).toBeNull();
  });

  it("inventory: one row per item × location; untracked items skipped", () => {
    expect(normaliseInventoryItem(store.inventory[0], new Date())).toEqual([expect.objectContaining({ variantExternalId: "gid://shopify/ProductVariant/11", level: expect.objectContaining({ available: 2, location: "Bengaluru warehouse" }) })]);
    expect(normaliseInventoryItem(store.inventory[3], new Date())).toEqual([]);
  });

  it("customers keep location and history only", () => {
    const c = normaliseCustomer(store.customers[0], "INR");
    expect(c).toMatchObject({ city: "Bengaluru", postcode: "560001", ordersCount: 3, totalSpentMinor: 1289400 });
    expect(JSON.stringify(c)).not.toMatch(/email|phone|firstName|lastName/);
  });

  it("orders: prepaid vs COD, RTO, NDR, refunds, cancellation", () => {
    const o1 = order("#1001");
    expect(o1.order).toMatchObject({ number: "#1001", status: "closed", paymentMethod: "prepaid", totalMinor: 539700, taxMinor: 82327, channel: "online_store", postcode: "560001" });
    expect(o1.lines.map((l) => [l.sku, l.quantity, l.priceMinor])).toEqual([["WPI-1KG-CHOC", 2, 249900], ["SHK-700", 1, 39900]]);
    expect(o1.shipments[0]).toMatchObject({ status: "delivered", courier: "Delhivery", rto: false, ndrReason: null });

    const o2 = order("#1002");
    expect(o2.order.paymentMethod).toBe("cod");
    expect(o2.shipments[0]).toMatchObject({ status: "rto", rto: true });

    const o3 = order("#1003");
    expect(o3.order).toMatchObject({ paymentMethod: "cod", shippingMinor: 5000, status: "open" });
    expect(o3.shipments[0]).toMatchObject({ status: "failed", ndrReason: "attempted_delivery", rto: false });

    const o4 = order("#1004");
    expect(o4.order.refundedMinor).toBe(249900);
    expect(o4.returns).toEqual([expect.objectContaining({ amountMinor: 249900, quantity: 1, restocked: 1, reason: "Damaged tub" })]);

    expect(order("#1005").order).toMatchObject({ status: "cancelled", cancelledAt: new Date("2026-12-03T08:00:00Z") });
  });

  it("COD and RTO detection", () => {
    expect(isCod(["Cash on Delivery (COD)"])).toBe(true);
    expect(isCod(["cash_on_delivery"])).toBe(true);
    expect(isCod(["razorpay", "gift_card"])).toBe(false);
    expect(isCod(["Codeword Pay"])).toBe(false);
    expect(isRtoTagged(["RTO"])).toBe(true);
    expect(isRtoTagged(["rto-delivered"])).toBe(true);
    expect(isRtoTagged(["Return to Origin"])).toBe(true);
    expect(isRtoTagged(["shiprocket", "priority"])).toBe(false);
  });
});

describe("security", () => {
  const secret = "shpss_test_secret";

  it("webhook HMAC over the raw body", () => {
    const body = readFileSync(new URL("./fixtures/shopify/webhook-orders-create.json", import.meta.url));
    const good = createHmac("sha256", secret).update(body).digest("base64");
    expect(verifyWebhookHmac(body, good, secret)).toBe(true);
    expect(verifyWebhookHmac(Buffer.concat([body, Buffer.from(" ")]), good, secret)).toBe(false);
    expect(verifyWebhookHmac(body, good, "other")).toBe(false);
    expect(verifyWebhookHmac(body, null, secret)).toBe(false);
    expect(verifyWebhookHmac(body, "short", secret)).toBe(false);
  });

  it("OAuth callback HMAC: sorted params without hmac", () => {
    const p = new URLSearchParams({ shop: "acme.myshopify.com", code: "abc", timestamp: "1700000000", state: "s.t" });
    const msg = "code=abc&shop=acme.myshopify.com&state=s.t&timestamp=1700000000";
    p.set("hmac", createHmac("sha256", secret).update(msg).digest("hex"));
    expect(verifyCallbackHmac(p, secret)).toBe(true);
    p.set("shop", "evil.myshopify.com");
    expect(verifyCallbackHmac(p, secret)).toBe(false);
  });

  it("signed state: expiry and tampering", () => {
    const s = { shop: "acme.myshopify.com", handoff: "web" as const, brandId: "b1", nonce: "n1", exp: 2_000 };
    const tok = signState(s, secret);
    expect(verifyState(tok, secret, 1_000)).toEqual(s);
    expect(verifyState(tok, secret, 3_000)).toBeNull();
    expect(verifyState(tok, "other", 1_000)).toBeNull();
    const [, sig] = tok.split(".");
    const forged = Buffer.from(JSON.stringify({ ...s, brandId: "b2" })).toString("base64url");
    expect(verifyState(`${forged}.${sig}`, secret, 1_000)).toBeNull();
  });

  it("only *.myshopify.com shops", () => {
    expect(normaliseShop("https://Acme-Nutrition.myshopify.com/admin")).toBe("acme-nutrition.myshopify.com");
    for (const bad of ["evil.com", "acme.myshopify.com.evil.com", "acme.myshopify.com@evil.com", "../x.myshopify.com"]) expect(() => normaliseShop(bad)).toThrow();
    expect(authorizeUrl({ shop: "acme.myshopify.com", clientId: "id", redirectUri: "https://app/cb", state: "st" })).toMatch(/^https:\/\/acme\.myshopify\.com\/admin\/oauth\/authorize\?client_id=id&scope=read_products/);
    expect(desktopHandoffUrl({ shop: "acme.myshopify.com", token: "t", scopes: ["a", "b"] })).toBe("baseunicorn://connected?connector=shopify&shop=acme.myshopify.com&token=t&scopes=a%2Cb");
  });

  it("tokens are encrypted at rest and tamper-evident", () => {
    const box = encryptSecret("shpat_123", "a-long-enough-test-key");
    expect(box).not.toContain("shpat_123");
    expect(decryptSecret(box, "a-long-enough-test-key")).toBe("shpat_123");
    expect(() => decryptSecret(box, "another-long-test-key")).toThrow();
    expect(() => decryptSecret(box.slice(0, -2) + "AA", "a-long-enough-test-key")).toThrow();
    expect(() => encryptSecret("x", "short")).toThrow(/ENGINE_SECRET_KEY/);
  });
});

describe("client", () => {
  it("waits and retries when throttled, then returns data", async () => {
    const calls: number[] = [];
    const waits: number[] = [];
    const f = (async () => {
      calls.push(1);
      if (calls.length === 1) return new Response("", { status: 429, headers: { "retry-after": "2" } });
      if (calls.length === 2) return Response.json({ errors: [{ message: "Throttled", extensions: { code: "THROTTLED" } }], extensions: { cost: { requestedQueryCost: 300, throttleStatus: { currentlyAvailable: 100, restoreRate: 50 } } } });
      return Response.json({ data: { shop: { name: "Acme" } } });
    }) as unknown as typeof fetch;
    const gql = shopifyGql({ shop: "acme.myshopify.com", token: "t", fetch: f, sleep: async (ms) => void waits.push(ms) });
    expect(await gql("{ shop { name } }")).toEqual({ shop: { name: "Acme" } });
    expect(waits).toEqual([2000, 4000]);
  });

  it("a refused token is a clear error", async () => {
    const gql = shopifyGql({ shop: "acme.myshopify.com", token: "t", fetch: (async () => new Response("", { status: 401 })) as unknown as typeof fetch });
    await expect(gql("{ shop { name } }")).rejects.toMatchObject({ status: 401 });
  });
});
