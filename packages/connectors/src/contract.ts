/**
 * The connector contract (ARCHITECTURE §7.1). A connector syncs normalised rows for one brand, may accept webhooks,
 * and exposes actions that core tools call through ToolCtx.connector (risk levels live on the tools, not here).
 */
export type SyncCounts = Record<string, number>;

export type SyncCtx = {
  brandId: string;
  integrationId: string;
  meta: Record<string, unknown>;
  token: string;
  fetch: typeof fetch;
  now: Date;
  /** Adds to the SyncLog counts. */
  count: (what: string, n?: number) => void;
};

export type ActionCtx = Omit<SyncCtx, "count">;

/**
 * Thrown by an action when we can't know whether the provider applied the write (timeout, dropped connection, 5xx).
 * The engine's ledger marks it unknown_outcome and reads back before any retry (CLAUDE.md rule 12).
 */
export class UnknownOutcome extends Error {
  readonly unknownOutcome = true;
}
export const isUnknownOutcome = (e: unknown): e is UnknownOutcome => Boolean(e && typeof e === "object" && (e as { unknownOutcome?: boolean }).unknownOutcome);

export type ReadBack = { applied: boolean; observed?: unknown };

export type Connector = {
  key: string;
  auth: "oauth" | "api_key";
  scopes: string[];
  sync: { full(ctx: SyncCtx): Promise<void>; incremental(ctx: SyncCtx, since: Date): Promise<void> };
  /** Webhook topics this connector subscribes to when the runtime has webhooks (capabilities.webhooks). */
  webhookTopics?: string[];
  actions: Record<string, (ctx: ActionCtx, input: unknown) => Promise<unknown>>;
  /** Read-back per action: the provider's current state, to verify a write and to reconcile an unknown outcome. */
  verify?: Record<string, (ctx: ActionCtx, input: unknown, result?: unknown) => Promise<ReadBack>>;
};

export const defineConnector = (c: Connector) => c;
