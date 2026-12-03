/**
 * The only place the run mode (cloud | desktop | selfhost) is read. Features ask for a capability,
 * never for the mode (ARCHITECTURE §10.2). A new difference between modes = a new capability here first.
 * A test (test/runtime.test.ts) fails if any other file reads BASEUNICORN_MODE.
 */
import { z } from "zod";

export const Mode = z.enum(["cloud", "desktop", "selfhost"]);
export type Mode = z.infer<typeof Mode>;

export const capabilities = (mode: Mode) => ({
  /** desktop: single local owner, no login screen */
  auth: mode === "desktop" ? ("local-owner" as const) : ("email" as const),
  /** plans/entitlements enforced only in cloud */
  billing: mode === "cloud",
  aiKey: mode === "cloud" ? ("platform" as const) : ("user" as const),
  /** desktop polls instead (no webhooks reach a laptop) */
  webhooks: mode !== "desktop",
  /** incremental sync interval in ms when webhooks are off */
  pollEvery: mode === "desktop" ? 10 * 60_000 : null,
  storage: mode === "cloud" ? ("s3" as const) : ("local" as const),
  notify: mode === "desktop" ? ("os" as const) : ("email" as const),
  multiTenant: mode === "cloud",
  /** run missed cron slots once on wake */
  catchUp: mode === "desktop",
  /** concurrent agent runs per engine process (a laptop runs at most 2) */
  workers: mode === "desktop" ? 2 : 4,
});
export type Capabilities = ReturnType<typeof capabilities>;

/** Reads BASEUNICORN_MODE (default "selfhost"). Throws on an unknown value so a typo never silently changes behaviour. */
export function currentMode(env: Record<string, string | undefined> = process.env): Mode {
  const raw = env.BASEUNICORN_MODE?.trim();
  if (!raw) return "selfhost";
  const parsed = Mode.safeParse(raw);
  if (!parsed.success) throw new Error(`BASEUNICORN_MODE must be one of cloud | desktop | selfhost (got "${raw}")`);
  return parsed.data;
}

let cached: Capabilities | null = null;
/** Capabilities for this process. */
export function caps(): Capabilities {
  if (!cached) cached = capabilities(currentMode());
  return cached;
}
