/**
 * Founder notifications behind one interface: email (Resend) in cloud/self-host, OS notifications on desktop,
 * or none. Which one is chosen by `caps().notify`. The desktop app registers its OS notifier at start-up.
 */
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
