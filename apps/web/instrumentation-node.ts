/** Node runtime only: route the engine's job and tool failures to Sentry. */
import * as Sentry from "@sentry/nextjs";
import { setErrorReporter } from "@baseunicorn/engine/errors";

setErrorReporter((e, extra) => void Sentry.captureException(e, { extra }));
