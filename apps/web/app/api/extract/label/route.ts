import { extractLabelFromImage, hasAI } from "@baseunicorn/core/kit/ai";
import { rateGate } from "@/lib/free";
import { fail, json } from "@/lib/http";

export const runtime = "nodejs";
export const maxDuration = 60;

const TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;

export async function POST(req: Request) {
  if (!hasAI()) return fail("Label photo reading needs an Anthropic API key on this deployment. Type the label fields instead.", 501);
  const limited = await rateGate("extract", req, "read labels");
  if (limited) return fail(limited.message, 429, { retryAfter: limited.retryAfter });
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return fail("Attach a label photo");
  if (!TYPES.includes(file.type as (typeof TYPES)[number])) return fail("Use a JPG, PNG, WebP or GIF image");
  if (file.size > 5 * 1024 * 1024) return fail("Image must be under 5 MB");
  const b64 = Buffer.from(await file.arrayBuffer()).toString("base64");
  try {
    const label = await extractLabelFromImage(b64, file.type as (typeof TYPES)[number]);
    if (!label) return fail("Could not read the label", 422);
    return json({ label });
  } catch {
    return fail("Could not read the label right now. Try again or type the fields.", 502);
  }
}
