/**
 * Server helpers for the free tools: per-IP rate limits, cost logging, the shared RDAP cache and shareable results.
 * With a database: limits, cache and results live in Postgres (FreeToolUse, ToolCache, ToolResult).
 * Without one (stateless preview): limits and cache are per-process, and a result's slug encodes its input so
 * /r/<slug> can recompute it deterministically.
 */
import { createHash, randomBytes } from "node:crypto";
import { db, hasDb } from "@baseunicorn/core/db";
import { memoryCache, type Cache } from "@baseunicorn/core/free/rdap";
import { FreeToolKind, type ToolMeta } from "@baseunicorn/core/free/schemas";
import type { Prisma } from "@prisma/client";

/** Rate-limited endpoints that are not shareable free tools: they only count uses (FreeToolUse). */
export type RateKind = FreeToolKind | "extract" | "kit" | "waitlist";

/** Uses per IP per hour. The audit makes a Sonnet call, so it is the tightest; extract and kit also call the model. */
export const HOURLY_LIMIT: Record<RateKind, number> = { names: 20, domain: 40, trademark: 40, identity: 40, audit: 6, extract: 15, kit: 6, waitlist: 10 };
/** Platform-wide daily ceiling on model-backed uses, so a burst can't run up the bill (≈ $3/day for audits). */
export const DAILY_MODEL_CAP: Partial<Record<FreeToolKind, number>> = { names: 5000, audit: 500 };

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return fwd || req.headers.get("x-real-ip") || "local";
}
export const hashIp = (ip: string) => createHash("sha256").update(`${process.env.AUTH_SECRET ?? "baseunicorn"}:${ip}`).digest("hex").slice(0, 32);

const memHits = new Map<string, number[]>();
const HOUR = 60 * 60 * 1000;

export async function checkRate(kind: RateKind, ipHash: string): Promise<{ ok: true } | { ok: false; retryAfter: number }> {
  const since = new Date(Date.now() - HOUR);
  const limit = HOURLY_LIMIT[kind];
  if (hasDb()) {
    const recent = await db().freeToolUse.findMany({ where: { ipHash, kind, at: { gte: since } }, select: { at: true }, orderBy: { at: "asc" }, take: limit });
    if (recent.length >= limit) return { ok: false, retryAfter: Math.max(60, Math.ceil((recent[0].at.getTime() + HOUR - Date.now()) / 1000)) };
    return { ok: true };
  }
  const key = `${kind}:${ipHash}`;
  const hits = (memHits.get(key) ?? []).filter((t) => t > since.getTime());
  memHits.set(key, hits);
  if (hits.length >= limit) return { ok: false, retryAfter: Math.max(60, Math.ceil((hits[0] + HOUR - Date.now()) / 1000)) };
  return { ok: true };
}

/** Should this use be allowed to call the model? False once the platform-wide daily cap is hit (falls back to the engine). */
export async function modelAllowed(kind: FreeToolKind): Promise<boolean> {
  const cap = DAILY_MODEL_CAP[kind];
  if (!cap || !hasDb()) return true;
  const n = await db().freeToolUse.count({ where: { kind, modelCalls: { gt: 0 }, at: { gte: new Date(Date.now() - 24 * HOUR) } } });
  return n < cap;
}

/** Counts a use of a rate-limited endpoint that has no cost meta of its own. Never fails the request. */
export const countUse = (kind: RateKind, ipHash: string, ms = 0) => logUse(kind, ipHash, { ms, modelCalls: 0, inputTokens: 0, outputTokens: 0, costMicroUsd: 0, source: "engine" });

/** Checks the hourly limit and counts the use; returns a 429 message, or null when the caller may go on. */
export async function rateGate(kind: RateKind, req: Request, what: string): Promise<{ message: string; retryAfter: number } | null> {
  const ipHash = hashIp(clientIp(req));
  const rate = await checkRate(kind, ipHash);
  if (!rate.ok) return { message: `You've ${what} a lot in the last hour. Try again in ${Math.ceil(rate.retryAfter / 60)} min.`, retryAfter: rate.retryAfter };
  await countUse(kind, ipHash);
  return null;
}

/** Records the use (rate limit + cost log). Never fails the request. */
export async function logUse(kind: RateKind, ipHash: string, meta: ToolMeta, toolResultId?: string) {
  console.info(`[free] ${kind} ${meta.ms}ms calls=${meta.modelCalls} in=${meta.inputTokens} out=${meta.outputTokens} cost=$${(meta.costMicroUsd / 1e6).toFixed(5)}`);
  if (hasDb()) {
    await db()
      .freeToolUse.create({ data: { kind, ipHash, ms: meta.ms, modelCalls: meta.modelCalls, costMicroUsd: meta.costMicroUsd, toolResultId } })
      .catch((e) => console.error("[free] logUse failed", e instanceof Error ? e.message : e));
  } else {
    const key = `${kind}:${ipHash}`;
    memHits.set(key, [...(memHits.get(key) ?? []), Date.now()]);
  }
}

const mem = memoryCache();
/** Postgres-backed cache shared by every server process. */
export function toolCache(): Cache {
  if (!hasDb()) return mem;
  return {
    async get(key) {
      const row = await db().toolCache.findUnique({ where: { key } }).catch(() => null);
      if (!row || row.expiresAt < new Date()) return undefined;
      return row.value;
    },
    async set(key, value, ttlMs) {
      const expiresAt = new Date(Date.now() + ttlMs);
      const v = value as Prisma.InputJsonValue;
      await db().toolCache.upsert({ where: { key }, update: { value: v, expiresAt }, create: { key, value: v, expiresAt } }).catch(() => undefined);
    },
  };
}

// ── Shareable results
const ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";
export const newSlug = () => Array.from(randomBytes(10), (b) => ALPHABET[b % ALPHABET.length]).join("");
const STATELESS = "s-";

export type StoredResult = { kind: FreeToolKind; input: unknown; output: unknown; createdAt: Date; stateless: boolean; id?: string };

export async function saveResult(kind: FreeToolKind, input: unknown, output: unknown, userId?: string | null): Promise<{ slug: string; id?: string }> {
  if (!hasDb()) return { slug: STATELESS + Buffer.from(JSON.stringify({ k: kind, i: input })).toString("base64url") };
  const slug = newSlug();
  const row = await db().toolResult.create({ data: { kind, input: input as Prisma.InputJsonValue, output: output as Prisma.InputJsonValue, slug, userId: userId ?? undefined } });
  return { slug, id: row.id };
}

/** Stored results come back as saved. Stateless slugs return the input; the caller recomputes the output. */
export async function loadResult(slug: string): Promise<StoredResult | { kind: FreeToolKind; input: unknown; output: null; stateless: true; createdAt: Date } | null> {
  if (slug.startsWith(STATELESS)) {
    try {
      const { k, i } = JSON.parse(Buffer.from(slug.slice(STATELESS.length), "base64url").toString("utf8")) as { k: FreeToolKind; i: unknown };
      return { kind: k, input: i, output: null, stateless: true, createdAt: new Date() };
    } catch {
      return null;
    }
  }
  if (!hasDb() || !/^[a-z0-9]{6,16}$/.test(slug)) return null;
  const row = await db().toolResult.findUnique({ where: { slug } });
  const kind = row && FreeToolKind.safeParse(row.kind);
  return row && kind?.success ? { kind: kind.data, input: row.input, output: row.output, createdAt: row.createdAt, stateless: false, id: row.id } : null;
}
