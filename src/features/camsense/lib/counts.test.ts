import { describe, it, expect } from "vitest";
import {
  dropDuplicates,
  overlap,
  countDetections,
  keepCounted,
  pushHistory,
  smoothCounts,
  EMPTY_COUNTS,
  HISTORY_SIZE,
} from "./counts";
import type { Box, Detection } from "./counts";

let slot = 0;
/** Each call gets its own non-overlapping box unless one is given. */
function det(label: string, score: number, box?: Box): Detection {
  const x = (slot++ % 50) * 20;
  return { label, score, box: box ?? { xmin: x, ymin: 0, xmax: x + 10, ymax: 10 } };
}

describe("keepCounted", () => {
  it("keeps only people, bicycles and buses above the score threshold", () => {
    const kept = keepCounted(
      [det("person", 0.9), det("car", 0.95), det("bicycle", 0.6), det("bus", 0.3)],
      0.5
    );
    expect(kept.map((d) => d.label)).toEqual(["person", "bicycle"]);
  });

  it("treats the threshold as inclusive", () => {
    expect(keepCounted([det("person", 0.5)], 0.5)).toHaveLength(1);
  });

  it("keeps the mid-confidence people that small night frames produce by default", () => {
    const kept = keepCounted([det("person", 0.42), det("person", 0.48), det("person", 0.35)]);
    expect(kept.map((d) => d.score).sort()).toEqual([0.42, 0.48]);
  });

  it("needs more confidence for a bus than for a person", () => {
    expect(keepCounted([det("bus", 0.45)])).toHaveLength(0);
    expect(keepCounted([det("bus", 0.55)])).toHaveLength(1);
  });

  it("counts a person boxed twice once", () => {
    const outer = { xmin: 0.09, ymin: 0.56, xmax: 0.125, ymax: 0.733 };
    const inner = { xmin: 0.099, ymin: 0.561, xmax: 0.124, ymax: 0.632 };
    expect(keepCounted([det("person", 0.59, outer), det("person", 0.63, inner)])).toHaveLength(1);
  });
});

describe("overlap", () => {
  const a = { xmin: 0, ymin: 0, xmax: 10, ymax: 10 };
  it("is 0 for boxes that don't touch", () => {
    expect(overlap(a, { xmin: 20, ymin: 0, xmax: 30, ymax: 10 })).toBe(0);
  });
  it("is 1 for a box nested inside another", () => {
    expect(overlap(a, { xmin: 2, ymin: 2, xmax: 5, ymax: 5 })).toBe(1);
  });
});

describe("dropDuplicates", () => {
  const box = { xmin: 0, ymin: 0, xmax: 10, ymax: 10 };
  it("keeps the higher-scoring of two overlapping boxes", () => {
    const kept = dropDuplicates([det("person", 0.4, box), det("person", 0.8, box)]);
    expect(kept.map((d) => d.score)).toEqual([0.8]);
  });
  it("keeps overlapping boxes of different classes", () => {
    expect(dropDuplicates([det("person", 0.4, box), det("bicycle", 0.8, box)])).toHaveLength(2);
  });
});

describe("countDetections", () => {
  it("returns zeros for an empty frame", () => {
    expect(countDetections([])).toEqual(EMPTY_COUNTS);
  });

  it("counts each class separately and ignores other labels", () => {
    const counts = countDetections([
      det("person", 0.9),
      det("person", 0.8),
      det("bicycle", 0.7),
      det("bus", 0.99),
      det("truck", 0.99),
      det("person", 0.2),
    ]);
    expect(counts).toEqual({ person: 2, bicycle: 1, bus: 1 });
  });
});

describe("pushHistory", () => {
  it("keeps the newest frames only", () => {
    let history = [] as ReturnType<typeof pushHistory>;
    for (let i = 0; i < HISTORY_SIZE + 2; i++) {
      history = pushHistory(history, { person: i, bicycle: 0, bus: 0 });
    }
    expect(history).toHaveLength(HISTORY_SIZE);
    expect(history.at(-1)?.person).toBe(HISTORY_SIZE + 1);
  });

  it("does not mutate the input array", () => {
    const history = [EMPTY_COUNTS];
    pushHistory(history, { person: 1, bicycle: 0, bus: 0 });
    expect(history).toHaveLength(1);
  });
});

describe("smoothCounts", () => {
  it("returns zeros for no history", () => {
    expect(smoothCounts([])).toEqual(EMPTY_COUNTS);
  });

  it("takes the per-class median so one noisy frame does not swing the count", () => {
    const smoothed = smoothCounts([
      { person: 3, bicycle: 0, bus: 1 },
      { person: 12, bicycle: 1, bus: 1 },
      { person: 4, bicycle: 0, bus: 0 },
    ]);
    expect(smoothed).toEqual({ person: 4, bicycle: 0, bus: 1 });
  });

  it("rounds the median of an even-sized window", () => {
    expect(
      smoothCounts([
        { person: 2, bicycle: 0, bus: 0 },
        { person: 3, bicycle: 0, bus: 0 },
      ]).person
    ).toBe(3);
  });
});
