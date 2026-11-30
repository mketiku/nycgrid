import { describe, expect, it, vi } from "vitest";
import { buildSentryRelease, resolveBuildSha } from "./buildRelease";

describe("resolveBuildSha", () => {
  // Regression: Vercel builds have no .git directory, so `git rev-parse` failed
  // there and every release was named `<version>+unknown`.
  it("uses VERCEL_GIT_COMMIT_SHA without calling git", () => {
    const readGitSha = vi.fn(() => "gitsha0");

    const sha = resolveBuildSha(
      { VERCEL_GIT_COMMIT_SHA: "326f3bbce398a93e49dd6a0f6b13f0008bc55073" },
      readGitSha
    );

    expect(sha).toBe("326f3bb");
    expect(readGitSha).not.toHaveBeenCalled();
  });

  it("falls back to GITHUB_SHA when VERCEL_GIT_COMMIT_SHA is unset", () => {
    expect(
      resolveBuildSha({ GITHUB_SHA: "c65e85cf6b68fbdb4c7ebd86c4a6427c3a405f6f" }, () => "x")
    ).toBe("c65e85c");
  });

  it("ignores a blank VERCEL_GIT_COMMIT_SHA", () => {
    expect(resolveBuildSha({ VERCEL_GIT_COMMIT_SHA: "  " }, () => "abc1234")).toBe("abc1234");
  });

  it("falls back to the local git HEAD when no platform SHA is set", () => {
    expect(resolveBuildSha({}, () => "abc1234\n")).toBe("abc1234");
  });

  it("returns 'unknown' when git is unavailable", () => {
    expect(
      resolveBuildSha({}, () => {
        throw new Error("fatal: not a git repository");
      })
    ).toBe("unknown");
  });

  it("returns 'unknown' when git prints nothing", () => {
    expect(resolveBuildSha({}, () => "")).toBe("unknown");
  });
});

describe("buildSentryRelease", () => {
  it("prefixes the release with the app name, since Sentry releases are org-wide", () => {
    expect(buildSentryRelease("0.1.1", "326f3bb")).toBe("nycgrid@0.1.1+326f3bb");
  });
});
