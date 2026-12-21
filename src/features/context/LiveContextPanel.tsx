"use client";

import { useQuery } from "@tanstack/react-query";
import { ContextPanel } from "./ContextPanel";
import type { CameraContextData, FeaturedCamera } from "./types";

/** Loads live context in the browser so the camera page itself can be cached. */
export function LiveContextPanel({ camera }: { camera: FeaturedCamera }) {
  const { data, isPending } = useQuery({
    queryKey: ["camera-context", camera.id],
    queryFn: async (): Promise<CameraContextData> => {
      const res = await fetch(`/api/context/camera/${camera.id}`);
      if (!res.ok) throw new Error(`Camera context request failed: ${res.status}`);
      return res.json();
    },
    staleTime: 30_000,
  });

  return <ContextPanel camera={camera} context={data ?? null} loading={isPending} />;
}
