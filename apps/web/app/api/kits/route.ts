import { currentUserId } from "@/lib/auth";
import { rateGate } from "@/lib/free";
import { fail, json, zodFail } from "@/lib/http";
import { KitInput } from "@baseunicorn/core/schemas";
import { createKit } from "@baseunicorn/core/kit/store";

export const runtime = "nodejs";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("Invalid JSON");
  }
  const parsed = KitInput.safeParse(body);
  if (!parsed.success) return zodFail(parsed.error);
  const limited = await rateGate("kit", req, "made brand kits");
  if (limited) return fail(limited.message, 429, { retryAfter: limited.retryAfter });
  const kit = await createKit(parsed.data, await currentUserId());
  return json({ id: kit.stateless ? kit.id : kit.shareSlug, stateless: kit.stateless }, 201);
}
