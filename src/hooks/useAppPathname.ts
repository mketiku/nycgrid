"use client";

import { usePathname } from "next/navigation";
import { normalizePathname } from "@/lib/routing/pathname";

/**
 * `usePathname` that gives the same answer on the server and in the browser.
 * Use it for any render-time decision based on the route; see
 * `normalizePathname` for why the raw hook can't be trusted on the home page.
 */
export function useAppPathname(): string {
  return normalizePathname(usePathname());
}
