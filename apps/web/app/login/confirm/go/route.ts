import { NextResponse } from "next/server";
import { requestOrigin, safeCallback } from "@/lib/signin-link";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The "Sign in" button posts here; only then do we follow the one-time Auth.js callback. */
export async function POST(req: Request) {
  const origin = requestOrigin(req.headers);
  const form = await req.formData().catch(() => null);
  const callback = safeCallback(form?.get("link"), origin);
  return NextResponse.redirect(callback ?? new URL("/login?error=Verification", origin), 303);
}
