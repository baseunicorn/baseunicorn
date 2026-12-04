import { db, hasDb } from "@baseunicorn/core/db";
import { z } from "zod";
import { loadResult } from "@/lib/free";
import { fail, json, zodFail } from "@/lib/http";

export const runtime = "nodejs";

const Body = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  source: z.string().trim().max(60).regex(/^[a-z0-9:_-]+$/),
  slug: z.string().trim().max(4000).optional(),
  utm: z.record(z.string(), z.string().max(200)).optional(),
});

/** "Save this — free account": the email capture on every free-tool result. */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodFail(parsed.error);
  if (!hasDb()) return fail("Saving opens as soon as this deployment is connected to its database.", 503);
  const { email, source, slug, utm } = parsed.data;
  const result = slug ? await loadResult(slug) : null;
  const toolResultId = result && "id" in result ? result.id : undefined;
  const dup = await db().lead.findFirst({ where: { email, source, toolResultId: toolResultId ?? null } });
  if (!dup) await db().lead.create({ data: { email, source, toolResultId, utm } });
  return json({ ok: true });
}
