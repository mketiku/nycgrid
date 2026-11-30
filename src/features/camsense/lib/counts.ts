// Pure counting logic for CamSense. No DOM, no model: the detector hands us
// labelled boxes and this module turns them into per-frame and smoothed counts.

export type CountedClass = "person" | "bicycle" | "bus";

export const COUNTED_CLASSES: readonly CountedClass[] = ["person", "bicycle", "bus"];

export interface Box {
  xmin: number;
  ymin: number;
  xmax: number;
  ymax: number;
}

export interface Detection {
  label: string;
  score: number;
  box: Box;
}

export type Counts = Record<CountedClass, number>;

export const EMPTY_COUNTS: Counts = { person: 0, bicycle: 0, bus: 0 };

/** Default confidence floor. Traffic-cam frames are small and noisy; 0.5 keeps false positives low. */
export const MIN_SCORE = 0.5;

/** Frames kept for smoothing. At one frame per 15s this is the last minute. */
export const HISTORY_SIZE = 4;

function isCounted(label: string): label is CountedClass {
  return (COUNTED_CLASSES as readonly string[]).includes(label);
}

export function keepCounted(detections: Detection[], minScore = MIN_SCORE): Detection[] {
  return detections.filter((d) => d.score >= minScore && isCounted(d.label));
}

export function countDetections(detections: Detection[], minScore = MIN_SCORE): Counts {
  const counts: Counts = { ...EMPTY_COUNTS };
  for (const d of keepCounted(detections, minScore)) {
    counts[d.label as CountedClass] += 1;
  }
  return counts;
}

export function pushHistory(history: Counts[], counts: Counts, max = HISTORY_SIZE): Counts[] {
  return [...history, counts].slice(-max);
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? Math.round((sorted[mid - 1] + sorted[mid]) / 2) : sorted[mid];
}

/** Per-class median over recent frames, so one bad frame doesn't swing the number. */
export function smoothCounts(history: Counts[]): Counts {
  if (history.length === 0) return { ...EMPTY_COUNTS };
  const out: Counts = { ...EMPTY_COUNTS };
  for (const cls of COUNTED_CLASSES) {
    out[cls] = median(history.map((h) => h[cls]));
  }
  return out;
}
