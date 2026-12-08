import { describe, expect, it } from "vitest";
import { engineGate } from "../lib/engine-guard";

describe("engine deployment gate", () => {
  it("runs on Vercel production and off Vercel (local, self-host, Docker)", () => {
    expect(engineGate({ VERCEL_ENV: "production" }).allowed).toBe(true);
    expect(engineGate({}).allowed).toBe(true);
    expect(engineGate({ VERCEL_ENV: "" }).allowed).toBe(true);
  });

  it("refuses Preview and Development, which share the production database", () => {
    for (const VERCEL_ENV of ["preview", "development", "Production"]) {
      const g = engineGate({ VERCEL_ENV });
      expect(g.allowed).toBe(false);
      if (!g.allowed) expect(g.reason).toContain(VERCEL_ENV);
    }
  });

  it("allows a Preview only with the explicit ENGINE_ON_PREVIEW=1 opt-in", () => {
    expect(engineGate({ VERCEL_ENV: "preview", ENGINE_ON_PREVIEW: "1" }).allowed).toBe(true);
    expect(engineGate({ VERCEL_ENV: "preview", ENGINE_ON_PREVIEW: "true" }).allowed).toBe(false);
  });
});
