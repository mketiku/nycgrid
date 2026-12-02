import * as Sentry from "@sentry/nextjs";
import { getMonitoringPublicConfig } from "@/lib/monitoring/config";

const { enableSentry, environment } = getMonitoringPublicConfig();

if (enableSentry && process.env.NEXT_PUBLIC_SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    environment,
    // Same name next.config.ts gives the source-map upload.
    release: process.env.NEXT_PUBLIC_SENTRY_RELEASE,
    tracesSampleRate: process.env.CI || environment === "development" ? 0 : 0.1,
    debug: environment === "development",

    integrations: [Sentry.consoleLoggingIntegration({ levels: ["warn", "error"] })],
  });
}
