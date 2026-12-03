import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { localStorage, safeKey } from "../src/storage";
import { formatMinor, fromMinor, toMinor } from "../src/money";

describe("local storage", () => {
  it("round-trips and refuses keys that escape the root", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "bu-store-"));
    const s = localStorage(root);
    await s.put("brand1/logo.svg", "<svg/>");
    expect((await s.get("brand1/logo.svg"))?.toString()).toBe("<svg/>");
    expect(await s.get("missing")).toBeNull();
    await s.delete("brand1/logo.svg");
    expect(await s.get("brand1/logo.svg")).toBeNull();
    expect(() => safeKey("../etc/passwd")).toThrow();
  });
});

describe("money", () => {
  it("converts to and from minor units", () => {
    expect(toMinor(2499, "INR")).toBe(249900);
    expect(toMinor(19.99, "USD")).toBe(1999);
    expect(toMinor(500, "JPY")).toBe(500);
    expect(fromMinor(249900, "INR")).toBe(2499);
    expect(formatMinor(249900, "INR")).toContain("2,499");
  });
});
