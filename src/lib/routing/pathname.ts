/**
 * Next.js renders ISR regenerations of the root route with the pathname
 * "/index" (the RSC canonical URL reads ["", "index"]), while the browser
 * hydrates the same HTML with "/". Anything that branches on the pathname
 * during render then disagrees between server and client, and React throws a
 * hydration error (#418). There is no real /index route, so map it back to "/".
 */
export function normalizePathname(pathname: string | null): string {
  if (!pathname) return "";
  return pathname === "/index" ? "/" : pathname;
}
