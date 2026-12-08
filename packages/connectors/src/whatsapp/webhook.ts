/**
 * WhatsApp Cloud API webhooks: the GET verify-token handshake, the X-Hub-Signature-256 check on the raw bytes,
 * and a parser that turns Meta's envelope into flat inbound events (messages and delivery statuses).
 * Payload shapes checked 2026-12-08 against Meta's "payload examples" page. Users with a WhatsApp username may
 * arrive with only a business-scoped user id (`from_user_id`) and no phone number, so both are kept.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { fromWaId } from "./client";

/** X-Hub-Signature-256 = "sha256=" + hex HMAC-SHA256 of the raw body with the Meta app secret. */
export function verifySignature(rawBody: string | Buffer, header: string | null | undefined, appSecret: string | undefined) {
  if (!header || !appSecret || !header.startsWith("sha256=")) return false;
  const want = createHmac("sha256", appSecret).update(rawBody).digest();
  const got = Buffer.from(header.slice(7), "hex");
  return got.length === want.length && timingSafeEqual(got, want);
}

/** GET handshake: returns the challenge to echo when mode and token match, else null (answer 403). */
export function verifyHandshake(q: { get(name: string): string | null }, verifyToken: string | undefined) {
  if (!verifyToken) return null;
  const token = q.get("hub.verify_token") ?? "";
  const a = Buffer.from(token);
  const b = Buffer.from(verifyToken);
  const match = a.length === b.length && timingSafeEqual(a, b);
  return q.get("hub.mode") === "subscribe" && match ? q.get("hub.challenge") : null;
}

const Msg = z.object({
  from: z.string().optional(),
  from_user_id: z.string().optional(),
  id: z.string(),
  timestamp: z.string(),
  type: z.string(),
  text: z.object({ body: z.string() }).optional(),
  interactive: z.object({ type: z.string(), button_reply: z.object({ id: z.string(), title: z.string() }).optional() }).optional(),
  button: z.object({ payload: z.string().optional(), text: z.string().optional() }).optional(),
});
const Status = z.object({
  id: z.string(),
  status: z.string(),
  timestamp: z.string(),
  recipient_id: z.string().optional(),
  recipient_user_id: z.string().optional(),
  pricing: z.object({ billable: z.boolean().optional(), category: z.string().optional() }).optional(),
  errors: z.array(z.object({ code: z.number().optional(), title: z.string().optional() })).optional(),
});
const Envelope = z.object({
  object: z.literal("whatsapp_business_account"),
  entry: z.array(
    z.object({
      id: z.string(),
      changes: z.array(
        z.object({
          field: z.string(),
          value: z.object({ metadata: z.object({ phone_number_id: z.string() }).optional(), messages: z.array(Msg).optional(), statuses: z.array(Status).optional() }).passthrough(),
        }),
      ),
    }),
  ),
});

export const DeliveryStatus = z.enum(["sent", "delivered", "read", "failed"]);
export type DeliveryStatus = z.infer<typeof DeliveryStatus>;

export type InboundEvent =
  | { kind: "message"; messageId: string; at: Date; phoneE164: string | null; waUserId: string | null; phoneNumberId: string | null; text: string | null; buttonId: string | null }
  | { kind: "status"; messageId: string; at: Date; status: DeliveryStatus; phoneE164: string | null; billable: boolean | null; errorCode: number | null };

const at = (unixSeconds: string) => new Date(Number(unixSeconds) * 1000);

/** Flattens a verified webhook body. Unknown fields/statuses are skipped, never thrown on (Meta adds fields often). */
export function parseWebhook(body: unknown): InboundEvent[] {
  const env = Envelope.safeParse(body);
  if (!env.success) return [];
  const out: InboundEvent[] = [];
  for (const e of env.data.entry)
    for (const c of e.changes) {
      if (c.field !== "messages") continue;
      const phoneNumberId = c.value.metadata?.phone_number_id ?? null;
      for (const m of c.value.messages ?? [])
        out.push({
          kind: "message",
          messageId: m.id,
          at: at(m.timestamp),
          phoneE164: m.from ? fromWaId(m.from) : null,
          waUserId: m.from_user_id ?? null,
          phoneNumberId,
          text: m.text?.body ?? m.button?.text ?? m.interactive?.button_reply?.title ?? null,
          buttonId: m.interactive?.button_reply?.id ?? m.button?.payload ?? null,
        });
      for (const s of c.value.statuses ?? []) {
        const st = DeliveryStatus.safeParse(s.status);
        if (!st.success) continue;
        out.push({ kind: "status", messageId: s.id, at: at(s.timestamp), status: st.data, phoneE164: s.recipient_id ? fromWaId(s.recipient_id) : null, billable: s.pricing?.billable ?? null, errorCode: s.errors?.[0]?.code ?? null });
      }
    }
  return out;
}
