import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AmbientError from "./error";

const { captureAppErrorMock } = vi.hoisted(() => ({ captureAppErrorMock: vi.fn() }));

vi.mock("@/lib/monitoring/sentry", () => ({
  captureAppError: captureAppErrorMock,
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  captureAppErrorMock.mockClear();
});

describe("AmbientError", () => {
  it("renders recovery actions and calls reset when retry is clicked", () => {
    const reset = vi.fn();

    render(<AmbientError error={new Error("boom")} reset={reset} />);

    expect(screen.getByText("Ambient mode")).toBeInTheDocument();
    expect(screen.getByText("Something went wrong.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Exit" })).toHaveAttribute("href", "/");

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(reset).toHaveBeenCalledTimes(1);
  });

  it("reports the error to Sentry with ambient feature context", () => {
    const error = new Error("ambient-failure");

    render(<AmbientError error={error} reset={vi.fn()} />);

    expect(captureAppErrorMock).toHaveBeenCalledWith(error, {
      feature: "ambient",
      level: "error",
    });
  });
});
