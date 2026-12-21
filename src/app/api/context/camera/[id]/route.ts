import { NextResponse } from "next/server";
import { FEATURED_CAMERAS } from "@/features/context/lib/featured-cameras";
import { fetchCameraContext } from "@/features/context/lib/fetch-context";
import { buildRateLimitHeaders, takeRateLimitToken } from "@/lib/security/rate-limit";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const rateLimit = takeRateLimitToken(request.headers, {
    namespace: "context-camera",
    limit: 30,
    windowMs: 60_000,
  });
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "rate limit exceeded" },
      { status: 429, headers: buildRateLimitHeaders(rateLimit) }
    );
  }

  const { id } = await params;
  const camera = FEATURED_CAMERAS.find((c) => c.id === id);
  if (!camera) {
    return NextResponse.json(
      { error: "camera not found" },
      { status: 404, headers: buildRateLimitHeaders(rateLimit) }
    );
  }

  return NextResponse.json(await fetchCameraContext(camera), {
    headers: buildRateLimitHeaders(rateLimit, {
      // Matches the bus arrivals fetch, the shortest-lived data in the response.
      "Cache-Control": "public, s-maxage=30, stale-while-revalidate=30",
    }),
  });
}
