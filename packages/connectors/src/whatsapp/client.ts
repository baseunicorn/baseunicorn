/**
 * WhatsApp Cloud API client (Meta, direct; no BSP). One POST per send to /<phone-number-id>/messages.
 * Graph version from WHATSAPP_GRAPH_VERSION (default below, checked 2026-12-08 against the Graph changelog).
 *
 * Sends never retry on their own: a 5xx, timeout or network error is `unknown_outcome` (the message may have been
 * accepted), so the caller reconciles via the status webhook before any retry (CLAUDE.md rule 12).
 */
import { z } from "zod";

export const DEFAULT_GRAPH_VERSION = "v27.0";

export const WhatsAppErrorKind = z.enum(["transient", "auth", "permission", "validation", "unknown_outcome", "terminal"]);
export type WhatsAppErrorKind = z.infer<typeof WhatsAppErrorKind>;

export class WhatsAppError extends Error {
  constructor(message: string, readonly kind: WhatsAppErrorKind, readonly status?: number, readonly code?: number) {
    super(message);
  }
  /** Read by the engine's ledger (`isUnknownOutcome`, connectors/contract.ts): the message may have been accepted. */
  get unknownOutcome() {
    return this.kind === "unknown_outcome";
  }
}

/** Meta error code → our error class. Codes from the Cloud API error-code reference. */
export function classifyMetaError(status: number, code?: number): WhatsAppErrorKind {
  if (code === 190 || status === 401) return "auth";
  if (code === 10 || code === 200 || code === 3 || status === 403) return "permission";
  if (code === 4 || code === 80007 || code === 130429 || code === 131048 || code === 131056 || status === 429) return "transient";
  if (code === 131026 || code === 131031 || code === 131021) return "terminal";
  if (status >= 500) return "unknown_outcome";
  return "validation"; // 100 bad param, 131047 outside the 24 h window, 132xxx template problems, …
}

const E164 = /^\+[1-9]\d{6,14}$/;
/** Meta wants the number without "+". We store E.164 with "+" everywhere else. */
export const toWaId = (phoneE164: string) => {
  if (!E164.test(phoneE164)) throw new WhatsAppError(`"${phoneE164}" is not an E.164 phone number`, "validation");
  return phoneE164.slice(1);
};
export const fromWaId = (waId: string) => `+${waId.replace(/^\+/, "")}`;

export const TemplateParam = z.string().min(1).max(1024);
export const QuickReply = z.object({ id: z.string().min(1).max(256), title: z.string().min(1).max(20) });
export type QuickReply = z.infer<typeof QuickReply>;

export type OutboundMessage =
  | { type: "template"; name: string; language: string; bodyParams: string[]; buttonPayloads?: string[] }
  | { type: "text"; body: string }
  | { type: "buttons"; body: string; buttons: QuickReply[] };

/** The JSON body Meta expects for one message. Pure, so it's tested without the network. */
export function buildPayload(toE164: string, m: OutboundMessage) {
  const base = { messaging_product: "whatsapp", recipient_type: "individual", to: toWaId(toE164) };
  if (m.type === "text") return { ...base, type: "text", text: { body: m.body.slice(0, 4096), preview_url: false } };
  if (m.type === "buttons") {
    const buttons = z.array(QuickReply).min(1).max(3).parse(m.buttons);
    return { ...base, type: "interactive", interactive: { type: "button", body: { text: m.body.slice(0, 1024) }, action: { buttons: buttons.map((b) => ({ type: "reply", reply: b })) } } };
  }
  const components: unknown[] = [];
  if (m.bodyParams.length) components.push({ type: "body", parameters: m.bodyParams.map((t) => ({ type: "text", text: TemplateParam.parse(t) })) });
  (m.buttonPayloads ?? []).forEach((payload, i) => components.push({ type: "button", sub_type: "quick_reply", index: String(i), parameters: [{ type: "payload", payload }] }));
  return { ...base, type: "template", template: { name: m.name, language: { code: m.language }, components } };
}

const SendResponse = z.object({ messages: z.array(z.object({ id: z.string() })).min(1) });
const ErrorResponse = z.object({ error: z.object({ message: z.string().optional(), code: z.number().optional() }) });

export type WhatsAppClient = { send: (toE164: string, m: OutboundMessage) => Promise<{ providerMessageId: string }> };

export function whatsappClient(opts: { phoneNumberId: string; token: string; graphVersion?: string; fetch?: typeof fetch; timeoutMs?: number }): WhatsAppClient {
  const f = opts.fetch ?? fetch;
  const url = `https://graph.facebook.com/${opts.graphVersion ?? process.env.WHATSAPP_GRAPH_VERSION ?? DEFAULT_GRAPH_VERSION}/${encodeURIComponent(opts.phoneNumberId)}/messages`;
  return {
    async send(toE164, m) {
      const body = JSON.stringify(buildPayload(toE164, m));
      let res: Response;
      try {
        res = await f(url, { method: "POST", headers: { authorization: `Bearer ${opts.token}`, "content-type": "application/json" }, body, signal: AbortSignal.timeout(opts.timeoutMs ?? 15_000) });
      } catch (e) {
        throw new WhatsAppError(`WhatsApp send did not complete: ${e instanceof Error ? e.message : String(e)}`, "unknown_outcome");
      }
      const json: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const err = ErrorResponse.safeParse(json);
        const code = err.success ? err.data.error.code : undefined;
        throw new WhatsAppError(`WhatsApp answered ${res.status}${code ? ` (code ${code})` : ""}: ${err.success ? (err.data.error.message ?? "") : ""}`.slice(0, 300), classifyMetaError(res.status, code), res.status, code);
      }
      const ok = SendResponse.safeParse(json);
      if (!ok.success) throw new WhatsAppError("WhatsApp accepted the request but returned no message id", "unknown_outcome", res.status);
      return { providerMessageId: ok.data.messages[0]!.id };
    },
  };
}

/** The client for the central BaseUnicorn number, from env. Null when WhatsApp isn't configured. */
export function whatsappClientFromEnv(env = process.env, f?: typeof fetch): WhatsAppClient | null {
  const phoneNumberId = env.WHATSAPP_PHONE_NUMBER_ID;
  const token = env.WHATSAPP_ACCESS_TOKEN;
  return phoneNumberId && token ? whatsappClient({ phoneNumberId, token, fetch: f }) : null;
}
