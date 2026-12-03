/**
 * Model layer. Model stack is decided (CLAUDE.md): Haiku for extraction/bulk, Sonnet for reasoning.
 * Everything here is optional — without ANTHROPIC_API_KEY the deterministic engine writes every section.
 */
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { LabelJson } from "../schemas";

export const MODEL_FAST = process.env.MODEL_FAST || "claude-haiku-5-5";
export const MODEL_SMART = process.env.MODEL_SMART || "claude-sonnet-5-5";

export const hasAI = () => Boolean(process.env.ANTHROPIC_API_KEY);

let client: Anthropic | null = null;
function ai() {
  if (!client) client = new Anthropic({ timeout: 75_000, maxRetries: 1 });
  return client;
}

export const AiKitDraft = z.object({
  summary: z.object({
    headline: z.string().describe("One sentence: what the product is and for whom"),
    product: z.string().describe("2-3 sentences describing the product concretely"),
    customer: z.string().describe("The primary target customer, specific (age, life stage, context)"),
    pains: z.array(z.string()).describe("3 customer pains or jobs-to-be-done"),
    whereTheyShop: z.array(z.string()).describe("2-4 places this customer already buys the category"),
    risks: z.array(z.string()).describe("3 honest risks to this idea"),
  }),
  names: z.array(z.object({ name: z.string(), rationale: z.string() })).describe("Exactly 3 original brand name options, not existing brands"),
  positioning: z.object({
    statement: z.string().describe("For <customer> who <need>, <brand> is the <frame> that <benefit>, unlike <alternative>."),
    pitch: z.string().describe("One-line pitch, under 15 words"),
    pillars: z.array(z.string()).describe("3 brand pillars"),
    proofPoints: z.array(z.string()).describe("3 proof points the brand must earn (tests, certifications, sourcing)"),
    tone: z.array(z.string()).describe("3 tone-of-voice words"),
  }),
  spec: z.object({
    format: z.string(),
    packSize: z.string(),
    components: z.array(z.object({ item: z.string(), spec: z.string(), note: z.string() })).describe("4-8 spec / BOM lines"),
    tests: z.array(z.string()).describe("Tests and certificates needed before launch"),
    openQuestions: z.array(z.string()).describe("3 questions to resolve with a manufacturer"),
  }),
});
export type AiKitDraft = z.infer<typeof AiKitDraft>;

const SYSTEM = `You are the Strategy and Product team of BaseUnicorn, an operating system for consumer brands.
You write like an experienced operator: concrete, specific, numbers over adjectives, no hype.
Rules:
- Never invent regulatory facts, prices of real suppliers or market-size numbers. If unsure, phrase as a question to resolve.
- Never suggest disease, cure or treatment claims.
- Brand names must be original. Do not reuse well-known brand names.
- Keep every string short enough to fit on a phone screen card.`;

export async function draftKit(input: { idea: string; details?: string; country: string; category: string; price: string; budget: string; brandFacts?: string }): Promise<AiKitDraft | null> {
  if (!hasAI()) return null;
  const user = [
    input.brandFacts ? `Existing brand facts:\n${input.brandFacts}` : `Product idea: ${input.idea}`,
    input.details ? `Details: ${input.details}` : "",
    `Country: ${input.country}`,
    `Category: ${input.category}`,
    `Target shelf price: ${input.price}`,
    `Launch budget: ${input.budget}`,
    "Draft the brand kit sections.",
  ].filter(Boolean).join("\n");
  try {
    const res = await ai().messages.parse({
      model: MODEL_SMART,
      max_tokens: 8000,
      system: SYSTEM,
      messages: [{ role: "user", content: user }],
      output_config: { effort: "low", format: zodOutputFormat(AiKitDraft) },
    });
    if (res.stop_reason === "refusal") return null;
    return res.parsed_output ?? null;
  } catch (err) {
    console.error("[ai] draftKit failed, falling back to engine", err instanceof Error ? err.message : err);
    return null;
  }
}

/** Haiku: label photo → structured label fields. */
export async function extractLabelFromImage(base64: string, mediaType: "image/jpeg" | "image/png" | "image/webp" | "image/gif") {
  if (!hasAI()) return null;
  const res = await ai().messages.parse({
    model: MODEL_FAST,
    max_tokens: 4000,
    system: "Extract every field printed on this product label. Copy text exactly. Leave a field out if it is not visible. Never guess numbers.",
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: mediaType, data: base64 } },
          { type: "text", text: "Extract the label fields." },
        ],
      },
    ],
    output_config: { format: zodOutputFormat(LabelJson) },
  });
  return res.stop_reason === "refusal" ? null : (res.parsed_output ?? null);
}

/** Haiku: messy store-page text → product facts. */
export const StoreFacts = z.object({
  brandName: z.string(),
  productName: z.string(),
  description: z.string(),
  price: z.number().describe("Current selling price as a number, 0 if not found"),
  netQuantity: z.string(),
  claims: z.array(z.string()),
});
export async function extractStoreFacts(pageText: string) {
  if (!hasAI()) return null;
  const res = await ai().messages.parse({
    model: MODEL_FAST,
    max_tokens: 2000,
    system: "Extract product facts from this store page text. Copy claims verbatim. Use empty strings when unknown.",
    messages: [{ role: "user", content: pageText.slice(0, 20000) }],
    output_config: { format: zodOutputFormat(StoreFacts) },
  });
  return res.stop_reason === "refusal" ? null : (res.parsed_output ?? null);
}
