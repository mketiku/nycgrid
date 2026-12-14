import * as Sentry from "@sentry/nextjs";
import { getMonitoringPublicConfig } from "@/lib/monitoring/config";
import { SENTRY_DATA_COLLECTION } from "@/lib/monitoring/sentry";

const { enableSentry, environment } = getMonitoringPublicConfig();

if (enableSentry && process.env.NEXT_PUBLIC_SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    environment,
    dataCollection: SENTRY_DATA_COLLECTION,
    // Same name next.config.ts gives the source-map upload.
    release: process.env.NEXT_PUBLIC_SENTRY_RELEASE,

    tracesSampleRate: process.env.CI || environment === "development" ? 0 : 0.1,

    attachStacktrace: true,
    maxBreadcrumbs: 50,
    debug: environment === "development",

    integrations: [
      Sentry.httpIntegration(),
      Sentry.consoleLoggingIntegration({ levels: ["warn", "error"] }),
    ],
  });
}
