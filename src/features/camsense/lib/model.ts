import type { GpuPrecision } from "./protocol";

/**
 * D-FINE small trained on COCO (Apache-2.0 upstream), ONNX export for Transformers.js.
 * Nano missed about half the people on dark 352×240 DOT frames; small is ~2.5× the size.
 */
export const MODEL_ID = "onnx-community/dfine_s_coco-ONNX";
export const MODEL_NAME = "D-FINE small";

/** Query parameter for comparing precisions while tuning, e.g. `?camsense-precision=fp32`. */
export const PRECISION_PARAM = "camsense-precision";

export function precisionFromSearch(search: string): GpuPrecision | undefined {
  const value = new URLSearchParams(search).get(PRECISION_PARAM);
  return value === "fp32" || value === "fp16" ? value : undefined;
}
