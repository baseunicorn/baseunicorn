import { currentUserId } from "@/lib/auth";
import { syncApprovals } from "@/lib/brands";
import { db } from "@/lib/db";
import { fail, json } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await currentUserId();
  if (!userId) return fail("Sign in first", 401);
  const { id } = await params;
  const brand = await db().brand.findUnique({ where: { id } });
  if (!brand || brand.userId !== userId) return fail("Brand not found", 404);
  await syncApprovals(id).catch((e) => console.error("[approvals] sync failed", e));
  const approvals = await db().approval.findMany({ where: { brandId: id }, orderBy: [{ status: "asc" }, { createdAt: "asc" }] });
  return json({ approvals });
}
