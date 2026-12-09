/**
 * @baseunicorn/connectors — one folder per integration, all on the same contract (ARCHITECTURE §7.1),
 * plus the runner that loads an integration, decrypts its token, syncs and writes a SyncLog row.
 */
import type { Prisma } from "@prisma/client";
import { db } from "@baseunicorn/core/db";
import type { ConnectorActions } from "@baseunicorn/core/tools";
import type { Connector, SyncCounts } from "./contract";
import { decryptSecret, encryptSecret } from "./crypto";
import { shopify } from "./shopify";

export * from "./contract";
export { decryptSecret, encryptSecret } from "./crypto";
export * from "./shopify";

export const CONNECTORS: Record<string, Connector> = { shopify };
export const getConnector = (key: string) => {
  const c = CONNECTORS[key];
  if (!c) throw new Error(`Unknown connector "${key}"`);
  return c;
};

/** Re-read this much before the last sync start, so nothing updated mid-sync is missed (upserts make it harmless). */
export const INCREMENTAL_OVERLAP_MS = 5 * 60_000;

/** Stores (or replaces) a brand's integration with the token encrypted. */
export async function saveIntegration(i: { brandId: string; key: string; token: string; scopes: string[]; meta: Record<string, unknown> }) {
  const data = { status: "connected" as const, scopes: i.scopes, ciphertext: encryptSecret(i.token), meta: i.meta as Prisma.InputJsonValue };
  return db().integration.upsert({ where: { brandId_key: { brandId: i.brandId, key: i.key } }, create: { brandId: i.brandId, key: i.key, ...data }, update: data });
}

export type SyncResult = { syncLogId: string; kind: "full" | "incremental"; counts: SyncCounts; ms: number };

/**
 * Runs one sync for an integration. Incremental falls back to full the first time. On success lastSyncAt becomes
 * this sync's start time; a refused token marks the integration `error` so the founder sees "reconnect".
 */
export async function runSync(integrationId: string, kind: "full" | "incremental", opts: { fetch?: typeof fetch; now?: Date } = {}): Promise<SyncResult> {
  const i = await db().integration.findUniqueOrThrow({ where: { id: integrationId }, include: { brand: { select: { workspaceId: true } } } });
  if (i.status === "revoked") throw new Error(`Integration ${i.key} for brand ${i.brandId} was disconnected`);
  const connector = getConnector(i.key);
  const started = opts.now ?? new Date();
  const effective = kind === "incremental" && !i.lastSyncAt ? "full" : kind;
  const log = await db().syncLog.create({ data: { brandId: i.brandId, integrationId: i.id, kind: effective, startedAt: started } });
  const counts: SyncCounts = {};
  const ctx = { brandId: i.brandId, integrationId: i.id, meta: (i.meta ?? {}) as Record<string, unknown>, token: decryptSecret(i.ciphertext), fetch: opts.fetch ?? fetch, now: started, count: (w: string, n = 1) => void (counts[w] = (counts[w] ?? 0) + n) };
  try {
    if (effective === "full") await connector.sync.full(ctx);
    else await connector.sync.incremental(ctx, new Date(i.lastSyncAt!.getTime() - INCREMENTAL_OVERLAP_MS));
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await db().syncLog.update({ where: { id: log.id }, data: { status: "failed", error: msg.slice(0, 2000), counts, endedAt: new Date() } });
    if ((e as { status?: number }).status === 401 || (e as { status?: number }).status === 403) await db().integration.update({ where: { id: i.id }, data: { status: "error" } });
    // A failed sync still used provider calls and compute: it is metered too.
    await db().usageLedger.create({ data: { workspaceId: i.brand.workspaceId, brandId: i.brandId, kind: "sync", units: 1, ref: log.id } });
    throw e;
  }
  const ended = new Date();
  await db().syncLog.update({ where: { id: log.id }, data: { status: "ok", counts, endedAt: ended } });
  await db().integration.update({ where: { id: i.id }, data: { lastSyncAt: started, status: "connected" } });
  await db().usageLedger.create({ data: { workspaceId: i.brand.workspaceId, brandId: i.brandId, kind: "sync", units: 1, ref: log.id } });
  return { syncLogId: log.id, kind: effective, counts, ms: ended.getTime() - started.getTime() };
}

/** Connected integrations whose last sync is older than `everyMs` (or that never synced). */
export async function integrationsDue(now: Date, everyMs: number) {
  return db().integration.findMany({ where: { status: "connected", OR: [{ lastSyncAt: null }, { lastSyncAt: { lte: new Date(now.getTime() - everyMs) } }] }, select: { id: true, brandId: true, key: true } });
}

/** The ToolCtx.connector hook: runs a connector action for a brand with its stored token. */
export function connectorFor(brandId: string, opts: { fetch?: typeof fetch; now?: () => Date } = {}) {
  return async (key: string): Promise<ConnectorActions> => {
    const i = await db().integration.findUnique({ where: { brandId_key: { brandId, key } } });
    if (!i || i.status !== "connected") throw new Error(`${key} is not connected for this brand`);
    const connector = getConnector(key);
    const ctx = { brandId, integrationId: i.id, meta: (i.meta ?? {}) as Record<string, unknown>, token: decryptSecret(i.ciphertext), fetch: opts.fetch ?? fetch, now: opts.now?.() ?? new Date() };
    return {
      act: async (action, input) => {
        const fn = connector.actions[action];
        if (!fn) throw new Error(`${key} has no action "${action}"`);
        return fn(ctx, input);
      },
      verify: connector.verify
        ? async (action, input, result) => {
            const fn = connector.verify?.[action];
            if (!fn) throw new Error(`${key} has no read-back for "${action}"`);
            return fn(ctx, input, result);
          }
        : undefined,
    };
  };
}
