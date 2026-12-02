import { currentUserId } from "@/lib/auth";
import { hireCompany } from "@/lib/brands";
import { db } from "@/lib/db";
import { fail, json } from "@/lib/http";
import { paperclipEnabled } from "@/lib/paperclip";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await currentUserId();
  if (!userId) return fail("Sign in first", 401);
  const { id } = await params;
  const brand = await db().brand.findUnique({ where: { id } });
  if (!brand || brand.userId !== userId) return fail("Brand not found", 404);
  if (!paperclipEnabled()) return fail("This deployment isn't connected to a Paperclip instance. Use the self-host command instead.", 501, { selfHost: true });
  const updated = await hireCompany(brand.id);
  if (updated.status === "failed") return fail(updated.paperclipLog ?? "Paperclip import failed", 502);
  return json({ status: updated.status, companyId: updated.paperclipCompanyId });
}
