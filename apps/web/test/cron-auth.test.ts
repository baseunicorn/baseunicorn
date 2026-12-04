import { describe, expect, it } from "vitest";
import { cronAuthorized } from "../lib/cron-auth";

const SECRET = "s".repeat(40);
const req = (auth?: string) => new Request("https://example.test/api/engine/run", { headers: auth ? { authorization: auth } : {} });

describe("engine endpoint auth", () => {
  it("accepts only the exact bearer secret", () => {
    expect(cronAuthorized(req(`Bearer ${SECRET}`), SECRET)).toBe(true);
    expect(cronAuthorized(req(`Bearer ${SECRET}x`), SECRET)).toBe(false);
    expect(cronAuthorized(req(SECRET), SECRET)).toBe(false);
    expect(cronAuthorized(req(), SECRET)).toBe(false);
  });

  it("is closed when the secret is missing or too short", () => {
    expect(cronAuthorized(req("Bearer "), "")).toBe(false);
    expect(cronAuthorized(req("Bearer short"), "short")).toBe(false);
    expect(cronAuthorized(req("Bearer x"), undefined)).toBe(false);
  });
});
