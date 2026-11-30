import { describe, it, expect } from "vitest";
import {
  countDetections,
  keepCounted,
  pushHistory,
  smoothCounts,
  EMPTY_COUNTS,
  HISTORY_SIZE,
} from "./counts";
import type { Detection } from "./counts";

function det(label: string, score: number): Detection {
  return { label, score, box: { xmin: 0, ymin: 0, xmax: 10, ymax: 10 } };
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
    expect(keepCounted([det("bus", 0.5)], 0.5)).toHaveLength(1);
  });

  it("keeps the low-confidence people that small night frames produce by default", () => {
    const kept = keepCounted([det("person", 0.33), det("person", 0.45), det("person", 0.25)]);
    expect(kept.map((d) => d.score)).toEqual([0.33, 0.45]);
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
