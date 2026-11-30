import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { CamSenseButton, CamSensePanel } from "./CamSensePanel";
import { CamSenseOverlay } from "./CamSenseOverlay";
import type { CamSenseState } from "./useCamSense";

const base: CamSenseState = {
  status: "off",
  progress: 0,
  device: null,
  detections: [],
  counts: { person: 0, bicycle: 0, bus: 0 },
  frameCounts: { person: 0, bicycle: 0, bus: 0 },
  lastMs: null,
  frameWidth: 0,
  frameHeight: 0,
  error: null,
};

describe("CamSenseButton", () => {
  it("reflects on/off state and calls onToggle", () => {
    const onToggle = vi.fn();
    const { rerender } = render(<CamSenseButton state={base} onToggle={onToggle} />);
    const button = screen.getByRole("button", { name: /camsense/i });
    expect(button).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(button);
    expect(onToggle).toHaveBeenCalledOnce();

    rerender(<CamSenseButton state={{ ...base, status: "ready" }} onToggle={onToggle} />);
    expect(button).toHaveAttribute("aria-pressed", "true");
  });
});

describe("CamSensePanel", () => {
  it("renders nothing when off", () => {
    const { container } = render(<CamSensePanel state={base} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows load progress", () => {
    render(<CamSensePanel state={{ ...base, status: "loading", progress: 0.42 }} />);
    expect(screen.getByText(/42%/)).toBeInTheDocument();
  });

  it("shows counts, backend and timing once a frame is analysed", () => {
    render(
      <CamSensePanel
        state={{
          ...base,
          status: "ready",
          device: "webgpu",
          lastMs: 37,
          counts: { person: 5, bicycle: 2, bus: 1 },
        }}
      />
    );
    expect(screen.getByText("People").nextElementSibling).toHaveTextContent("5");
    expect(screen.getByText("Bikes").nextElementSibling).toHaveTextContent("2");
    expect(screen.getByText("Buses").nextElementSibling).toHaveTextContent("1");
    expect(screen.getByText(/WebGPU · 37 ms/)).toBeInTheDocument();
  });

  it("explains an error", () => {
    render(<CamSensePanel state={{ ...base, status: "error", error: "no backend" }} />);
    expect(screen.getByText(/couldn't run here: no backend/)).toBeInTheDocument();
  });
});

describe("CamSenseOverlay", () => {
  it("draws one box per detection in frame pixels", () => {
    render(
      <CamSenseOverlay
        width={200}
        height={100}
        detections={[
          { label: "person", score: 0.9, box: { xmin: 0.1, ymin: 0.2, xmax: 0.3, ymax: 0.6 } },
        ]}
      />
    );
    const rect = screen.getByTestId("camsense-overlay").querySelector("rect");
    expect(rect).toHaveAttribute("x", "20");
    expect(rect).toHaveAttribute("y", "20");
    expect(rect).toHaveAttribute("width", "40");
    expect(rect).toHaveAttribute("height", "40");
  });

  it("renders nothing before a frame size is known", () => {
    const { container } = render(<CamSenseOverlay width={0} height={0} detections={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
