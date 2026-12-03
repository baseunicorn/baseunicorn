/** Engine limits (ARCHITECTURE §6.2). Per-brand overrides live in brand.profile.limits. */
import { z } from "zod";

export const Limits = z.object({
  maxSteps: z.number().int().positive().default(25),
  maxRunsPerTaskPerDay: z.number().int().positive().default(10),
  maxDepth: z.number().int().positive().default(4),
  maxOpenSubtasks: z.number().int().positive().default(10),
});
export type Limits = z.infer<typeof Limits>;
export const LIMITS: Limits = Limits.parse({});

export function limitsFor(brand: { profile: unknown }): Limits {
  const o = (brand.profile as { limits?: unknown } | null)?.limits;
  const parsed = Limits.partial().safeParse(o ?? {});
  return { ...LIMITS, ...(parsed.success ? parsed.data : {}) };
}

export const OPEN_TASK = ["todo", "running", "waiting_approval", "blocked"] as const;
