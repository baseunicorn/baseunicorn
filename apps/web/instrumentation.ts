/**
 * Sentry on the server and edge (DECISIONS 2026-12-09). Off unless SENTRY_DSN is set. No personal data is sent.
 * The Node runtime also hands the engine its error reporter, so failed jobs and tools reach Sentry.
 */
import * as Sentry from "@sentry/nextjs";

export async function register() {
  if (!process.env.SENTRY_DSN) return;
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    sendDefaultPii: false,
    tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? 0),
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
  });
  if (process.env.NEXT_RUNTIME === "nodejs") await import("./instrumentation-node");
}

export const onRequestError = Sentry.captureRequestError;
