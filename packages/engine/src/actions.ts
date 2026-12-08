/**
 * External write ledger (CLAUDE.md rule 12): idempotency key persisted → provider call → read-back verification.
 * Every connector action a tool makes goes through executeAction, which also enforces the brand's
 * "pause all external writes" switch before anything is sent.
 *
 *   succeeded       → the same key returns the stored result; the provider is not called again
 *   unknown_outcome → (timeout, no answer, read-back mismatch, or a crash mid-call left it pending)
 *                     read back first: applied → succeeded; not applied → call again; can't tell → refuse, nothing sent
 *   failed/blocked  → a new attempt may call the provider
 * A new key with the same payload as an open unknown_outcome is reconciled the same way, so a timed-out write is never
 * retried blind even when the agent asks again in a new tool call.
 */
import { createHash } from "node:crypto";
import { Prisma, type ConnectorActionExecution } from "@prisma/client";
import { isUnknownOutcome } from "@baseunicorn/connectors";
import { db } from "@baseunicorn/core/db";
import { ToolError, type ConnectorActions, type ToolCtx } from "@baseunicorn/core/tools";

/** Stable JSON (sorted keys), so the same payload always hashes the same. */
const stable = (v: unknown): string =>
  Array.isArray(v) ? `[${v.map(stable).join(",")}]` : v && typeof v === "object" ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${stable((v as Record<string, unknown>)[k])}`).join(",")}}` : JSON.stringify(v ?? null);
export const payloadHash = (provider: string, action: string, input: unknown) => createHash("sha256").update(stable({ provider, action, input })).digest("hex");

export class WritesPaused extends ToolError {}

export type ActionSpec = {
  brandId: string;
  provider: string;
  action: string;
  input: unknown;
  idempotencyKey: string;
  runId?: string;
  toolUseId?: string;
  approvalId?: string;
  now?: () => Date;
};

const json = (v: unknown) => (v === undefined ? Prisma.DbNull : (JSON.parse(JSON.stringify(v ?? null)) as Prisma.InputJsonValue));
const message = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 2000);
const OPEN = ["pending", "unknown_outcome"] as const;

/** Reads back an open row. Returns its result when the provider shows it applied, null when it didn't; throws when we can't tell. */
async function reconcile(row: ConnectorActionExecution, actions: ConnectorActions, now: Date): Promise<{ applied: true; result: unknown } | { applied: false }> {
  if (!actions.verify) throw new ToolError(`An earlier ${row.provider} ${row.action} may or may not have gone through, and it can't be checked automatically. Nothing was sent again; check ${row.provider} by hand.`);
  let rb;
  try {
    rb = await actions.verify(row.action, row.payload, row.result ?? undefined);
  } catch (e) {
    await db().connectorActionExecution.update({ where: { id: row.id }, data: { error: `reconcile failed: ${message(e)}` } });
    throw new ToolError(`An earlier ${row.provider} ${row.action} may or may not have gone through, and ${row.provider} couldn't be checked just now (${message(e)}). Nothing was sent again; it will be checked before any retry.`);
  }
  if (rb.applied) {
    const result = row.result ?? { done: true, reconciled: true };
    await db().connectorActionExecution.update({ where: { id: row.id }, data: { status: "succeeded", readBack: json(rb.observed), result: json(result), verifiedAt: now, reconciledAt: now, error: null } });
    return { applied: true, result };
  }
  await db().connectorActionExecution.update({ where: { id: row.id }, data: { status: "failed", readBack: json(rb.observed), reconciledAt: now, error: "reconciled: not applied in the provider" } });
  return { applied: false };
}

/** Runs one connector action through the ledger. `actions` is the raw connector for spec.provider. */
export async function executeAction(spec: ActionSpec, getActions: () => Promise<ConnectorActions>): Promise<unknown> {
  const now = () => spec.now?.() ?? new Date();
  const hash = payloadHash(spec.provider, spec.action, spec.input);
  const key = { brandId_idempotencyKey: { brandId: spec.brandId, idempotencyKey: spec.idempotencyKey } };
  const base = { brandId: spec.brandId, provider: spec.provider, action: spec.action, idempotencyKey: spec.idempotencyKey, payloadHash: hash, payload: JSON.parse(JSON.stringify(spec.input ?? {})) as Prisma.InputJsonValue, runId: spec.runId, toolUseId: spec.toolUseId, approvalId: spec.approvalId };

  // 1. Pause switch: checked in the engine, before any connector code runs.
  const brand = await db().brand.findUniqueOrThrow({ where: { id: spec.brandId }, select: { writesPausedAt: true } });
  if (brand.writesPausedAt) {
    await db().connectorActionExecution.upsert({ where: key, create: { ...base, status: "blocked", error: "external writes paused" }, update: { status: "blocked", error: "external writes paused" } });
    throw new WritesPaused(`External writes are paused for this brand (since ${brand.writesPausedAt.toISOString()}). Nothing was sent to ${spec.provider}. Unpause in Settings to continue.`);
  }

  const existing = await db().connectorActionExecution.findUnique({ where: key });
  if (existing && existing.payloadHash !== hash) throw new ToolError(`Refused: this ${spec.provider} ${spec.action} call was already recorded with a different payload. Ask again as a new action.`);
  if (existing?.status === "succeeded") return existing.result;

  const actions = await getActions();

  // 2. Reconcile before any retry: this key's open row, and any other open row with the same payload.
  const open = await db().connectorActionExecution.findMany({ where: { brandId: spec.brandId, payloadHash: hash, status: { in: [...OPEN] } }, orderBy: { createdAt: "asc" } });
  for (const row of open) {
    const r = await reconcile(row, actions, now());
    if (r.applied) {
      if (row.id !== existing?.id) await db().connectorActionExecution.upsert({ where: key, create: { ...base, status: "succeeded", result: json(r.result), verifiedAt: now(), reconciledAt: now(), error: `already applied by ${row.idempotencyKey}` }, update: { status: "succeeded", result: json(r.result), verifiedAt: now(), reconciledAt: now() } });
      return r.result;
    }
  }

  // 3. Persist the key before the call.
  const row = await db().connectorActionExecution.upsert({ where: key, create: { ...base, status: "pending", attempts: 1 }, update: { status: "pending", attempts: { increment: 1 }, error: null } });

  // 4. Call the provider.
  let result: unknown;
  try {
    result = await actions.act(spec.action, spec.input);
  } catch (e) {
    if (isUnknownOutcome(e)) {
      await db().connectorActionExecution.update({ where: { id: row.id }, data: { status: "unknown_outcome", error: message(e) } });
      throw new ToolError(`${message(e)}. It will be checked in ${spec.provider} before anything is sent again.`);
    }
    await db().connectorActionExecution.update({ where: { id: row.id }, data: { status: "failed", error: message(e) } });
    throw e;
  }

  // 5. Read back. No read-back for this action → recorded as succeeded on the provider's word (verifiedAt stays null).
  if (!actions.verify) {
    await db().connectorActionExecution.update({ where: { id: row.id }, data: { status: "succeeded", result: json(result) } });
    return result;
  }
  try {
    const rb = await actions.verify(spec.action, spec.input, result);
    await db().connectorActionExecution.update({
      where: { id: row.id },
      data: rb.applied
        ? { status: "succeeded", result: json(result), readBack: json(rb.observed), verifiedAt: now() }
        : { status: "unknown_outcome", result: json(result), readBack: json(rb.observed), error: "provider said done but the read-back doesn't show it yet" },
    });
    if (!rb.applied) throw new ToolError(`${spec.provider} accepted the change but reading it back doesn't show it yet. It will be checked again before any retry.`);
  } catch (e) {
    if (e instanceof ToolError) throw e;
    await db().connectorActionExecution.update({ where: { id: row.id }, data: { status: "unknown_outcome", result: json(result), error: `read-back failed: ${message(e)}` } });
    throw new ToolError(`${spec.provider} accepted the change but it couldn't be read back (${message(e)}). It will be checked before any retry.`);
  }
  return { ...(result && typeof result === "object" ? result : { result }), verified: true };
}

/**
 * The connector a tool sees for one tool call: every act() goes through the ledger with the key
 * `<runId>:<toolUseId>:<n>`, so re-running the same call (resume after a crash) reuses the same keys.
 */
export function ledgeredConnector(c: { brandId: string; runId: string; toolUseId: string; approvalId?: string; now?: () => Date }, inner: ToolCtx["connector"]): ToolCtx["connector"] {
  if (!inner) return undefined;
  let n = 0;
  return async (provider: string): Promise<ConnectorActions> => ({
    act: (action, input) =>
      executeAction({ ...c, provider, action, input, idempotencyKey: `${c.runId}:${c.toolUseId}:${n++}` }, () => inner(provider)),
  });
}

/** Pause or resume all external writes for a brand (Settings, WhatsApp "PAUSE"). */
export async function setWritesPaused(brandId: string, paused: boolean, by: string, now = new Date()) {
  await db().brand.update({ where: { id: brandId }, data: paused ? { writesPausedAt: now, writesPausedBy: by } : { writesPausedAt: null, writesPausedBy: null } });
}
