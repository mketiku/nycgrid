import * as Sentry from "@sentry/nextjs";
import { getMonitoringPublicConfig } from "@/lib/monitoring/config";
import { SENTRY_DATA_COLLECTION } from "@/lib/monitoring/sentry";

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;

const { enableSentry, environment } = getMonitoringPublicConfig();

if (enableSentry && process.env.NEXT_PUBLIC_SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    environment,
    dataCollection: SENTRY_DATA_COLLECTION,
    // Same name next.config.ts gives the source-map upload.
    release: process.env.NEXT_PUBLIC_SENTRY_RELEASE,

    tracesSampleRate: process.env.CI || environment === "development" ? 0 : 0.1,

    denyUrls: [/extensions\//i, /^chrome-extension:\/\//i, /^moz-extension:\/\//i],

    ignoreErrors: [
      "ResizeObserver loop limit exceeded",
      "NetworkError when attempting to fetch resource",
      "Non-Error promise rejection captured",
    ],

    maxBreadcrumbs: 50,
    attachStacktrace: true,
    debug: environment === "development",

    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.consoleLoggingIntegration({ levels: ["warn", "error"] }),
    ],
  });
}
