import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ExploreLayout from "./layout";

vi.mock("@/components/layout/AppNav", () => ({
  AppNav: () => <nav data-testid="app-nav" />,
}));

vi.mock("@/components/layout/AppFooter", () => ({
  AppFooter: () => <footer data-testid="app-footer">Footer</footer>,
}));

describe("ExploreLayout", () => {
  it("renders the nav but no footer, so the map fills the screen", () => {
    render(
      <ExploreLayout>
        <div>Page content</div>
      </ExploreLayout>
    );

    expect(document.getElementById("main-content")).toHaveTextContent("Page content");
    expect(screen.queryByTestId("app-nav")).toBeInTheDocument();
    expect(screen.queryByTestId("app-footer")).not.toBeInTheDocument();
  });
});
