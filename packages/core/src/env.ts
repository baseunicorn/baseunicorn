/** Server environment, validated once. Optional values stay optional: the app runs with none of them (stateless preview). */
import { z } from "zod";

const Env = z.object({
  DATABASE_URL: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  MODEL_FAST: z.string().default("claude-haiku-5-5"),
  MODEL_SMART: z.string().default("claude-sonnet-5-5"),
  AUTH_SECRET: z.string().optional(),
  AUTH_RESEND_KEY: z.string().optional(),
  AUTH_EMAIL_FROM: z.string().optional(),
  STORAGE_DIR: z.string().optional(),
  /** Encrypts connector tokens (AES-256-GCM). Any long random string; changing it disconnects every integration. */
  ENGINE_SECRET_KEY: z.string().optional(),
  SHOPIFY_API_KEY: z.string().optional(),
  SHOPIFY_API_SECRET: z.string().optional(),
  SHOPIFY_API_VERSION: z.string().default("2026-10"),
  NEXT_PUBLIC_SITE_URL: z.string().optional(),
});
export type Env = z.infer<typeof Env>;

let cached: Env | null = null;
export function env(): Env {
  if (!cached) cached = Env.parse(Object.fromEntries(Object.entries(process.env).map(([k, v]) => [k, v === "" ? undefined : v])));
  return cached;
}
