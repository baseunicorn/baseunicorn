import { describe, expect, it } from "vitest";
import { checkRate, HOURLY_LIMIT, loadResult, logUse, saveResult } from "../lib/free";

describe("free tools without a database (stateless preview)", () => {
  it("encodes the input in the slug so /r/<slug> can recompute it", async () => {
    delete process.env.DATABASE_URL;
    const input = { name: "Lumora", country: "IN", category: "beauty" };
    const { slug } = await saveResult("identity", input, { any: "output" });
    expect(slug.startsWith("s-")).toBe(true);
    const back = await loadResult(slug);
    expect(back).toMatchObject({ kind: "identity", input, output: null, stateless: true });
    expect(await loadResult("s-not-base64-json")).toBeNull();
    expect(await loadResult("unknownslug")).toBeNull();
  });
  it("rate-limits per IP hash in memory", async () => {
    const meta = { ms: 1, modelCalls: 0, inputTokens: 0, outputTokens: 0, costMicroUsd: 0, source: "engine" as const };
    for (let i = 0; i < HOURLY_LIMIT.audit; i++) {
      expect((await checkRate("audit", "ip-a")).ok).toBe(true);
      await logUse("audit", "ip-a", meta);
    }
    const blocked = await checkRate("audit", "ip-a");
    expect(blocked.ok).toBe(false);
    expect((await checkRate("audit", "ip-b")).ok).toBe(true);
  });
});
