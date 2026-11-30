import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useCamSense } from "./useCamSense";
import type { FromWorker, ToWorker } from "./lib/protocol";

class FakeWorker {
  sent: ToWorker[] = [];
  terminated = false;
  private listener: ((e: MessageEvent<FromWorker>) => void) | null = null;
  postMessage(msg: ToWorker) {
    this.sent.push(msg);
  }
  addEventListener(_: "message", fn: (e: MessageEvent<FromWorker>) => void) {
    this.listener = fn;
  }
  removeEventListener() {
    this.listener = null;
  }
  terminate() {
    this.terminated = true;
  }
  emit(msg: FromWorker) {
    this.listener?.({ data: msg } as MessageEvent<FromWorker>);
  }
}

const person = { label: "person", score: 0.9, box: { xmin: 0, ymin: 0, xmax: 0.1, ymax: 0.2 } };
const bus = { label: "bus", score: 0.8, box: { xmin: 0.5, ymin: 0.5, xmax: 0.9, ymax: 0.9 } };
const car = { label: "car", score: 0.99, box: { xmin: 0, ymin: 0, xmax: 1, ymax: 1 } };

function img(): HTMLImageElement {
  return { naturalWidth: 352, naturalHeight: 240 } as HTMLImageElement;
}

describe("useCamSense", () => {
  let worker: FakeWorker;
  const createWorker = () => {
    worker = new FakeWorker();
    return worker as unknown as Worker;
  };

  beforeEach(() => {
    globalThis.createImageBitmap = vi.fn(
      async () => ({ close: vi.fn() }) as unknown as ImageBitmap
    );
  });

  it("starts off and creates no worker until enabled", () => {
    const factory = vi.fn(createWorker);
    const { result } = renderHook(() => useCamSense("cam-1", { createWorker: factory }));
    expect(result.current.status).toBe("off");
    expect(factory).not.toHaveBeenCalled();
  });

  it("loads the model when enabled and reports progress, then ready", () => {
    const { result } = renderHook(() => useCamSense("cam-1", { createWorker }));
    act(() => result.current.enable());
    expect(result.current.status).toBe("loading");
    expect(worker.sent[0]).toEqual({ type: "init" });

    act(() => worker.emit({ type: "loading", progress: 0.4 }));
    expect(result.current.progress).toBeCloseTo(0.4);

    act(() => worker.emit({ type: "ready", device: "webgpu" }));
    expect(result.current.status).toBe("ready");
    expect(result.current.device).toBe("webgpu");
  });

  it("analyses the latest frame once the model is ready", async () => {
    const { result } = renderHook(() => useCamSense("cam-1", { createWorker }));
    act(() => {
      void result.current.analyze(img());
    });
    act(() => result.current.enable());
    await act(async () => worker.emit({ type: "ready", device: "wasm" }));
    const detect = worker.sent.find((m) => m.type === "detect");
    expect(detect).toBeDefined();
  });

  it("keeps only counted classes and exposes counts from results", async () => {
    const { result } = renderHook(() => useCamSense("cam-1", { createWorker }));
    act(() => result.current.enable());
    await act(async () => worker.emit({ type: "ready", device: "wasm" }));
    await act(async () => result.current.analyze(img()));
    const sent = worker.sent.find((m) => m.type === "detect");
    const id = sent && sent.type === "detect" ? sent.id : -1;

    act(() =>
      worker.emit({
        type: "result",
        id,
        detections: [person, bus, car],
        width: 352,
        height: 240,
        ms: 42,
      })
    );
    expect(result.current.detections.map((d) => d.label)).toEqual(["person", "bus"]);
    expect(result.current.counts).toEqual({ person: 1, bicycle: 0, bus: 1 });
    expect(result.current.lastMs).toBe(42);
  });

  it("skips a frame while the previous one is still being analysed", async () => {
    const { result } = renderHook(() => useCamSense("cam-1", { createWorker }));
    act(() => result.current.enable());
    await act(async () => worker.emit({ type: "ready", device: "wasm" }));
    await act(async () => result.current.analyze(img()));
    await act(async () => result.current.analyze(img()));
    expect(worker.sent.filter((m) => m.type === "detect")).toHaveLength(1);
  });

  it("surfaces worker errors", () => {
    const { result } = renderHook(() => useCamSense("cam-1", { createWorker }));
    act(() => result.current.enable());
    act(() => worker.emit({ type: "error", message: "no backend" }));
    expect(result.current.status).toBe("error");
    expect(result.current.error).toBe("no backend");
  });

  it("terminates the worker when disabled and on unmount", () => {
    const { result, unmount } = renderHook(() => useCamSense("cam-1", { createWorker }));
    act(() => result.current.enable());
    const first = worker;
    act(() => result.current.disable());
    expect(first.terminated).toBe(true);
    expect(result.current.status).toBe("off");

    act(() => result.current.enable());
    const second = worker;
    unmount();
    expect(second.terminated).toBe(true);
  });

  it("clears counts when the camera changes", async () => {
    const { result, rerender } = renderHook(({ id }) => useCamSense(id, { createWorker }), {
      initialProps: { id: "cam-1" },
    });
    act(() => result.current.enable());
    await act(async () => worker.emit({ type: "ready", device: "wasm" }));
    await act(async () => result.current.analyze(img()));
    const sent = worker.sent.find((m) => m.type === "detect");
    const id = sent && sent.type === "detect" ? sent.id : -1;
    act(() =>
      worker.emit({ type: "result", id, detections: [person], width: 1, height: 1, ms: 1 })
    );
    expect(result.current.counts.person).toBe(1);

    rerender({ id: "cam-2" });
    expect(result.current.counts.person).toBe(0);
    expect(result.current.detections).toEqual([]);
  });
});
