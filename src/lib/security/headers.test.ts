import { describe, expect, it } from "vitest";
import { ASSETS_CDN, ORT_WASM_CDN } from "@/lib/assets/cdn";
import { buildCSP, CONTENT_SECURITY_POLICY, SECURITY_HEADERS } from "./headers";

function directiveValue(csp: string, directive: string): string {
  return (
    csp
      .split("; ")
      .find((entry) => entry.startsWith(`${directive} `))
      ?.slice(directive.length + 1) ?? ""
  );
}

describe("security headers", () => {
  it("includes a baseline CSP with frame restrictions", () => {
    expect(CONTENT_SECURITY_POLICY).toContain("default-src 'self'");
    expect(CONTENT_SECURITY_POLICY).toContain("frame-ancestors 'none'");
    expect(CONTENT_SECURITY_POLICY).toContain("object-src 'none'");
  });

  it("publishes anti-clickjacking and mime-sniffing protections", () => {
    const entries = Object.fromEntries(
      SECURITY_HEADERS.map((header) => [header.key, header.value])
    );

    expect(entries["X-Frame-Options"]).toBe("DENY");
    expect(entries["X-Content-Type-Options"]).toBe("nosniff");
    expect(entries["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
  });

  it("media-src allows the same CDN tag used by AmbientPlayer", () => {
    expect(CONTENT_SECURITY_POLICY).toContain(`${ASSETS_CDN}/`);
  });

  describe("buildCSP — production", () => {
    const prodCSP = buildCSP(true);

    it("does not include 'unsafe-eval' in script-src", () => {
      expect(prodCSP).not.toContain("'unsafe-eval'");
    });

    it("includes upgrade-insecure-requests", () => {
      expect(prodCSP).toContain("upgrade-insecure-requests");
    });

    it("allows Vercel Analytics script loading and event delivery", () => {
      expect(directiveValue(prodCSP, "script-src")).toContain("https://va.vercel-scripts.com");
      expect(directiveValue(prodCSP, "connect-src")).toContain("https://va.vercel-scripts.com");
    });

    it("allows PostHog asset fetches (surveys, source maps) via connect-src", () => {
      expect(directiveValue(prodCSP, "connect-src")).toContain("https://us-assets.i.posthog.com");
    });

    it("lets CamSense compile WebAssembly without allowing JS eval", () => {
      expect(directiveValue(prodCSP, "script-src").split(/\s+/)).toContain("'wasm-unsafe-eval'");
      expect(directiveValue(prodCSP, "script-src").split(/\s+/)).not.toContain("'unsafe-eval'");
    });

    it("allows ONNX Runtime only from its pinned jsDelivr path", () => {
      expect(directiveValue(prodCSP, "script-src")).toContain(ORT_WASM_CDN);
      expect(directiveValue(prodCSP, "connect-src")).toContain(ORT_WASM_CDN);
      expect(directiveValue(prodCSP, "script-src")).not.toMatch(
        /https:\/\/cdn\.jsdelivr\.net\/npm\/(\s|$)/
      );
    });

    it("lets CamSense download model weights from the Hugging Face Hub", () => {
      const connect = directiveValue(prodCSP, "connect-src");
      expect(connect).toContain("https://huggingface.co");
      expect(connect).toContain("https://*.hf.co");
    });

    // No same-origin tunnel: the browser SDK posts straight to the DSN host.
    it.each(["o123.ingest.sentry.io", "o123.ingest.us.sentry.io"])(
      "lets the browser reach Sentry ingest at %s",
      (host) => {
        const allowed = directiveValue(prodCSP, "connect-src")
          .split(/\s+/)
          .some((source) => {
            const wildcard = /^https:\/\/\*(\.[^/]+)$/.exec(source);
            return wildcard ? host.endsWith(wildcard[1]) : source === `https://${host}`;
          });
        expect(allowed).toBe(true);
      }
    );
  });

  describe("buildCSP — development", () => {
    const devCSP = buildCSP(false);

    it("includes 'unsafe-eval' so React dev tools can reconstruct callstacks", () => {
      expect(devCSP).toContain("'unsafe-eval'");
    });

    it("omits upgrade-insecure-requests to avoid forcing HTTPS on localhost", () => {
      expect(devCSP).not.toContain("upgrade-insecure-requests");
    });
  });
});
