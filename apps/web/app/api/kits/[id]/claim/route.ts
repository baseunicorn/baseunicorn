import { currentUserId } from "@/lib/auth";
import { fail, json } from "@/lib/http";
import { claimKit, getKit } from "@baseunicorn/core/kit/store";

export const runtime = "nodejs";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await currentUserId();
  if (!userId) return fail("Sign in to save this kit", 401);
  const { id } = await params;
  const kit = await getKit(id);
  if (!kit || kit.stateless) return fail("Kit not found", 404);
  if (kit.userId && kit.userId !== userId) return fail("This kit belongs to someone else", 403);
  await claimKit(kit.id, userId);
  return json({ ok: true, id: kit.shareSlug });
}
