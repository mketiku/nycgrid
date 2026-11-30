import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Which pages get the app nav and footer is decided by the route group a page
 * lives in, not by checking the pathname at render time. Vercel's ISR
 * regenerations render the home page with the pathname "/index", so a
 * pathname check renders the nav on the server and hides it in the browser,
 * which breaks hydration (React #418).
 */
const APP_DIR = join(process.cwd(), "src/app");

function pagesOutsideGroups(dir: string, rel = ""): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    if (!statSync(full).isDirectory()) {
      return /^page\.(tsx|ts|jsx|js)$/.test(entry) ? [join(rel, entry)] : [];
    }
    if (entry === "api" || entry.startsWith("(")) return [];
    return pagesOutsideGroups(full, join(rel, entry));
  });
}

describe("app route groups", () => {
  it("keeps the home page and ambient mode in the landing group, with no nav or footer", () => {
    expect(existsSync(join(APP_DIR, "(landing)/page.tsx"))).toBe(true);
    expect(existsSync(join(APP_DIR, "(landing)/ambient/page.tsx"))).toBe(true);
  });

  it("keeps the map in the explore group, with the nav but no footer", () => {
    expect(existsSync(join(APP_DIR, "(explore)/explore/page.tsx"))).toBe(true);
  });

  it("puts every page in a route group", () => {
    expect(pagesOutsideGroups(APP_DIR)).toEqual([]);
  });
});
