"use client";

import { useMemo } from "react";
import { TimelineEvent } from "@/lib/types";

const SOURCE_CONFIG = {
  github: { color: "#8b5cf6", label: "GitHub", band: 0 },
  sentry: { color: "#f87171", label: "Sentry", band: 1 },
  slack: { color: "#38bdf8", label: "Slack", band: 2 },
  pagerduty: { color: "#34d399", label: "PagerDuty", band: 3 },
  claude: { color: "#fbbf24", label: "Claude AI", band: 4 },
};

interface Props {
  events: TimelineEvent[];
}

export function RootCauseTimeline({ events }: Props) {
  const { normalizedEvents, timeRange, activeSources } = useMemo(() => {
    if (events.length === 0) {
      return { normalizedEvents: [], timeRange: { min: 0, max: 1 }, activeSources: [] };
    }

    const timestamps = events.map((e) => new Date(e.timestamp).getTime());
    const min = Math.min(...timestamps);
    const max = Math.max(...timestamps);
    const range = max - min || 1;

    const normalized = events.map((e) => ({
      ...e,
      x: ((new Date(e.timestamp).getTime() - min) / range) * 100,
    }));

    const active = [...new Set(events.map((e) => e.source))];

    return { normalizedEvents: normalized, timeRange: { min, max }, activeSources: active };
  }, [events]);

  if (events.length === 0) {
    return (
      <div className="glass-card p-6 text-center text-[var(--muted)]">
        <p className="text-sm">Run a cross-source query to generate the incident timeline</p>
      </div>
    );
  }

  const bandHeight = 48;
  const svgHeight = activeSources.length * bandHeight + 60;
  const bandMap = Object.fromEntries(activeSources.map((s, i) => [s, i]));

  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-[var(--foreground)]">
          Root Cause Timeline
        </h3>
        <div className="flex gap-3">
          {activeSources.map((source) => (
            <div key={source} className="flex items-center gap-1.5">
              <div
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: SOURCE_CONFIG[source].color }}
              />
              <span className="text-xs text-[var(--muted)]">
                {SOURCE_CONFIG[source].label}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="relative overflow-x-auto">
        <svg
          width="100%"
          height={svgHeight}
          viewBox={`0 0 1000 ${svgHeight}`}
          preserveAspectRatio="none"
          className="w-full"
        >
          {activeSources.map((source, i) => (
            <g key={source}>
              <rect
                x={0}
                y={i * bandHeight + 30}
                width={1000}
                height={bandHeight - 8}
                rx={6}
                fill={SOURCE_CONFIG[source].color}
                opacity={0.08}
                className="timeline-band"
              />
              <text
                x={8}
                y={i * bandHeight + 30 + (bandHeight - 8) / 2 + 4}
                fontSize={11}
                fill={SOURCE_CONFIG[source].color}
                opacity={0.6}
              >
                {SOURCE_CONFIG[source].label}
              </text>
            </g>
          ))}

          {normalizedEvents.map((event, idx) => {
            const source = event.source;
            const bandIdx = bandMap[source];
            const cx = 80 + (event.x / 100) * 880;
            const cy = bandIdx * bandHeight + 30 + (bandHeight - 8) / 2;
            const config = SOURCE_CONFIG[source];

            return (
              <g key={`${event.id}-${idx}`} className="group cursor-pointer">
                <circle
                  cx={cx}
                  cy={cy}
                  r={8}
                  fill={config.color}
                  opacity={0.9}
                  className="transition-all duration-200 hover:r-[12]"
                />
                <circle
                  cx={cx}
                  cy={cy}
                  r={12}
                  fill={config.color}
                  opacity={0.2}
                  className="animate-pulse-glow"
                />
                <title>{`${event.title}\n${new Date(event.timestamp).toLocaleString()}`}</title>
              </g>
            );
          })}

          {normalizedEvents.length > 1 &&
            normalizedEvents.slice(0, -1).map((event, idx) => {
              const next = normalizedEvents[idx + 1];
              const cx1 = 80 + (event.x / 100) * 880;
              const cy1 = bandMap[event.source] * bandHeight + 30 + (bandHeight - 8) / 2;
              const cx2 = 80 + (next.x / 100) * 880;
              const cy2 = bandMap[next.source] * bandHeight + 30 + (bandHeight - 8) / 2;

              if (event.source === next.source) return null;

              return (
                <line
                  key={`line-${idx}`}
                  x1={cx1}
                  y1={cy1}
                  x2={cx2}
                  y2={cy2}
                  stroke="rgba(99, 102, 241, 0.3)"
                  strokeWidth={1.5}
                  strokeDasharray="4 3"
                />
              );
            })}

          <text x={80} y={svgHeight - 8} fontSize={10} fill="var(--muted)">
            {new Date(timeRange.min).toLocaleString()}
          </text>
          <text x={900} y={svgHeight - 8} fontSize={10} fill="var(--muted)" textAnchor="end">
            {new Date(timeRange.max).toLocaleString()}
          </text>
        </svg>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
        {normalizedEvents.slice(0, 6).map((event, idx) => (
          <div
            key={`detail-${idx}`}
            className="flex items-start gap-2 p-2 rounded-lg bg-[var(--muted-bg)] animate-slide-up"
            style={{ animationDelay: `${idx * 80}ms` }}
          >
            <div
              className="w-2 h-2 rounded-full mt-1.5 shrink-0"
              style={{ backgroundColor: SOURCE_CONFIG[event.source].color }}
            />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[var(--foreground)] truncate">
                {event.title}
              </p>
              <p className="text-[10px] text-[var(--muted)]">
                {SOURCE_CONFIG[event.source].label} &middot;{" "}
                {new Date(event.timestamp).toLocaleTimeString()}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
