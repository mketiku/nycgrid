import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AppNav } from "./AppNav";

const mockUsePathname = vi.fn();
const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => mockUsePathname(),
  useRouter: () => ({ push: mockPush }),
}));

describe("AppNav", () => {
  it("marks the current page and does not expose a dead photobooth route", () => {
    mockUsePathname.mockReturnValue("/explore");

    render(<AppNav />);

    const activeExploreLinks = screen.getAllByRole("link", { name: "Explore" });
    expect(activeExploreLinks.length).toBeGreaterThan(0);
    expect(activeExploreLinks.some((link) => link.getAttribute("aria-current") === "page")).toBe(
      true
    );

    expect(screen.queryByRole("link", { name: "Photobooth" })).not.toBeInTheDocument();
  });

  it("uses a mobile-safe height contract for the persistent bottom nav", () => {
    mockUsePathname.mockReturnValue("/collections");

    render(<AppNav />);

    expect(screen.getByTestId("mobile-nav")).toHaveClass(
      "h-[calc(3.5rem+env(safe-area-inset-bottom))]",
      "pb-[env(safe-area-inset-bottom)]"
    );
  });

  it("dispatches map:openBrowser when the Search button is tapped on /explore", () => {
    mockUsePathname.mockReturnValue("/explore");
    const dispatchSpy = vi.spyOn(window, "dispatchEvent");

    render(<AppNav />);

    fireEvent.click(screen.getByRole("button", { name: /search cameras/i }));

    const types = dispatchSpy.mock.calls.map(([event]) => event.type);
    expect(types).toContain("map:openBrowser");
    dispatchSpy.mockRestore();
  });

  it("asks the map for the camera browser's state when it mounts", () => {
    mockUsePathname.mockReturnValue("/explore");
    const dispatchSpy = vi.spyOn(window, "dispatchEvent");

    render(<AppNav />);

    const types = dispatchSpy.mock.calls.map(([event]) => event.type);
    expect(types).toContain("map:requestBrowserState");
    dispatchSpy.mockRestore();
  });

  it("shows Back to map when the map answers that the browser is open", () => {
    mockUsePathname.mockReturnValue("/explore");
    const answer = () =>
      window.dispatchEvent(new CustomEvent("map:browserState", { detail: { open: true } }));
    window.addEventListener("map:requestBrowserState", answer);

    render(<AppNav />);

    expect(screen.getByRole("button", { name: "Back to map" })).toBeInTheDocument();
    window.removeEventListener("map:requestBrowserState", answer);
  });

  it("Search is always visible in the mobile nav bar", () => {
    mockUsePathname.mockReturnValue("/collections");

    render(<AppNav />);

    expect(screen.getByRole("button", { name: /search cameras/i })).toBeInTheDocument();
  });

  it("Home is hidden until More sheet opens", () => {
    mockUsePathname.mockReturnValue("/collections");

    render(<AppNav />);

    // Home only lives in the More sheet — not visible before it opens
    expect(screen.queryByRole("link", { name: "Home" })).not.toBeInTheDocument();

    // Open More
    fireEvent.click(screen.getByRole("button", { name: /more options/i }));

    expect(screen.getByRole("link", { name: "Home" })).toBeInTheDocument();
  });

  it("About is in the More sheet and links to /about", () => {
    mockUsePathname.mockReturnValue("/collections");

    render(<AppNav />);

    expect(screen.queryByRole("link", { name: "About" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /more options/i }));

    const aboutLink = screen.getByRole("link", { name: "About" });
    expect(aboutLink).toBeInTheDocument();
    expect(aboutLink).toHaveAttribute("href", "/about");
  });
});
