import { currentUserId } from "@/lib/auth";
import { fail, json, zodFail } from "@/lib/http";
import { enqueueKit, queueEnabled } from "@/lib/queue";
import { KitInput } from "@/lib/schemas";
import { createKit } from "@/lib/store";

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
  const kit = await createKit(parsed.data, await currentUserId());
  if (!kit.stateless && queueEnabled()) await enqueueKit(kit.id);
  return json({ id: kit.stateless ? kit.id : kit.shareSlug, stateless: kit.stateless }, 201);
}
