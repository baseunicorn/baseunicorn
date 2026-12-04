/**
 * Sign-in links that survive link scanners. A magic link works once, and email security scanners and browser safety
 * checks open links before the person does, which used the token up ("The sign in link is no longer valid").
 * So the email links to /login/confirm, a page that only shows a button; pressing it POSTs to /login/confirm/go,
 * which redirects to the real Auth.js callback. Scanners load pages but don't submit forms.
 */
export const CONFIRM_PATH = "/login/confirm";
export const CALLBACK_PATH = "/api/auth/callback/resend";

/** The origin the visitor actually used (behind Vercel's proxy: x-forwarded-host / x-forwarded-proto). */
export function requestOrigin(h: { get(name: string): string | null }): string {
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const proto = h.get("x-forwarded-proto") ?? (/^(localhost|127\.0\.0\.1)(:|$)/.test(host) ? "http" : "https");
  return `${proto.split(",")[0].trim()}://${host.split(",")[0].trim()}`;
}

/** The link that goes in the email: the confirm page on the same origin as the Auth.js callback. */
export function confirmLink(callbackUrl: string): string {
  const u = new URL(callbackUrl);
  return `${u.origin}${CONFIRM_PATH}?link=${encodeURIComponent(callbackUrl)}`;
}

/** The callback URL if it is our own email-sign-in callback on `origin` with a token and email; otherwise null (no open redirect). */
export function safeCallback(link: unknown, origin: string): string | null {
  if (typeof link !== "string" || link.length > 4000) return null;
  let u: URL;
  try {
    u = new URL(link);
  } catch {
    return null;
  }
  if (u.origin !== origin || u.pathname !== CALLBACK_PATH || u.username || u.password) return null;
  if (!u.searchParams.get("token") || !u.searchParams.get("email")) return null;
  return u.toString();
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** The sign-in email. Plain, one button, no tracking pixels. */
export function signInEmail(link: string, host: string) {
  const subject = `Sign in to BaseUnicorn`;
  const text = `Sign in to BaseUnicorn (${host})\n\nOpen this link and press "Sign in":\n${link}\n\nThe link works once and expires in 24 hours. If you didn't ask for it, ignore this email.`;
  const html = `<!doctype html><html><body style="margin:0;padding:32px 16px;background:#f6f6f2;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#010101">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
<table role="presentation" width="100%" style="max-width:440px;background:#ffffff;border:1px solid #010101;padding:32px">
<tr><td style="font-size:20px;font-weight:600;padding-bottom:8px">Sign in to BaseUnicorn</td></tr>
<tr><td style="font-size:15px;line-height:1.5;padding-bottom:24px">Open the link, then press <b>Sign in</b> on the page. It works once and expires in 24 hours.</td></tr>
<tr><td><a href="${esc(link)}" style="display:inline-block;background:#010101;color:#ffffff;text-decoration:none;padding:12px 20px;font-size:15px">Open sign-in page</a></td></tr>
<tr><td style="font-size:13px;color:#666;padding-top:24px">Didn't ask for this? Ignore this email. Sent by ${esc(host)}.</td></tr>
</table></td></tr></table></body></html>`;
  return { subject, text, html };
}
