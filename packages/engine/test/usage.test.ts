/** Usage metering for syncs (failed ones too) and the engine's error reporter hook. */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { saveIntegration } from "@baseunicorn/connectors";
import { db } from "@baseunicorn/core/db";
import { hasTestDb, resetDb } from "./db";
import { makeBrand } from "./fixtures";
import { reportError, setErrorReporter } from "../src/errors";
import { enqueue } from "../src/queue";
import { syncConnector } from "../src/sync";
import { workOnce } from "../src/worker";
import { ScriptedModel } from "../src/model";

process.env.ENGINE_SECRET_KEY ??= "test-engine-secret-key-0123456789";

describe("error reporter", () => {
  afterEach(() => setErrorReporter(null));
  it("is silent with no reporter and never throws when the reporter does", () => {
    expect(() => reportError(new Error("x"))).not.toThrow();
    setErrorReporter(() => {
      throw new Error("reporter broke");
    });
    expect(() => reportError(new Error("x"))).not.toThrow();
  });
});

describe.skipIf(!hasTestDb)("usage ledger and job failures", () => {
  beforeEach(resetDb);
  afterEach(() => setErrorReporter(null));

  it("a failed sync is metered against its sync log", async () => {
    const { brand } = await makeBrand();
    const i = await saveIntegration({ brandId: brand.id, key: "shopify", token: "shpat_test", scopes: [], meta: { shop: "down.myshopify.com" } });
    const down = (async () => new Response("no", { status: 404 })) as unknown as typeof fetch;
    await expect(syncConnector(i.id, "full", { fetch: down, enqueue: async () => {} })).rejects.toThrow();
    const log = await db().syncLog.findFirstOrThrow({ where: { integrationId: i.id } });
    expect(log.status).toBe("failed");
    expect(await db().usageLedger.count({ where: { brandId: brand.id, kind: "sync", ref: log.id } })).toBe(1);
  });

  it("a failing job is reported with its kind and id", async () => {
    const seen: Record<string, unknown>[] = [];
    setErrorReporter((_e, ctx) => void seen.push(ctx ?? {}));
    await enqueue({ kind: "process_webhook", payload: { receiptId: "missing" }, maxAttempts: 1 });
    await db().job.updateMany({ data: { payload: { receiptId: null } } }); // processWebhook(undefined) → Prisma throws
    expect(await workOnce("t", { model: new ScriptedModel([]) })).toBe(true);
    expect(seen).toHaveLength(1);
    expect(seen[0]).toMatchObject({ job: "process_webhook", outcome: "failed" });
  });
});
