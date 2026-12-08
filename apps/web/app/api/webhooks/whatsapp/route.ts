/**
 * WhatsApp Cloud API webhook for the central BaseUnicorn number (LAUNCH_SPRINT §4).
 * GET: Meta's verify-token handshake. POST: X-Hub-Signature-256 checked on the raw bytes, events queued, then 200.
 * Nothing is handled inline; the queued job binds opt-ins and (S4) answers founders.
 */
import { verifyHandshake, verifySignature } from "@baseunicorn/connectors/whatsapp";
import { queueWhatsAppWebhook } from "@baseunicorn/engine/whatsapp";
// Relative paths (not @/) so the route test can import this file under vitest.
import { fail, json } from "../../../../lib/http";
import { kickEngine } from "../../../../lib/engine-kick";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300; // the after-response engine drain

export async function GET(req: Request) {
  const challenge = verifyHandshake(new URL(req.url).searchParams, process.env.WHATSAPP_VERIFY_TOKEN);
  return challenge ? new Response(challenge, { status: 200, headers: { "content-type": "text/plain" } }) : fail("Forbidden", 403);
}

export async function POST(req: Request) {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret) return fail("WhatsApp isn't set up on this server", 503);
  const raw = Buffer.from(await req.arrayBuffer());
  if (!verifySignature(raw, req.headers.get("x-hub-signature-256"), secret)) return fail("Invalid signature", 401);
  const queued = await queueWhatsAppWebhook(raw);
  if (queued) kickEngine();
  return json({ ok: true, queued });
}
