/**
 * Founder notifications behind one interface: email (Resend) in cloud/self-host, OS notifications on desktop,
 * or none. Which one is chosen by `caps().notify`. The desktop app registers its OS notifier at start-up.
 * Founder messages (brief, alerts, approvals) go through `sendFounderMessage`: WhatsApp first, email fallback.
 */
import { FounderMessage, countAfterSend, decideDelivery, isProactive, toNotice, type ChannelState, type Delivery, type FounderMessageKind } from "./founder-message";
import { caps } from "./runtime";

export type Notice = { to?: string; title: string; body: string; url?: string };
export type Notifier = (n: Notice) => Promise<void>;

export const noopNotifier: Notifier = async () => {};

export function emailNotifier(opts: { apiKey: string; from: string; fetchImpl?: typeof fetch }): Notifier {
  const f = opts.fetchImpl ?? fetch;
  return async (n) => {
    if (!n.to) return;
    const res = await f("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${opts.apiKey}`, "content-type": "application/json" },
      body: JSON.stringify({ from: opts.from, to: n.to, subject: n.title, text: n.url ? `${n.body}\n\n${n.url}` : n.body }),
    });
    if (!res.ok) throw new Error(`Email notification failed: ${res.status}`);
  };
}

let osNotifier: Notifier | null = null;
/** Called by the desktop main process to plug in OS notifications. */
export function registerOsNotifier(n: Notifier) {
  osNotifier = n;
}

export function notifier(): Notifier {
  const kind = caps().notify;
  if (kind === "os") return osNotifier ?? noopNotifier;
  const apiKey = process.env.AUTH_RESEND_KEY;
  const from = process.env.AUTH_EMAIL_FROM;
  return apiKey && from ? emailNotifier({ apiKey, from }) : noopNotifier;
}

export const notify = (n: Notice) => notifier()(n);

// ───────────────────────── Founder channel: WhatsApp first, email fallback (LAUNCH_SPRINT §4)

/**
 * Sends one founder message on a channel and returns the provider's message id (the receipt). The WhatsApp
 * implementation lives in `@baseunicorn/connectors/whatsapp` (`founderWhatsAppTransport`); core only sees this shape.
 * It is handed the phone from the founder's channel row, never a number from the caller.
 */
export type FounderTransport = (toE164: string, m: FounderMessage, idempotencyKey: string) => Promise<{ providerMessageId: string }>;

/**
 * Persist-before-call record of every founder send (CLAUDE.md rule 12). Until S1's action ledger lands this is an
 * interface; S1 implements it on `ConnectorActionExecution` with the provider message id as the receipt.
 */
export interface SendLedger {
  /** Records intent. "succeeded" returns the earlier receipt; "pending" means an earlier try's outcome is unknown. */
  begin(i: { idempotencyKey: string; memberId: string; brandId?: string; channel: "whatsapp"; kind: FounderMessageKind }): Promise<{ status: "new" } | { status: "succeeded"; providerMessageId: string } | { status: "pending" }>;
  succeed(idempotencyKey: string, providerMessageId: string): Promise<void>;
  fail(idempotencyKey: string, outcome: "failed" | "unknown_outcome", error: string): Promise<void>;
}

export type FounderSendDeps = {
  /** The founder's FounderChannel row (null when they never opted in). */
  channel: ChannelState | null;
  whatsapp: FounderTransport | null;
  ledger: SendLedger;
  /** Fallback; gets the founder's email. Defaults to `notifier()`. */
  email?: Notifier;
  emailTo?: string;
  /** Writes the channel's daily counters after a proactive WhatsApp send. */
  saveCounts: (c: { capDay: string; proactiveCount: number; alertCount: number }) => Promise<void>;
  now?: Date;
};

export type FounderSendResult =
  | { via: "whatsapp"; providerMessageId: string; duplicate?: boolean }
  | { via: "email"; reason: string }
  | { via: "none"; reason: string; delivery?: Delivery };

/**
 * The one way to message a founder. Rules come from `decideDelivery`; WhatsApp sends go through the ledger.
 * Falls back to email when WhatsApp isn't available to this founder or failed for certain. An unknown outcome
 * does not fall back or retry (the message may have arrived); the status webhook settles it.
 */
export async function sendFounderMessage(input: FounderMessage, ids: { memberId: string; idempotencyKey: string }, deps: FounderSendDeps): Promise<FounderSendResult> {
  const m = FounderMessage.parse(input);
  const now = deps.now ?? new Date();
  const emailFallback = async (reason: string): Promise<FounderSendResult> => {
    if (!deps.emailTo || m.kind === "reply") return { via: "none", reason };
    await (deps.email ?? notifier())({ to: deps.emailTo, ...toNotice(m) });
    return { via: "email", reason };
  };

  const d = deps.whatsapp ? decideDelivery(m, deps.channel, now) : ({ action: "refuse", reason: "not_opted_in" } as const);
  if (d.action === "refuse") return d.reason === "not_opted_in" ? emailFallback(deps.whatsapp ? "not_opted_in" : "whatsapp_not_configured") : { via: "none", reason: d.reason, delivery: d };
  if (d.action !== "send") return { via: "none", reason: d.reason, delivery: d };
  const channel = deps.channel!;

  const started = await deps.ledger.begin({ idempotencyKey: ids.idempotencyKey, memberId: ids.memberId, brandId: "brandId" in m ? m.brandId : undefined, channel: "whatsapp", kind: m.kind });
  if (started.status === "succeeded") return { via: "whatsapp", providerMessageId: started.providerMessageId, duplicate: true };
  if (started.status === "pending") return { via: "none", reason: "unknown_outcome_pending" };

  try {
    const { providerMessageId } = await deps.whatsapp!(channel.phoneE164!, m, ids.idempotencyKey);
    await deps.ledger.succeed(ids.idempotencyKey, providerMessageId);
    if (isProactive(m)) await deps.saveCounts(countAfterSend(channel, m, now));
    return { via: "whatsapp", providerMessageId };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const unknown = (e as { kind?: string }).kind === "unknown_outcome";
    await deps.ledger.fail(ids.idempotencyKey, unknown ? "unknown_outcome" : "failed", msg.slice(0, 500));
    return unknown ? { via: "none", reason: "unknown_outcome" } : emailFallback("whatsapp_failed");
  }
}
