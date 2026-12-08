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

/** idempotencyKey: set by the engine for each external write; send it where the provider supports one. */
export type ActionCtx = Omit<SyncCtx, "count"> & { idempotencyKey?: string };

export type Connector = {
  key: string;
  auth: "oauth" | "api_key";
  scopes: string[];
  sync: { full(ctx: SyncCtx): Promise<void>; incremental(ctx: SyncCtx, since: Date): Promise<void> };
  /** Webhook topics this connector subscribes to when the runtime has webhooks (capabilities.webhooks). */
  webhookTopics?: string[];
  actions: Record<string, (ctx: ActionCtx, input: unknown) => Promise<unknown>>;
};

export const defineConnector = (c: Connector) => c;
