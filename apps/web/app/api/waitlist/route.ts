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
  await db().waitlist.upsert({
    where: { email_plan: { email: parsed.data.email, plan: parsed.data.plan } },
    update: { currency: parsed.data.currency },
    create: parsed.data,
  });
  return json({ ok: true });
}
