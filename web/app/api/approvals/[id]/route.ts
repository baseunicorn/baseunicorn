import { currentUserId } from "@/lib/auth";
import { decide } from "@/lib/brands";
import { fail, json } from "@/lib/http";
import { z } from "zod";

export const runtime = "nodejs";
const Body = z.object({ decision: z.enum(["approved", "rejected"]) });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await currentUserId();
  if (!userId) return fail("Sign in first", 401);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("decision must be approved or rejected");
  const { id } = await params;
  const updated = await decide(id, userId, parsed.data.decision).catch(() => null);
  if (!updated) return fail("Approval not found", 404);
  return json({ approval: updated });
}
