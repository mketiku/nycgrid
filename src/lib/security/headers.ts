// This file is imported by next.config.ts, which Next.js evaluates before path alias resolution.
// All imports here MUST use relative paths — @/ aliases will fail at build time.
//
// 'unsafe-inline' is required by Next.js App Router (inline bootstrap scripts).
// Removing it requires per-request nonce middleware — tracked as a follow-up.
// 'unsafe-eval' is added in dev only: React dev mode uses eval() for callstack reconstruction.
// upgrade-insecure-requests is added in prod only: it forces HTTPS and must not be sent on
// localhost — Safari (unlike Chrome/Edge) persists the upgrade and refuses HTTP even for local dev.

import { ASSETS_CDN, HF_MODEL_ORIGINS, ORT_WASM_CDN } from "../assets/cdn";

const VERCEL_ANALYTICS_ORIGIN = "https://va.vercel-scripts.com";
const POSTHOG_SCRIPT_ORIGIN = "https://us-assets.i.posthog.com";
const POSTHOG_INGEST_ORIGIN = "https://us.i.posthog.com";
const SENTRY_INGEST_ORIGINS = "https://*.ingest.sentry.io https://*.ingest.us.sentry.io";

export function buildCSP(isProd: boolean): string {
  // 'wasm-unsafe-eval' lets WebAssembly compile (CamSense's ONNX Runtime) without
  // allowing JS eval. ORT_WASM_CDN is the one pinned path ONNX Runtime's loader comes from.
  const scriptSrc = isProd
    ? `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' ${VERCEL_ANALYTICS_ORIGIN} ${POSTHOG_SCRIPT_ORIGIN} ${ORT_WASM_CDN}`
    : `script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' ${VERCEL_ANALYTICS_ORIGIN} ${POSTHOG_SCRIPT_ORIGIN} ${ORT_WASM_CDN}`;

  return [
    "default-src 'self'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "object-src 'none'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://webcams.nyctmc.org https://api.maptiler.com https://*.cartocdn.com https://*.basemaps.cartocdn.com https://img.youtube.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    `connect-src 'self' https://api.maptiler.com https://*.cartocdn.com https://*.basemaps.cartocdn.com https://tiles.openfreemap.org https://api.open-meteo.com ${ORT_WASM_CDN} ${HF_MODEL_ORIGINS} ${VERCEL_ANALYTICS_ORIGIN} ${POSTHOG_INGEST_ORIGIN} ${POSTHOG_SCRIPT_ORIGIN} ${SENTRY_INGEST_ORIGINS}`,
    "worker-src 'self' blob:",
    `media-src 'self' blob: https://fm939.wnyc.org https://stream.wqxr.org ${ASSETS_CDN}/`,
    "frame-src 'none'",
    ...(isProd ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

export const CONTENT_SECURITY_POLICY = buildCSP(!!process.env.VERCEL_ENV);

export const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(self), interest-cohort=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // HSTS must not be sent on localhost — browsers persist it for 2 years and will
  // force HTTPS even on subsequent local dev sessions. VERCEL_ENV is set on all
  // Vercel deployments (production + preview) and undefined locally.
  ...(process.env.VERCEL_ENV
    ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]
    : []),
];
