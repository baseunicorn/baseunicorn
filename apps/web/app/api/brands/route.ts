import { currentUserId } from "@/lib/auth";
import { createBrandFromKit, PlanLimitError } from "@baseunicorn/core/brand";
import { fail, json } from "@/lib/http";
import { claimKit, getKit } from "@baseunicorn/core/kit/store";
import { z } from "zod";

export const runtime = "nodejs";
const Body = z.object({ kitId: z.string().min(1), name: z.string().trim().max(80).optional() });

export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return fail("Sign in first", 401);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("kitId is required");
  const kit = await getKit(parsed.data.kitId);
  if (!kit || kit.stateless) return fail("Kit not found", 404);
  if (kit.userId && kit.userId !== userId) return fail("This kit belongs to someone else", 403);
  if (kit.status !== "complete") return fail("Wait for the kit to finish generating", 409);
  await claimKit(kit.id, userId);
  try {
    const brand = await createBrandFromKit(kit, userId, parsed.data.name);
    return json({ id: brand.id }, 201);
  } catch (e) {
    if (e instanceof PlanLimitError) return fail(e.message, 403);
    throw e;
  }
}
