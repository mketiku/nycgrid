// Imported by next.config.ts, so this file must use relative imports only (see AGENTS.md §3).

const SENTRY_RELEASE_PREFIX = "nycgrid";
const SHORT_SHA_LENGTH = 7;

type BuildEnv = Readonly<Record<string, string | undefined>>;

function shortSha(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed.slice(0, SHORT_SHA_LENGTH) : undefined;
}

/**
 * The commit this build is for. Vercel builds have no .git directory, so the
 * platform's commit variables come first and `git` is only a local fallback.
 */
export function resolveBuildSha(env: BuildEnv, readGitSha: () => string): string {
  const platformSha = shortSha(env.VERCEL_GIT_COMMIT_SHA) ?? shortSha(env.GITHUB_SHA);
  if (platformSha) return platformSha;

  try {
    return shortSha(readGitSha()) ?? "unknown";
  } catch {
    return "unknown";
  }
}

/**
 * The one release name used by every runtime's `Sentry.init` and by the
 * source-map upload. Sentry releases are global to the organization, so the
 * name carries the app's own prefix (`package@version+build`).
 */
export function buildSentryRelease(version: string, buildSha: string): string {
  return `${SENTRY_RELEASE_PREFIX}@${version}+${buildSha}`;
}
