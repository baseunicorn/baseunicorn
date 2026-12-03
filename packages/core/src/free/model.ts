/**
 * The one model call a free tool may make (ARCHITECTURE §5): fast tier for names, smart tier for the audit summary.
 * Injectable so tests use a scripted function and never hit the network. Prices match packages/engine/src/model.ts
 * (USD per million tokens == micro-USD per token) and honour the same MODEL_PRICES override.
 */
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";

export type Tier = "smart" | "fast";
export type Usage = { inputTokens: number; outputTokens: number };
export type StructuredCall = <T>(req: { tier: Tier; system: string; user: string; schema: z.ZodType<T>; maxTokens: number }) => Promise<{ data: T | null; usage: Usage }>;

const PRICES: Record<Tier, { in: number; out: number }> = { smart: { in: 2, out: 10 }, fast: { in: 0.1, out: 0.5 } };
export function costMicroUsd(tier: Tier, u: Usage): number {
  let p = PRICES[tier];
  if (process.env.MODEL_PRICES) {
    try {
      p = { ...p, ...(JSON.parse(process.env.MODEL_PRICES) as Record<Tier, { in: number; out: number }>)[tier] };
    } catch {
      /* keep defaults */
    }
  }
  return Math.round(u.inputTokens * p.in + u.outputTokens * p.out);
}

export const modelFor = (tier: Tier) => (tier === "smart" ? process.env.MODEL_SMART || "claude-sonnet-5-5" : process.env.MODEL_FAST || "claude-haiku-5-5");
export const hasModelKey = () => Boolean(process.env.ANTHROPIC_API_KEY);

let client: Anthropic | null = null;

/** Real call. Low effort and a short timeout: these are quick, cheap, user-facing calls. Never throws. */
export const anthropicCall: StructuredCall = async ({ tier, system, user, schema, maxTokens }) => {
  const zero = { inputTokens: 0, outputTokens: 0 };
  if (!hasModelKey()) return { data: null, usage: zero };
  client ??= new Anthropic({ maxRetries: 0 });
  try {
    // Fast tier: thinking off (Haiku allows it at low effort) and a 4.5 s cut-off, so a free tool still answers in
    // under 5 s; measured 4 Dec 2026 at ~3.8 s for 12 names. Smart tier: adaptive thinking at low effort.
    const res = await client.messages.parse(
      {
        model: modelFor(tier),
        max_tokens: maxTokens,
        system,
        messages: [{ role: "user", content: user }],
        ...(tier === "fast" ? { thinking: { type: "disabled" as const } } : {}),
        output_config: { effort: "low", format: zodOutputFormat(schema) },
      },
      { timeout: tier === "fast" ? 4_500 : 40_000 },
    );
    const usage = { inputTokens: res.usage.input_tokens, outputTokens: res.usage.output_tokens };
    if (res.stop_reason === "refusal") return { data: null, usage };
    return { data: (res.parsed_output as unknown as ReturnType<typeof schema.parse>) ?? null, usage };
  } catch (err) {
    console.error(`[free] ${tier} call failed, using the deterministic result`, err instanceof Error ? err.message : err);
    return { data: null, usage: zero };
  }
};
