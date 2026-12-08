/**
 * Error reporting hook. The process that hosts the engine sets the reporter (web: @sentry/nextjs in
 * apps/web/instrumentation-node.ts; standalone worker: @sentry/node in worker.ts), so engine code never imports a web SDK.
 * With no reporter set (self-host without a DSN, tests), errors are only logged.
 */
export type ErrorReporter = (error: unknown, context?: Record<string, unknown>) => void;

let reporter: ErrorReporter | null = null;

export const setErrorReporter = (r: ErrorReporter | null) => void (reporter = r);

/** Never throws: a broken reporter must not break the job that failed. */
export function reportError(error: unknown, context?: Record<string, unknown>) {
  try {
    reporter?.(error, context);
  } catch {
    /* ignore */
  }
}
