import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AppShell } from "./AppShell";

vi.mock("@/components/layout/AppNav", () => ({
  AppNav: () => <nav data-testid="app-nav" />,
}));

vi.mock("@/components/layout/AppFooter", () => ({
  AppFooter: () => <footer data-testid="app-footer">Footer</footer>,
}));

describe("AppShell", () => {
  it("renders the nav, the main content target and the footer with mobile nav clearance", () => {
    render(
      <AppShell>
        <div>Child content</div>
      </AppShell>
    );

    expect(screen.getByTestId("app-nav")).toBeInTheDocument();
    expect(document.getElementById("main-content")).toHaveTextContent("Child content");
    expect(screen.getByTestId("app-shell-footer")).toHaveClass(
      "pb-[calc(3.5rem+env(safe-area-inset-bottom))]",
      "empty:hidden"
    );
    expect(screen.getByTestId("app-footer")).toBeInTheDocument();
  });

  it("leaves out the nav when nav is false", () => {
    render(
      <AppShell nav={false}>
        <div>Child content</div>
      </AppShell>
    );

    expect(screen.queryByTestId("app-nav")).not.toBeInTheDocument();
    expect(document.getElementById("main-content")).toHaveTextContent("Child content");
  });

  it("leaves out the footer when footer is false", () => {
    render(
      <AppShell footer={false}>
        <div>Child content</div>
      </AppShell>
    );

    expect(screen.queryByTestId("app-shell-footer")).not.toBeInTheDocument();
    expect(screen.queryByTestId("app-footer")).not.toBeInTheDocument();
  });
});
