import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FEATURED_CAMERAS } from "./lib/featured-cameras";
import { LiveContextPanel } from "./LiveContextPanel";
import type { CameraContextData } from "./types";

const camera = { ...FEATURED_CAMERAS[0]!, lore: "A lore fact" };
const context: CameraContextData = {
  weather: { temperature: 68, description: "Clear", isDaytime: true },
  events: [],
  transitAlerts: [],
  citibike: null,
  tides: null,
  buses: [],
  venueEvent: null,
};

function renderPanel() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <LiveContextPanel camera={camera} />
    </QueryClientProvider>
  );
}

describe("LiveContextPanel", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("shows the lore straight away and the live rows once they load", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json(context));
    vi.stubGlobal("fetch", fetchMock);
    renderPanel();

    expect(screen.getByText("A lore fact")).toBeInTheDocument();
    expect(screen.getByRole("status", { name: "Loading live context" })).toBeInTheDocument();
    expect(await screen.findByText("68°F · Clear")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(`/api/context/camera/${camera.id}`);
  });

  it("says live context is unavailable, without claiming there are no alerts, when the request fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 429 })));
    renderPanel();

    expect(await screen.findByText("Live context unavailable")).toBeInTheDocument();
    expect(screen.queryByText("No alerts on nearby lines")).not.toBeInTheDocument();
    expect(screen.getByText("A lore fact")).toBeInTheDocument();
  });
});
