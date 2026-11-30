import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import LandingLayout from "./layout";

vi.mock("@/components/layout/AppNav", () => ({
  AppNav: () => <nav data-testid="app-nav" />,
}));

vi.mock("@/components/layout/AppFooter", () => ({
  AppFooter: () => <footer data-testid="app-footer">Footer</footer>,
}));

describe("LandingLayout", () => {
  it("renders the page without the nav or footer", () => {
    render(
      <LandingLayout>
        <div>Page content</div>
      </LandingLayout>
    );

    expect(document.getElementById("main-content")).toHaveTextContent("Page content");
    expect(screen.queryByTestId("app-nav")).not.toBeInTheDocument();
    expect(screen.queryByTestId("app-footer")).not.toBeInTheDocument();
  });
});
