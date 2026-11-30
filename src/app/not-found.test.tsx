import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import NotFound from "./not-found";

vi.mock("@/components/layout/AppNav", () => ({
  AppNav: () => <nav data-testid="app-nav" />,
}));

vi.mock("@/components/layout/AppFooter", () => ({
  AppFooter: () => <footer data-testid="app-footer">Footer</footer>,
}));

describe("NotFound", () => {
  it("keeps the nav and footer around the not-found message", () => {
    render(<NotFound />);

    expect(screen.getByTestId("app-nav")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /page not found/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /explore the map/i })).toHaveAttribute(
      "href",
      "/explore"
    );
    expect(screen.getByTestId("app-footer")).toBeInTheDocument();
  });
});
