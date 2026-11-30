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

/**
 * Default confidence floor, tuned in Chrome on D-FINE small fp32 at night. DOT
 * frames are 352×240, so real people often score 0.4–0.5. At 0.3, traffic lights
 * and shop windows on 5 Ave @ 34 St counted as people; at 0.5, busy corners lost
 * a third of their people. 0.4 got a quiet corner right (7 of about 7) and most
 * of a busy one (14 of about 17).
 */
export const MIN_SCORE = 0.4;

/** Frames kept for smoothing. At one frame per 15s this is the last minute. */
export const HISTORY_SIZE = 4;

function isCounted(label: string): label is CountedClass {
  return (COUNTED_CLASSES as readonly string[]).includes(label);
}

/**
 * Higher floors for classes that are big and clear when real. At 0.3 a bus
 * shelter on 8th Ave scored 0.39–0.45 as a bus.
 */
export const CLASS_MIN_SCORE: Partial<Record<CountedClass, number>> = { bus: 0.5 };

/** Two same-class boxes overlapping more than this share of the smaller one are one object. */
export const DUPLICATE_OVERLAP = 0.6;

function area(b: Box): number {
  return Math.max(0, b.xmax - b.xmin) * Math.max(0, b.ymax - b.ymin);
}

/** Intersection over the smaller box, so a box nested inside another counts as a duplicate. */
export function overlap(a: Box, b: Box): number {
  const w = Math.min(a.xmax, b.xmax) - Math.max(a.xmin, b.xmin);
  const h = Math.min(a.ymax, b.ymax) - Math.max(a.ymin, b.ymin);
  if (w <= 0 || h <= 0) return 0;
  const smaller = Math.min(area(a), area(b));
  return smaller > 0 ? (w * h) / smaller : 0;
}

/**
 * Drop lower-scoring boxes that repeat a kept box of the same class. At a 0.3 floor
 * D-FINE small boxed many people twice (39 raw boxes for about 24 people).
 */
export function dropDuplicates(
  detections: Detection[],
  maxOverlap = DUPLICATE_OVERLAP
): Detection[] {
  const kept: Detection[] = [];
  for (const d of [...detections].sort((a, b) => b.score - a.score)) {
    if (!kept.some((k) => k.label === d.label && overlap(k.box, d.box) > maxOverlap)) kept.push(d);
  }
  return kept;
}

export function keepCounted(detections: Detection[], minScore = MIN_SCORE): Detection[] {
  return dropDuplicates(
    detections.filter(
      (d) => isCounted(d.label) && d.score >= Math.max(minScore, CLASS_MIN_SCORE[d.label] ?? 0)
    )
  );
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
