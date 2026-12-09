/**
 * The one tool contract (ARCHITECTURE §6.1): Zod input, a risk level and run(input, ctx).
 * Approval is not the tool's job — the engine decides from risk, amount and the brand's autonomy settings
 * (packages/engine/src/approvals.ts) and refuses to run an irreversible tool without an approved Approval row.
 */
import { z } from "zod";
import type { ContentSource } from "../content";

export type Risk = "read" | "write" | "irreversible";

export type ToolCtx = {
  brandId: string;
  brand: { id: string; name: string; currency: string; country: string; category: string };
  taskId?: string;
  runId?: string;
  agent?: { id: string; slug: string; managerSlug: string | null };
  content: ContentSource;
  /** Set when this call was parked and the founder decided it (approved tools, ask_founder answers). */
  approval?: { id: string; status: "approved" | "rejected" | "expired"; note: string | null };
  now: Date;
  /** Queue hook supplied by the engine (core can't import the engine). */
  enqueue?: (job: { kind: "run_task"; payload: { taskId: string }; dedupeKey?: string }) => Promise<unknown>;
  /** Connector actions supplied by the engine (core can't import packages/connectors), e.g. connector("shopify").act("update_price", …). */
  connector?: (key: string) => Promise<ConnectorActions>;
};

/** What a read-back saw: whether the provider's current state shows the action applied, and the state itself. */
export type ReadBack = { applied: boolean; observed?: unknown };

export type ConnectorActions = {
  act: (action: string, input: unknown) => Promise<unknown>;
  /** Reads the provider's current state for an action (no write). Absent = the action has no read-back yet. */
  verify?: (action: string, input: unknown, result?: unknown) => Promise<ReadBack>;
};

export type Tool<I = unknown> = {
  name: string;
  description: string;
  input: z.ZodType<I>;
  risk: Risk;
  /** Autonomy group (ARCHITECTURE §6.6). Defaults to the tool name. */
  group?: string;
  /** Acts outside BaseUnicorn (store, customers, suppliers, ad platforms). External writes start on `ask`. */
  external?: boolean;
  /** Money or legal effect: autonomy can never go below `notify`. */
  moneyOrLegal?: boolean;
  /** Always parks for the founder; the answer comes back as ctx.approval.note (ask_founder). */
  askFounder?: boolean;
  /** Output contains third-party text (web pages, emails, reviews): the engine wraps it as untrusted data. */
  untrusted?: boolean;
  /** Works without a brand (reference data, checks). Only these are offered by the MCP server when no brand is set. */
  brandless?: boolean;
  /** Exported by packages/mcp (default true for read/write tools; never for irreversible or task-bound tools). */
  mcp?: boolean;
  /** Money this call commits, in the brand's minor units (checked against brand.approvalThresholdMinor). */
  amountMinor?: (input: I, ctx: ToolCtx) => number | undefined;
  summarize: (input: I) => string;
  run: (input: I, ctx: ToolCtx) => Promise<unknown>;
};

// Each tool keeps its own input type; the registry stores them erased.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyTool = Tool<any>;

export const defineTool = <I>(t: Tool<I>): Tool<I> => t;

/** A failure the model should see and can recover from (returned as an is_error tool result). */
export class ToolError extends Error {}

export type Registry = Map<string, AnyTool>;
export const makeRegistry = (tools: AnyTool[]): Registry => {
  const r: Registry = new Map();
  for (const t of tools) {
    if (r.has(t.name)) throw new Error(`Duplicate tool name: ${t.name}`);
    r.set(t.name, t);
  }
  return r;
};

/** JSON schema for the Messages API `tools` array. */
export function toolSchema(t: AnyTool) {
  const schema = z.toJSONSchema(t.input, { io: "input" }) as Record<string, unknown>;
  delete schema.$schema;
  return { name: t.name, description: t.description, input_schema: { ...schema, type: "object" as const } };
}
