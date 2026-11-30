"use client";

import type { CountedClass, Detection } from "./lib/counts";

const CLASS_COLOR: Record<CountedClass, string> = {
  person: "var(--color-accent)",
  bicycle: "var(--color-online)",
  bus: "var(--color-text-primary)",
};

interface CamSenseOverlayProps {
  detections: Detection[];
  /** Natural size of the analysed frame, so the overlay crops exactly like the image's object-cover. */
  width: number;
  height: number;
}

const px = (n: number) => Math.round(n * 10) / 10;

/** Boxes over the live frame. One frame at a time: nothing links a box to any earlier box. */
export function CamSenseOverlay({ detections, width, height }: CamSenseOverlayProps) {
  if (width === 0 || height === 0) return null;
  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      data-testid="camsense-overlay"
    >
      {detections.map((d, i) => {
        const x = px(d.box.xmin * width);
        const y = px(d.box.ymin * height);
        const w = px((d.box.xmax - d.box.xmin) * width);
        const h = px((d.box.ymax - d.box.ymin) * height);
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width={w}
            height={h}
            fill="none"
            stroke={CLASS_COLOR[d.label as CountedClass]}
            strokeWidth={Math.max(1, width / 300)}
            vectorEffect="non-scaling-stroke"
          />
        );
      })}
    </svg>
  );
}
