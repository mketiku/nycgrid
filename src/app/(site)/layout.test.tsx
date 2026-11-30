import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SiteLayout from "./layout";

vi.mock("@/components/layout/AppNav", () => ({
  AppNav: () => <nav data-testid="app-nav" />,
}));

vi.mock("@/components/layout/AppFooter", () => ({
  AppFooter: () => <footer data-testid="app-footer">Footer</footer>,
}));

describe("SiteLayout", () => {
  it("renders the nav and the footer around the page", () => {
    render(
      <SiteLayout>
        <div>Page content</div>
      </SiteLayout>
    );

    expect(document.getElementById("main-content")).toHaveTextContent("Page content");
    expect(screen.queryByTestId("app-nav")).toBeInTheDocument();
    expect(screen.queryByTestId("app-footer")).toBeInTheDocument();
  });
});
