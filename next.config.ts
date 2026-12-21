import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";
import { buildSentryRelease, resolveBuildSha } from "./src/lib/monitoring/buildRelease";
import { SECURITY_HEADERS } from "./src/lib/security/headers";

const pkg = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf-8"));

// Vercel builds have no .git directory, so this prefers VERCEL_GIT_COMMIT_SHA
// and only asks git locally.
const buildSha = resolveBuildSha(process.env, () =>
  execSync("git rev-parse --short HEAD", {
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "ignore"],
  })
);
const sentryRelease = buildSentryRelease(pkg.version, buildSha);
const sentryEnabled = process.env.NEXT_PUBLIC_ENABLE_SENTRY === "true";

if (sentryEnabled && process.env.VERCEL_ENV === "production" && buildSha === "unknown") {
  // Without a commit, every production deploy would share one Sentry release.
  console.warn(`[sentry] No commit SHA found; release will be "${sentryRelease}".`);
}

const nextConfig: NextConfig = {
  // AGENTS.md is hand-written; don't let `next dev` append to it.
  agentRules: false,
  env: {
    // One release name for every runtime's Sentry.init and the upload below.
    NEXT_PUBLIC_SENTRY_RELEASE: sentryRelease,
    // Browser bundles can't read VERCEL_ENV, so Sentry's environment needs this copy.
    NEXT_PUBLIC_VERCEL_ENV: process.env.VERCEL_ENV ?? "",
  },
  experimental: {
    agentUpgrade: false,
    // `typescript` is aliased to the TS 6 compat package (only ships `tsc6`) so
    // typescript-eslint keeps a compiler API; check via that API, not `typescript/bin/tsc`.
    useTypeScriptCli: false,
  },
  images: {
    localPatterns: [{ pathname: "/api/camera-image/**" }],
    remotePatterns: [
      { protocol: "https", hostname: "webcams.nyctmc.org", pathname: "/api/cameras/*/image" },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: SECURITY_HEADERS,
      },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  // For all available options, see:
  // https://github.com/getsentry/sentry-webpack-plugin#options

  // Suppress source map uploading logs during build
  silent: !process.env.CI,

  // No Sentry tunnel: the browser posts straight to the DSN host. On
  // @sentry/nextjs 11, leaving this unset generates a /sentry-tunnel function
  // on Vercel builds, and on oruko each tunnelled request held a function open
  // until maxDuration.
  tunnelRoute: false,

  org: process.env.SENTRY_ORG ?? "mketiku",
  project: process.env.SENTRY_PROJECT ?? "nycgrid",

  // Disable SDK telemetry
  telemetry: false,

  // Only create Sentry releases for production deployments with Sentry on —
  // preview deployments are throwaway and should not pollute the release timeline.
  release: {
    name: sentryRelease,
    create: sentryEnabled && process.env.VERCEL_ENV === "production",
  },

  // Include Next.js-internal code and code from dependencies when uploading source maps
  widenClientFileUpload: process.env.VERCEL_ENV === "production",

  // Only upload source maps if Sentry is enabled, and delete them from the
  // build output afterward so they aren't publicly fetchable.
  sourcemaps: {
    disable: !sentryEnabled,
    deleteSourcemapsAfterUpload: true,
  },

  applicationKey: "nycgrid",

  webpack: {
    treeshake: { removeDebugLogging: true },
  },
});
