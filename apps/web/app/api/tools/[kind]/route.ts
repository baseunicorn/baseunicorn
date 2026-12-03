import { FREE_INPUTS, runFreeTool, type FreeKind } from "@baseunicorn/core/free/index";
import { ZodError } from "zod";
import { currentUserId } from "@/lib/auth";
import { checkRate, clientIp, hashIp, logUse, modelAllowed, saveResult, toolCache } from "@/lib/free";
import { fail, json, zodFail } from "@/lib/http";

export const runtime = "nodejs";
export const maxDuration = 15;

/** POST /api/tools/names | domain | trademark | identity → { slug, output, meta } */
export async function POST(req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  if (!(kind in FREE_INPUTS)) return fail("Unknown tool", 404);
  const k = kind as FreeKind;
  const body = await req.json().catch(() => null);
  const ipHash = hashIp(clientIp(req));
  const rate = await checkRate(k, ipHash);
  if (!rate.ok) return fail(`You've used this tool a lot in the last hour. Try again in ${Math.ceil(rate.retryAfter / 60)} min.`, 429, { retryAfter: rate.retryAfter });
  try {
    const r = await runFreeTool(k, body, { cache: toolCache(), call: k === "names" && !(await modelAllowed("names")) ? null : undefined });
    const saved = await saveResult(k, r.input, r.output, await currentUserId().catch(() => null));
    await logUse(k, ipHash, r.meta, saved.id);
    return json({ slug: saved.slug, output: r.output, meta: { ms: r.meta.ms, source: r.meta.source } }, 201);
  } catch (e) {
    if (e instanceof ZodError) return zodFail(e);
    console.error(`[free] ${k} failed`, e);
    return fail("Something went wrong. Try again.", 500);
  }
}
