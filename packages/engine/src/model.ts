/**
 * The model boundary. The loop only sees ModelClient; AnthropicModel calls the Messages API and ScriptedModel
 * replays canned responses in tests. Models are decided (CLAUDE.md): smart = Sonnet (agent loops, reasoning),
 * fast = Haiku (extraction, bulk). IDs come from env.
 */
import Anthropic from "@anthropic-ai/sdk";

export type Tier = "smart" | "fast";
export type Message = Anthropic.MessageParam;
export type Block = Anthropic.ContentBlockParam;
export type ToolSchema = Anthropic.Tool;
export type ToolUse = { id: string; name: string; input: unknown };
export type Usage = { inputTokens: number; outputTokens: number; cacheReadTokens: number; cacheWriteTokens: number };
export type ModelRequest = { tier: Tier; system: string; tools: ToolSchema[]; messages: Message[]; maxTokens?: number };
export type ModelResponse = { content: Block[]; stopReason: string; usage: Usage; model: string };

export interface ModelClient {
  create(req: ModelRequest): Promise<ModelResponse>;
}

export const modelId = (tier: Tier) => (tier === "smart" ? process.env.MODEL_SMART || "claude-sonnet-5-5" : process.env.MODEL_FAST || "claude-haiku-5-5");

/** USD per million tokens == micro-USD per token. Override with MODEL_PRICES='{"smart":{"in":2,...}}'. */
const DEFAULT_PRICES: Record<Tier, { in: number; out: number; cacheRead: number; cacheWrite: number }> = {
  smart: { in: 2, out: 10, cacheRead: 0.1, cacheWrite: 2.5 },
  fast: { in: 0.1, out: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
};
export function costMicroUsd(tier: Tier, u: Usage): number {
  const p = process.env.MODEL_PRICES ? { ...DEFAULT_PRICES, ...JSON.parse(process.env.MODEL_PRICES) }[tier] : DEFAULT_PRICES[tier];
  return Math.round(u.inputTokens * p.in + u.outputTokens * p.out + u.cacheReadTokens * p.cacheRead + u.cacheWriteTokens * p.cacheWrite);
}

export const toolUses = (content: Block[]): ToolUse[] =>
  content.filter((b): b is Anthropic.ToolUseBlockParam => b.type === "tool_use").map((b) => ({ id: b.id, name: b.name, input: b.input }));

export const finalText = (content: Block[]) =>
  content
    .filter((b): b is Anthropic.TextBlockParam => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();

export class AnthropicModel implements ModelClient {
  constructor(private client = new Anthropic({ maxRetries: 2 })) {}

  async create(req: ModelRequest): Promise<ModelResponse> {
    const model = modelId(req.tier);
    const res = await this.client.messages.create({
      model,
      max_tokens: req.maxTokens ?? 16000,
      // Stable prefix first (tools → system), cached; the top-level breakpoint caches the growing transcript.
      system: [{ type: "text", text: req.system, cache_control: { type: "ephemeral" } }],
      tools: req.tools,
      messages: req.messages,
      cache_control: { type: "ephemeral" },
    });
    return {
      // Stored and replayed unchanged (thinking blocks included) on the next request.
      content: res.content as unknown as Block[],
      stopReason: res.stop_reason ?? "end_turn",
      usage: {
        inputTokens: res.usage.input_tokens,
        outputTokens: res.usage.output_tokens,
        cacheReadTokens: res.usage.cache_read_input_tokens ?? 0,
        cacheWriteTokens: res.usage.cache_creation_input_tokens ?? 0,
      },
      model: res.model,
    };
  }
}

type Step = ModelResponse | ((req: ModelRequest) => ModelResponse);

/** Replays scripted responses in order and records every request. Throws when the script runs out. */
export class ScriptedModel implements ModelClient {
  readonly requests: ModelRequest[] = [];
  constructor(private steps: Step[]) {}
  async create(req: ModelRequest): Promise<ModelResponse> {
    this.requests.push(structuredClone(req));
    const step = this.steps.shift();
    if (!step) throw new Error("ScriptedModel: no more scripted responses");
    return typeof step === "function" ? step(req) : step;
  }
  get remaining() {
    return this.steps.length;
  }
}

const usage = (o: Partial<Usage> = {}): Usage => ({ inputTokens: 100, outputTokens: 20, cacheReadTokens: 0, cacheWriteTokens: 0, ...o });
let seq = 0;
/** Test helpers for building scripted responses. */
export const say = (text: string, u?: Partial<Usage>): ModelResponse => ({ content: [{ type: "text", text }], stopReason: "end_turn", usage: usage(u), model: "scripted" });
export const call = (name: string, input: unknown, opts: { id?: string; text?: string; usage?: Partial<Usage> } = {}): ModelResponse => ({
  content: [...(opts.text ? [{ type: "text" as const, text: opts.text }] : []), { type: "tool_use", id: opts.id ?? `toolu_${++seq}`, name, input }],
  stopReason: "tool_use",
  usage: usage(opts.usage),
  model: "scripted",
});
export const calls = (list: { name: string; input: unknown; id?: string }[]): ModelResponse => ({
  content: list.map((c) => ({ type: "tool_use" as const, id: c.id ?? `toolu_${++seq}`, name: c.name, input: c.input })),
  stopReason: "tool_use",
  usage: usage(),
  model: "scripted",
});
