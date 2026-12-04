import { AuditUrlError, runAudit } from "@baseunicorn/core/audit/index";
import { ZodError } from "zod";
import { currentUserId } from "@/lib/auth";
import { checkRate, clientIp, hashIp, logUse, modelAllowed, saveResult } from "@/lib/free";
import { fail, json, zodFail } from "@/lib/http";

export const runtime = "nodejs";
export const maxDuration = 60;

/** POST /api/audit { url | amazon, country, category } → { slug, output } */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const ipHash = hashIp(clientIp(req));
  const rate = await checkRate("audit", ipHash);
  if (!rate.ok) return fail(`You've run several audits in the last hour. Try again in ${Math.ceil(rate.retryAfter / 60)} min.`, 429, { retryAfter: rate.retryAfter });
  try {
    const r = await runAudit(body, { call: (await modelAllowed("audit")) ? undefined : null });
    // Store what was audited, not the raw snapshot (products can be large); the output is the shareable result.
    const saved = await saveResult("audit", r.input, r.output, await currentUserId().catch(() => null));
    await logUse("audit", ipHash, r.meta, saved.id);
    return json({ slug: saved.slug, output: r.output, meta: { ms: r.meta.ms, source: r.meta.source } }, 201);
  } catch (e) {
    if (e instanceof ZodError) return zodFail(e);
    if (e instanceof AuditUrlError) return fail(e.message, 422, { marketplace: e.marketplace });
    console.error("[audit] failed", e);
    return fail("The audit didn't finish. Try again, or paste the listing details instead.", 500);
  }
}
