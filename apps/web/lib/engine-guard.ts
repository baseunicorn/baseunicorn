/**
 * Which deployments may drain the engine queue (DECISIONS 2026-12-08). Vercel Preview shares the production
 * database, so a preview drain would run agents, resume approvals and call providers with a branch's untested code.
 * Allowed: Vercel Production, anything not on Vercel (local dev, self-host, Docker), and a Preview only when
 * ENGINE_ON_PREVIEW=1 is set for it (use that once Preview has its own database).
 */
export type EngineGate = { allowed: true } | { allowed: false; reason: string };

export function engineGate(env: Record<string, string | undefined> = process.env): EngineGate {
  const vercelEnv = env.VERCEL_ENV;
  if (!vercelEnv || vercelEnv === "production") return { allowed: true };
  if (env.ENGINE_ON_PREVIEW === "1") return { allowed: true };
  return { allowed: false, reason: `The engine only runs on the production deployment (VERCEL_ENV=${vercelEnv}); set ENGINE_ON_PREVIEW=1 once this deployment has its own database` };
}
