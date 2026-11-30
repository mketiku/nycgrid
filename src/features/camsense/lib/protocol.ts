// Messages between the CamSense hook (main thread) and its Web Worker.
// Kept free of any model-library types so the detector can be swapped
// (Transformers.js today, plain onnxruntime-web or something else later).

import type { Detection } from "./counts";

export type DetectorDevice = "webgpu" | "wasm";

/** Weight precision on WebGPU. WASM always uses int8. */
export type GpuPrecision = "fp32" | "fp16";

export type ToWorker =
  { type: "init"; precision?: GpuPrecision } | { type: "detect"; id: number; bitmap: ImageBitmap };

export type FromWorker =
  | { type: "loading"; progress: number }
  | { type: "ready"; device: DetectorDevice }
  | {
      type: "result";
      id: number;
      detections: Detection[];
      width: number;
      height: number;
      ms: number;
    }
  | { type: "error"; id?: number; message: string };
