import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimitState } from "@/lib/security/rate-limit";
import { fetchCameraContext } from "@/features/context/lib/fetch-context";
import { FEATURED_CAMERAS } from "@/features/context/lib/featured-cameras";
import type { CameraContextData } from "@/features/context/types";
import { GET } from "./route";

vi.mock("@/features/context/lib/fetch-context", () => ({ fetchCameraContext: vi.fn() }));

const camera = FEATURED_CAMERAS[0]!;
const context: CameraContextData = {
  weather: { temperature: 68, description: "Clear", isDaytime: true },
  events: [],
  transitAlerts: [],
  citibike: null,
  tides: null,
  buses: [{ line: "M15", destination: "Downtown", minutesAway: 5 }],
  venueEvent: null,
};

const get = (id: string) =>
  GET(
    new Request(`http://localhost/api/context/camera/${id}`, {
      headers: { "x-real-ip": "203.0.113.20" },
    }),
    { params: Promise.resolve({ id }) }
  );

describe("/api/context/camera/[id]", () => {
  beforeEach(() => {
    resetRateLimitState();
    vi.mocked(fetchCameraContext).mockReset().mockResolvedValue(context);
  });

  it("returns a featured camera's context, shared at the CDN for no longer than bus times stay fresh", async () => {
    const response = await get(camera.id);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(context);
    expect(fetchCameraContext).toHaveBeenCalledWith(camera);
    expect(response.headers.get("Cache-Control")).toBe(
      "public, s-maxage=30, stale-while-revalidate=30"
    );
  });

  it("returns 404 without calling upstream APIs for a camera that is not featured", async () => {
    const response = await get("missing-camera");

    expect(response.status).toBe(404);
    expect(fetchCameraContext).not.toHaveBeenCalled();
    expect(response.headers.get("Cache-Control")).toBeNull();
  });

  it("rate limits repeated requests from the same client", async () => {
    for (let i = 0; i < 30; i += 1) await get(camera.id);
    const limited = await get(camera.id);

    expect(limited.status).toBe(429);
    expect(limited.headers.get("Retry-After")).toBe("60");
    expect(fetchCameraContext).toHaveBeenCalledTimes(30);
  });
});
