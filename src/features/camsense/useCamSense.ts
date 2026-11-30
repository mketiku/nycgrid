"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  EMPTY_COUNTS,
  keepCounted,
  countDetections,
  pushHistory,
  smoothCounts,
} from "./lib/counts";
import type { Counts, Detection } from "./lib/counts";
import type { DetectorDevice, FromWorker, ToWorker } from "./lib/protocol";
import { precisionFromSearch } from "./lib/model";

export type CamSenseStatus = "off" | "loading" | "ready" | "error";

export interface CamSenseState {
  status: CamSenseStatus;
  progress: number;
  device: DetectorDevice | null;
  /** Counted detections on the latest analysed frame, boxes in 0–1 units. */
  detections: Detection[];
  /** Median over the last few frames. */
  counts: Counts;
  /** Counts on the latest frame alone. */
  frameCounts: Counts;
  lastMs: number | null;
  /** Pixel size of the latest analysed frame. */
  frameWidth: number;
  frameHeight: number;
  error: string | null;
}

interface Options {
  createWorker?: () => Worker;
}

const INITIAL: CamSenseState = {
  status: "off",
  progress: 0,
  device: null,
  detections: [],
  counts: EMPTY_COUNTS,
  frameCounts: EMPTY_COUNTS,
  lastMs: null,
  frameWidth: 0,
  frameHeight: 0,
  error: null,
};

function defaultCreateWorker(): Worker {
  return new Worker(new URL("./camsense.worker.ts", import.meta.url), { type: "module" });
}

/**
 * Runs on-device object detection on camera frames the page has already loaded.
 * It never fetches frames itself, so it adds no load on NYC DOT or on our proxy.
 */
export function useCamSense(
  cameraId: string,
  { createWorker = defaultCreateWorker }: Options = {}
) {
  const [state, setState] = useState<CamSenseState>(INITIAL);
  const workerRef = useRef<Worker | null>(null);
  const historyRef = useRef<Counts[]>([]);
  const lastImageRef = useRef<HTMLImageElement | null>(null);
  const busyRef = useRef(false);
  const readyRef = useRef(false);
  const nextIdRef = useRef(0);
  const minIdRef = useRef(0);

  const runDetect = useCallback(async (img: HTMLImageElement) => {
    if (!workerRef.current || !readyRef.current || busyRef.current) return;
    busyRef.current = true;
    try {
      // ImageBitmap is transferable: the pixels move to the worker without a copy.
      const bitmap = await createImageBitmap(img);
      const id = nextIdRef.current++;
      const worker = workerRef.current;
      if (!worker) {
        bitmap.close();
        busyRef.current = false;
        return;
      }
      const msg: ToWorker = { type: "detect", id, bitmap };
      worker.postMessage(msg, [bitmap]);
    } catch {
      busyRef.current = false;
    }
  }, []);

  const handleMessage = useCallback(
    (event: MessageEvent<FromWorker>) => {
      const msg = event.data;
      switch (msg.type) {
        case "loading":
          setState((s) => ({ ...s, progress: msg.progress }));
          break;
        case "ready":
          readyRef.current = true;
          setState((s) => ({ ...s, status: "ready", progress: 1, device: msg.device }));
          if (lastImageRef.current) void runDetect(lastImageRef.current);
          break;
        case "result": {
          busyRef.current = false;
          if (msg.id < minIdRef.current) break; // frame from a previous camera
          const detections = keepCounted(msg.detections);
          const frameCounts = countDetections(detections);
          historyRef.current = pushHistory(historyRef.current, frameCounts);
          setState((s) => ({
            ...s,
            detections,
            frameCounts,
            counts: smoothCounts(historyRef.current),
            lastMs: msg.ms,
            frameWidth: msg.width,
            frameHeight: msg.height,
          }));
          break;
        }
        case "error":
          busyRef.current = false;
          if (msg.id === undefined) readyRef.current = false;
          setState((s) => ({ ...s, status: "error", error: msg.message }));
          break;
      }
    },
    [runDetect]
  );

  // The worker lives in state so its listener is set up and torn down by an effect.
  const [worker, setWorker] = useState<Worker | null>(null);

  useEffect(() => {
    if (!worker) return;
    workerRef.current = worker;
    worker.addEventListener("message", handleMessage);
    const precision = precisionFromSearch(window.location.search);
    const msg: ToWorker = precision ? { type: "init", precision } : { type: "init" };
    worker.postMessage(msg);
    return () => {
      worker.removeEventListener("message", handleMessage);
      worker.terminate();
      workerRef.current = null;
      readyRef.current = false;
      busyRef.current = false;
      historyRef.current = [];
    };
  }, [worker, handleMessage]);

  const enable = useCallback(() => {
    if (worker) return;
    setState({ ...INITIAL, status: "loading" });
    setWorker(createWorker());
  }, [worker, createWorker]);

  const disable = useCallback(() => {
    setWorker(null);
    setState(INITIAL);
  }, []);

  const analyze = useCallback(
    (img: HTMLImageElement) => {
      lastImageRef.current = img;
      return runDetect(img);
    },
    [runDetect]
  );

  // New camera: forget the old one's counts and ignore any result still in flight.
  const [trackedId, setTrackedId] = useState(cameraId);
  if (trackedId !== cameraId) {
    setTrackedId(cameraId);
    setState((s) => ({
      ...s,
      detections: [],
      counts: EMPTY_COUNTS,
      frameCounts: EMPTY_COUNTS,
      lastMs: null,
    }));
  }

  useEffect(() => {
    historyRef.current = [];
    lastImageRef.current = null;
    minIdRef.current = nextIdRef.current;
  }, [cameraId]);

  return { ...state, enable, disable, analyze };
}
