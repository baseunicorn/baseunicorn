import { createHash, timingSafeEqual } from "node:crypto";

/**
 * True when the request carries `Authorization: Bearer <CRON_SECRET>`. Vercel Cron sends this header itself; any
 * other scheduler (cron-job.org) is set up to send it. Constant-time compare; a missing or short secret never matches.
 */
export function cronAuthorized(req: Request, secret = process.env.CRON_SECRET): boolean {
  if (!secret || secret.length < 32) return false;
  const got = req.headers.get("authorization") ?? "";
  const digest = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(digest(got), digest(`Bearer ${secret}`));
}
