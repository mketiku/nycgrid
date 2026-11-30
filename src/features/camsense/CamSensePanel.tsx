"use client";

import { ScanEye, Loader2 } from "lucide-react";
import type { CamSenseState } from "./useCamSense";
import { MODEL_NAME } from "./lib/model";

interface CamSensePanelProps {
  state: CamSenseState;
  onToggle: () => void;
}

const LABELS = [
  ["person", "People"],
  ["bicycle", "Bikes"],
  ["bus", "Buses"],
] as const;

export function CamSenseButton({ state, onToggle }: CamSensePanelProps) {
  const on = state.status !== "off";
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={on}
      title="Count people, bikes and buses on this camera, on your device"
      className="flex items-center gap-1.5 font-mono text-xs px-3 min-h-[44px] rounded border transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
      style={{
        borderColor: on ? "var(--color-accent)" : "var(--color-border)",
        color: on ? "var(--color-accent)" : "var(--color-text-secondary)",
      }}
    >
      {state.status === "loading" ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
      ) : (
        <ScanEye className="w-3.5 h-3.5" aria-hidden="true" />
      )}
      CamSense
    </button>
  );
}

function statusLine(state: CamSenseState): string {
  switch (state.status) {
    case "loading":
      return `Loading ${MODEL_NAME} · ${Math.round(state.progress * 100)}%`;
    case "ready":
      return state.lastMs === null
        ? "Waiting for the next frame"
        : `${MODEL_NAME} on ${state.device === "webgpu" ? "WebGPU" : "WASM"} · ${state.lastMs} ms`;
    case "error":
      return `CamSense couldn't run here: ${state.error ?? "unknown error"}`;
    default:
      return "";
  }
}

export function CamSensePanel({ state }: Pick<CamSensePanelProps, "state">) {
  if (state.status === "off") return null;
  return (
    <section
      aria-label="CamSense counts"
      className="rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2"
    >
      <dl className="grid grid-cols-3 gap-2" aria-live="polite">
        {LABELS.map(([key, label]) => (
          <div key={key}>
            <dt className="font-mono text-[10px] uppercase tracking-widest text-[var(--color-text-muted)]">
              {label}
            </dt>
            <dd className="font-mono text-lg font-bold text-[var(--color-text-primary)]">
              {state.status === "ready" && state.lastMs !== null ? state.counts[key] : "–"}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-1 font-mono text-[10px] text-[var(--color-text-muted)]">
        {statusLine(state)}
      </p>
      <p className="mt-0.5 font-mono text-[10px] text-[var(--color-text-muted)]">
        Runs in your browser on frames already on screen. Counts only, nothing stored or sent.
      </p>
    </section>
  );
}
