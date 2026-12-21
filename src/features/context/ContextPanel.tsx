import { Bus, Cloud, CalendarDays, Train, Bike, BookOpen, Waves } from "lucide-react";
import { humanizeEventName } from "./lib/score";
import type { BusArrival, CameraContextData, FeaturedCamera, TideData } from "./types";

interface ContextPanelProps {
  camera: FeaturedCamera;
  /** Null while loading, or when the live data could not be loaded. */
  context: CameraContextData | null;
  loading?: boolean;
}

export function ContextPanel({ camera, context, loading = false }: ContextPanelProps) {
  return (
    <div className="border border-[var(--color-border)] bg-[var(--color-surface)] rounded-lg overflow-hidden">
      <div className="px-4 py-3 border-b border-[var(--color-border)]">
        <h2 className="font-mono text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-widest">
          Context
        </h2>
      </div>

      <div className="divide-y divide-[var(--color-border)]">
        {context && <LiveRows context={context} hasLore={!!camera.lore} />}
        {!context && loading && <LoadingRows />}
        {!context && !loading && <EmptyMessage>Live context unavailable</EmptyMessage>}

        {camera.lore && (
          <ContextRow
            icon={<BookOpen className="w-3.5 h-3.5" />}
            label="Lore"
            value={camera.lore}
          />
        )}
      </div>
    </div>
  );
}

function LiveRows({ context, hasLore }: { context: CameraContextData; hasLore: boolean }) {
  const { weather, events, transitAlerts, citibike, tides, buses, venueEvent } = context;
  const hasAnyContext =
    weather ||
    events.length > 0 ||
    transitAlerts.length > 0 ||
    citibike ||
    tides ||
    buses.length > 0 ||
    !!venueEvent;

  return (
    <>
      {venueEvent && <VenueEventRow event={venueEvent} />}

      {weather && (
        <ContextRow
          icon={<Cloud className="w-3.5 h-3.5" />}
          label="Weather"
          value={`${weather.temperature}°F · ${weather.description}`}
        />
      )}

      {events.length > 0 && (
        <ContextRow
          icon={<CalendarDays className="w-3.5 h-3.5" />}
          label="Event"
          value={humanizeEventName(events[0].name)}
        />
      )}

      {transitAlerts.length > 0 && (
        <ContextRow
          icon={<Train className="w-3.5 h-3.5" />}
          label="Transit"
          value={transitAlerts[0].summary}
          valueClass="text-[var(--color-text-primary)]"
        />
      )}

      {transitAlerts.length === 0 && (
        <ContextRow
          icon={<Train className="w-3.5 h-3.5" />}
          label="Transit"
          value="No alerts on nearby lines"
          valueClass="text-[var(--color-text-muted)]"
        />
      )}

      {citibike && (
        <ContextRow
          icon={<Bike className="w-3.5 h-3.5" />}
          label="Citibike"
          value={`${citibike.docksAvailable} docks · ${citibike.bikesAvailable} bikes @ ${citibike.stationName}`}
        />
      )}

      {tides && <TidesRow tides={tides} />}

      {buses.length > 0 && <BusesRow arrivals={buses} />}

      {!hasAnyContext && !hasLore && <EmptyMessage>No live context available</EmptyMessage>}
    </>
  );
}

function LoadingRows() {
  return (
    <div
      role="status"
      aria-label="Loading live context"
      className="divide-y divide-[var(--color-border)]"
    >
      {["w-32", "w-40", "w-48"].map((width) => (
        <div key={width} className="px-4 py-3 flex items-start gap-3">
          <div className="mt-0.5 h-3.5 w-3.5 rounded bg-[var(--color-elevated)] animate-pulse shrink-0" />
          <div className="flex flex-col gap-1.5">
            <div className="h-2 w-14 rounded bg-[var(--color-elevated)] animate-pulse" />
            <div className={`h-3 ${width} rounded bg-[var(--color-elevated)] animate-pulse`} />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyMessage({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-4 py-4">
      <p className="font-mono text-xs text-[var(--color-text-muted)]">{children}</p>
    </div>
  );
}

function VenueEventRow({ event }: { event: NonNullable<CameraContextData["venueEvent"]> }) {
  const phaseLabel =
    event.phase === "arrival"
      ? "Starting soon"
      : event.phase === "during"
        ? "Underway"
        : "Just ended";
  return (
    <div className="px-4 py-3 flex items-start gap-3" style={{ borderLeft: "2px solid #f97316" }}>
      <span className="mt-0.5 shrink-0 text-lg leading-none">{event.emoji}</span>
      <div className="flex flex-col gap-0.5 min-w-0">
        <span
          className="font-mono text-[10px] uppercase tracking-widest"
          style={{ color: "#f97316" }}
        >
          {phaseLabel}
        </span>
        <span className="font-mono text-xs text-[var(--color-text-primary)] leading-snug">
          {event.eventName}
        </span>
        <span className="font-mono text-[10px] text-[var(--color-text-muted)]">
          {event.venueName}
        </span>
        {event.url && (
          <a
            href={event.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-[10px] text-[var(--color-accent)] hover:underline mt-0.5"
          >
            View event →
          </a>
        )}
      </div>
    </div>
  );
}

function formatTideTime(isoish: string): string {
  const d = new Date(isoish);
  return d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
  });
}

function TidesRow({ tides }: { tides: TideData }) {
  const arrow = tides.trend === "rising" ? "↑" : tides.trend === "falling" ? "↓" : "→";
  const next =
    tides.nextHighFt !== null && tides.nextHighTime
      ? `· High ${formatTideTime(tides.nextHighTime)} (${tides.nextHighFt.toFixed(1)} ft)`
      : tides.nextLowFt !== null && tides.nextLowTime
        ? `· Low ${formatTideTime(tides.nextLowTime)} (${tides.nextLowFt.toFixed(1)} ft)`
        : "";
  return (
    <ContextRow
      icon={<Waves className="w-3.5 h-3.5" />}
      label="Tide"
      value={`${tides.waterLevel.toFixed(1)} ft ${arrow} ${tides.trend}${next ? " " + next : ""}`}
    />
  );
}

function BusesRow({ arrivals }: { arrivals: BusArrival[] }) {
  const summary = arrivals
    .slice(0, 3)
    .map((a) => {
      const dest = a.destination.split(" ").slice(0, 2).join(" ");
      return `${a.line} → ${dest} ${a.minutesAway}m`;
    })
    .join(" · ");
  return <ContextRow icon={<Bus className="w-3.5 h-3.5" />} label="Bus" value={summary} />;
}

function ContextRow({
  icon,
  label,
  value,
  valueClass = "text-[var(--color-text-primary)]",
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="px-4 py-3 flex items-start gap-3">
      <span className="mt-0.5 text-[var(--color-accent)] shrink-0">{icon}</span>
      <div className="flex flex-col gap-0.5 min-w-0">
        <span className="font-mono text-[10px] text-[var(--color-text-muted)] uppercase tracking-widest">
          {label}
        </span>
        <span className={`font-mono text-xs leading-snug ${valueClass}`}>{value}</span>
      </div>
    </div>
  );
}
