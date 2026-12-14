import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockSentryInit, mockGetMonitoringPublicConfig } = vi.hoisted(() => ({
  mockSentryInit: vi.fn(),
  mockGetMonitoringPublicConfig: vi.fn(),
}));

vi.mock("@sentry/nextjs", () => ({
  init: mockSentryInit,
  captureRouterTransitionStart: vi.fn(),
  browserTracingIntegration: vi.fn(() => ({})),
  consoleLoggingIntegration: vi.fn(() => ({})),
}));

vi.mock("@/lib/monitoring/config", () => ({
  getMonitoringPublicConfig: mockGetMonitoringPublicConfig,
}));

describe("instrumentation-client", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("does not initialize Sentry when the feature flag is disabled", async () => {
    mockGetMonitoringPublicConfig.mockReturnValue({
      enableSentry: false,
      environment: "development",
    });
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "https://example@o0.ingest.sentry.io/0");

    await import("./instrumentation-client");

    expect(mockSentryInit).not.toHaveBeenCalled();
  });

  it("does not initialize Sentry when no DSN is configured, even if enabled", async () => {
    mockGetMonitoringPublicConfig.mockReturnValue({
      enableSentry: true,
      environment: "production",
    });
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", undefined);

    await import("./instrumentation-client");

    expect(mockSentryInit).not.toHaveBeenCalled();
  });

  it("initializes Sentry when enabled and a DSN is present", async () => {
    mockGetMonitoringPublicConfig.mockReturnValue({
      enableSentry: true,
      environment: "production",
    });
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "https://example@o0.ingest.sentry.io/0");

    await import("./instrumentation-client");

    expect(mockSentryInit).toHaveBeenCalledTimes(1);
    expect(mockSentryInit).toHaveBeenCalledWith(
      expect.objectContaining({
        dsn: "https://example@o0.ingest.sentry.io/0",
        environment: "production",
      })
    );
  });

  // The release must be the exact name next.config.ts gives the source-map upload.
  it("uses the build's NEXT_PUBLIC_SENTRY_RELEASE as the release", async () => {
    mockGetMonitoringPublicConfig.mockReturnValue({
      enableSentry: true,
      environment: "production",
    });
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "https://example@o0.ingest.sentry.io/0");
    vi.stubEnv("NEXT_PUBLIC_SENTRY_RELEASE", "nycgrid@0.1.1+326f3bb");

    await import("./instrumentation-client");

    expect(mockSentryInit).toHaveBeenCalledWith(
      expect.objectContaining({ release: "nycgrid@0.1.1+326f3bb" })
    );
  });

  // Preview visitors shouldn't see Sentry SDK debug logs in their console.
  it.each([
    ["development", true],
    ["preview", false],
    ["production", false],
  ])("sets debug for %s to %s", async (environment, debug) => {
    mockGetMonitoringPublicConfig.mockReturnValue({ enableSentry: true, environment });
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "https://example@o0.ingest.sentry.io/0");

    await import("./instrumentation-client");

    expect(mockSentryInit).toHaveBeenCalledWith(expect.objectContaining({ debug }));
  });

  it("opts out of Sentry v11's collect-everything defaults for user info, cookies and bodies", async () => {
    mockGetMonitoringPublicConfig.mockReturnValue({
      enableSentry: true,
      environment: "production",
    });
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "https://example@o0.ingest.sentry.io/0");

    await import("./instrumentation-client");

    expect(mockSentryInit).toHaveBeenCalledWith(
      expect.objectContaining({
        dataCollection: expect.objectContaining({
          userInfo: false,
          cookies: false,
          httpBodies: [],
        }),
      })
    );
  });
});
