/**
 * WhatsApp Cloud API webhook for the central BaseUnicorn number (LAUNCH_SPRINT §4; CLAUDE.md rule 13).
 * GET: Meta's verify-token handshake. POST: X-Hub-Signature-256 checked on the raw bytes → stored in the webhook
 * inbox and queued in one transaction → 200. process_webhook binds opt-ins and records delivery statuses.
 * Meta re-sends an identical body on retry, so the inbox's body hash makes a re-delivery a no-op.
 */
import { verifyHandshake, verifySignature } from "@baseunicorn/connectors/whatsapp";
import { receiveWebhook } from "@baseunicorn/engine/inbox";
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
  const r = await receiveWebhook({ provider: "whatsapp", deliveryId: null, topic: "messages", account: process.env.WHATSAPP_PHONE_NUMBER_ID ?? "whatsapp", rawBody: raw });
  if (!r.duplicate) kickEngine();
  return json({ ok: true, duplicate: r.duplicate });
}
