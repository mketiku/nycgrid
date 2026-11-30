import { describe, expect, it } from "vitest";
import { normalizePathname } from "./pathname";

describe("normalizePathname", () => {
  it("maps the /index pathname that ISR regenerations of the home page render with back to /", () => {
    expect(normalizePathname("/index")).toBe("/");
  });

  it("leaves every other pathname unchanged", () => {
    expect(normalizePathname("/")).toBe("/");
    expect(normalizePathname("/explore")).toBe("/explore");
    expect(normalizePathname("/collections/index")).toBe("/collections/index");
  });

  it("returns an empty string when there is no pathname", () => {
    expect(normalizePathname(null)).toBe("");
  });
});
