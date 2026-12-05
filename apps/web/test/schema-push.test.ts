import { describe, expect, it } from "vitest";
import { decideSchemaPush, isDataLossRefusal } from "../scripts/schema-push.mjs";

const POOLED = "postgres://pooled.example.test/db";
const DIRECT = "postgres://direct.example.test/db";

describe("schema push on deploy", () => {
  it("pushes on production with the direct (unpooled) URL when set", () => {
    expect(decideSchemaPush({ VERCEL_ENV: "production", DATABASE_URL: POOLED, DATABASE_URL_UNPOOLED: DIRECT })).toEqual({
      action: "push",
      url: DIRECT,
      urlName: "DATABASE_URL_UNPOOLED",
    });
  });

  it("falls back to DATABASE_URL on production", () => {
    expect(decideSchemaPush({ VERCEL_ENV: "production", DATABASE_URL: POOLED })).toMatchObject({ action: "push", url: POOLED });
  });

  it("fails loudly on production with no database URL", () => {
    expect(decideSchemaPush({ VERCEL_ENV: "production" }).action).toBe("fail");
  });

  it("skips preview, development, local and CI builds even with a database URL", () => {
    for (const VERCEL_ENV of ["preview", "development", undefined, "", "Production"]) {
      expect(decideSchemaPush({ VERCEL_ENV, DATABASE_URL: POOLED, DATABASE_URL_UNPOOLED: DIRECT }).action).toBe("skip");
    }
  });

  it("recognises Prisma's data-loss refusal", () => {
    expect(isDataLossRefusal("⚠️ There might be data loss when applying the changes")).toBe(true);
    expect(isDataLossRefusal("Use the --accept-data-loss flag to ignore")).toBe(true);
    expect(isDataLossRefusal("P1001: Can't reach database server")).toBe(false);
  });
});
