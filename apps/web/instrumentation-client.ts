/**
 * Sentry in the browser (DECISIONS 2026-12-09). Off unless NEXT_PUBLIC_SENTRY_DSN is set; no replay, no personal data.
 * Loaded on demand once the page is idle (like PostHog), so it adds nothing to first-load JS; errors before then
 * aren't captured in the browser (the server side still is).
 */
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn && typeof window !== "undefined") {
  const start = () =>
    void import("@sentry/nextjs").then((Sentry) =>
      Sentry.init({
        dsn,
        sendDefaultPii: false,
        tracesSampleRate: 0,
        environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.NODE_ENV,
      }),
    );
  if ("requestIdleCallback" in window) window.requestIdleCallback(start, { timeout: 5000 });
  else setTimeout(start, 2000);
}
