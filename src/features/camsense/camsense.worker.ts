// CamSense detector worker. Runs the object-detection model off the main
// thread so the map and live feed stay smooth while a frame is analysed.
//
// Model: D-FINE small (COCO), ONNX export from onnx-community. About 11 MB
// int8 on WASM, 42 MB fp32 on WebGPU (21 MB fp16 with ?camsense-precision=fp16). Downloaded once from the
// Hugging Face Hub and kept in the browser's Cache Storage after that.

import type { ObjectDetectionPipeline, ProgressInfo, DataType } from "@huggingface/transformers";
import type { FromWorker, ToWorker, DetectorDevice, GpuPrecision } from "./lib/protocol";
import type { Detection } from "./lib/counts";
import { MODEL_ID } from "./lib/model";

// Low floor here; the main thread applies the real threshold so it can be
// tuned without reloading the model.
const RAW_THRESHOLD = 0.3;

// The project compiles with the DOM lib; adding the WebWorker lib alongside it
// clashes, so describe just the worker scope this file uses.
interface WorkerScope {
  postMessage(message: FromWorker): void;
  addEventListener(type: "message", listener: (event: MessageEvent<ToWorker>) => void): void;
}
const ctx = self as unknown as WorkerScope;

// Minimal WebGPU surface, so this doesn't depend on which TS lib ships GPU types.
interface GpuAdapterLike {
  features: { has(feature: string): boolean };
}
interface GpuLike {
  requestAdapter(): Promise<GpuAdapterLike | null>;
}

interface Loaded {
  detector: ObjectDetectionPipeline;
  RawImage: typeof import("@huggingface/transformers").RawImage;
}

let loading: Promise<Loaded> | null = null;

function post(message: FromWorker) {
  ctx.postMessage(message);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function pickDevice(
  precision?: GpuPrecision
): Promise<{ device: DetectorDevice; dtype: DataType }> {
  const gpu = (navigator as Navigator & { gpu?: GpuLike }).gpu;
  if (gpu) {
    try {
      const adapter = await gpu.requestAdapter();
      if (adapter) {
        // fp32 by default: on night DOT frames fp16 scored traffic lights and shop
        // windows as people far more often, at about the same speed. fp16 halves
        // the download, so it stays available for comparison.
        const f16 = adapter.features.has("shader-f16") && precision === "fp16";
        return { device: "webgpu", dtype: f16 ? "fp16" : "fp32" };
      }
    } catch {
      // fall through to WASM
    }
  }
  return { device: "wasm", dtype: "q8" };
}

function load(precision?: GpuPrecision): Promise<Loaded> {
  loading ??= (async () => {
    // Dynamic import keeps the library and its WASM runtime out of every
    // bundle except this worker's, and only for viewers who turn CamSense on.
    const { pipeline, RawImage, env } = await import("@huggingface/transformers");
    env.allowLocalModels = false;
    // Import ONNX Runtime's loader straight from its pinned jsDelivr path rather
    // than re-wrapping it as a blob: script, so the CSP needs no blob: in script-src.
    env.useWasmCache = false;

    const { device, dtype } = await pickDevice(precision);
    const detector = (await pipeline("object-detection", MODEL_ID, {
      device,
      dtype,
      progress_callback: (p: ProgressInfo) => {
        if (p.status === "progress_total") post({ type: "loading", progress: p.progress / 100 });
      },
    })) as ObjectDetectionPipeline;

    post({ type: "ready", device });
    return { detector, RawImage };
  })();
  return loading;
}

async function detect(id: number, bitmap: ImageBitmap) {
  const { width, height } = bitmap;
  try {
    const { detector, RawImage } = await load();
    const canvas = new OffscreenCanvas(width, height);
    const g = canvas.getContext("2d", { willReadFrequently: true });
    if (!g) throw new Error("No 2d canvas in this browser's workers");
    g.drawImage(bitmap, 0, 0);
    const { data } = g.getImageData(0, 0, width, height);

    const started = performance.now();
    const output = await detector(new RawImage(data, width, height, 4), {
      threshold: RAW_THRESHOLD,
      percentage: true,
    });
    const ms = Math.round(performance.now() - started);

    const detections: Detection[] = (output as Detection[]).map(({ label, score, box }) => ({
      label,
      score,
      box: { xmin: box.xmin, ymin: box.ymin, xmax: box.xmax, ymax: box.ymax },
    }));
    post({ type: "result", id, detections, width, height, ms });
  } catch (error) {
    post({ type: "error", id, message: errorMessage(error) });
  } finally {
    bitmap.close();
  }
}

ctx.addEventListener("message", (event: MessageEvent<ToWorker>) => {
  const msg = event.data;
  if (msg.type === "init") {
    load(msg.precision).catch((error: unknown) => {
      loading = null;
      post({ type: "error", message: errorMessage(error) });
    });
  } else if (msg.type === "detect") {
    void detect(msg.id, msg.bitmap);
  }
});
