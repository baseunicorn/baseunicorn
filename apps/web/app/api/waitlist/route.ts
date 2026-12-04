import { db, hasDb } from "@baseunicorn/core/db";
import { rateGate } from "@/lib/free";
import { fail, json, zodFail } from "@/lib/http";
import { WaitlistInput } from "@baseunicorn/core/schemas";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const parsed = WaitlistInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodFail(parsed.error);
  if (!hasDb()) return fail("The waitlist opens as soon as this deployment is connected to its database.", 503);
  const limited = await rateGate("waitlist", req, "joined the waitlist");
  if (limited) return fail(limited.message, 429, { retryAfter: limited.retryAfter });
  const { email, plan, currency, profile } = parsed.data;
  await db().waitlist.upsert({
    where: { email_plan: { email, plan } },
    update: { currency, ...(profile ? { profile } : {}) },
    create: { email, plan, currency, ...(profile ? { profile } : {}) },
  });
  return json({ ok: true });
}
