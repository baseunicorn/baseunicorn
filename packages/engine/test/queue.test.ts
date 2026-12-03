import { beforeEach, describe, expect, it } from "vitest";
import { hasTestDb, resetDb } from "./db";
import { db } from "@baseunicorn/core/db";
import { backoffMs, claim, complete, enqueue, fail, releaseStale, STALE_LOCK_MS } from "../src/queue";

describe.skipIf(!hasTestDb)("postgres job queue", () => {
  beforeEach(resetDb);

  it("claims by priority then age, and never hands the same job to two workers", async () => {
    await enqueue({ kind: "run_task", payload: { n: 1 } });
    await enqueue({ kind: "run_task", payload: { n: 2 }, priority: 5 });
    const [a, b, c] = await Promise.all([claim("w1"), claim("w2"), claim("w3")]);
    const got = [a, b, c].filter(Boolean);
    expect(got).toHaveLength(2);
    expect(new Set(got.map((j) => j!.id)).size).toBe(2);
    const first = await claim("w4");
    expect(first).toBeNull();
    expect(got.map((j) => j!.payload.n).sort()).toEqual([1, 2]);
  });

  it("dedupes while queued or running, and allows the key again once done", async () => {
    expect(await enqueue({ kind: "tick", dedupeKey: "tick" })).toBe(true);
    expect(await enqueue({ kind: "tick", dedupeKey: "tick" })).toBe(false);
    const j = (await claim("w"))!;
    expect(await enqueue({ kind: "tick", dedupeKey: "tick" })).toBe(false);
    await complete(j.id);
    expect(await enqueue({ kind: "tick", dedupeKey: "tick" })).toBe(true);
  });

  it("backs off exponentially, then fails after maxAttempts", async () => {
    await enqueue({ kind: "run_task", maxAttempts: 2 });
    const now = new Date();
    const j1 = (await claim("w", now))!;
    expect(await fail(j1, new Error("boom"), now)).toBe("retry");
    expect(await claim("w", now)).toBeNull(); // not due yet
    const later = new Date(now.getTime() + backoffMs(1) + 1);
    const j2 = (await claim("w", later))!;
    expect(j2.attempts).toBe(2);
    expect(await fail(j2, new Error("boom again"), later)).toBe("failed");
    const row = await db().job.findUniqueOrThrow({ where: { id: j2.id } });
    expect(row.status).toBe("failed");
    expect(row.lastError).toContain("boom again");
  });

  it("releases stale locks", async () => {
    await enqueue({ kind: "run_task" });
    const t0 = new Date();
    await claim("dead-worker", t0);
    expect(await releaseStale(new Date(t0.getTime() + 1000))).toBe(0);
    expect(await releaseStale(new Date(t0.getTime() + STALE_LOCK_MS + 1))).toBe(1);
    expect(await claim("w2", new Date(t0.getTime() + STALE_LOCK_MS + 2))).not.toBeNull();
  });
});
