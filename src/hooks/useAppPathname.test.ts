import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { usePathname } from "next/navigation";
import { useAppPathname } from "./useAppPathname";

vi.mock("next/navigation", () => ({
  usePathname: vi.fn(),
}));

describe("useAppPathname", () => {
  it("reports the home page as / when Next.js renders it as /index", () => {
    vi.mocked(usePathname).mockReturnValue("/index");
    expect(renderHook(() => useAppPathname()).result.current).toBe("/");
  });

  it("passes other routes through", () => {
    vi.mocked(usePathname).mockReturnValue("/explore");
    expect(renderHook(() => useAppPathname()).result.current).toBe("/explore");
  });
});
