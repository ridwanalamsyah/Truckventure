"use client";

import React, { useState } from "react";
import { useLocale } from "../LocaleProvider";

/** Approximate route profile: [km, MDPL]. Stops are flagged by index. */
const PROFILE: [number, number][] = [
  [0, 768], [2, 781], [4, 836], [6, 902], [8, 968], [10, 1031], [12, 1089], [14, 1120],
  [16, 1104], [18, 1152], [20, 1213], [22, 1257], [24, 1280], [26, 1268], [28, 1301],
  [30, 1348], [32, 1382], [34, 1401], [36, 1416], [38, 1425],
];
const STOP_INDEX = [0, 7, 12, 19];

const W = 1000;
const H = 300;
const MIN = 700;
const MAX = 1500;
const KM = 38;

const x = (km: number) => (km / KM) * W;
const y = (m: number) => H - ((m - MIN) / (MAX - MIN)) * H;

function smoothPath(points: [number, number][]): string {
  const p = points.map(([km, m]) => [x(km), y(m)] as const);
  let d = `M${p[0][0]},${p[0][1]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[Math.max(0, i - 1)];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[Math.min(p.length - 1, i + 2)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

const LINE = smoothPath(PROFILE);
const AREA = `${LINE} L${W},${H} L0,${H} Z`;
const GRID = [800, 1000, 1200, 1400];

export function ElevationProfile() {
  const { t } = useLocale();
  const stops = t.elevation.stops;
  const [active, setActive] = useState(stops.length - 1);

  return (
    <div>
      {/* Chart */}
      <div className="relative overflow-x-clip">
        <div className="relative aspect-[1000/300] w-full">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full overflow-visible"
            aria-hidden
          >
            {GRID.map((m) => (
              <line
                key={m}
                x1={0}
                x2={W}
                y1={y(m)}
                y2={y(m)}
                stroke="#E6E1D6"
                strokeWidth={1}
                strokeDasharray="2 6"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            <path d={AREA} fill="#F2EFE8" />
            <path
              d={LINE}
              fill="none"
              stroke="#161A18"
              strokeWidth={1.5}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
            {STOP_INDEX.map((pi, i) => (
              <line
                key={pi}
                x1={x(PROFILE[pi][0])}
                x2={x(PROFILE[pi][0])}
                y1={y(PROFILE[pi][1])}
                y2={H}
                stroke={i === active ? "#C87A4B" : "#D2CBBC"}
                strokeWidth={1}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>

          {/* Grid labels (HTML so text never distorts) */}
          {GRID.map((m) => (
            <span
              key={m}
              className="tv-num absolute -translate-y-1/2 bg-[var(--tv-canvas)] pr-2 text-[11px] text-[var(--tv-ink-faint)]"
              style={{ top: `${(y(m) / H) * 100}%`, left: 0 }}
            >
              {m.toLocaleString("id-ID")}
            </span>
          ))}

          {/* Stop markers */}
          {STOP_INDEX.map((pi, i) => {
            const [km, m] = PROFILE[pi];
            const on = i === active;
            return (
              <button
                key={pi}
                type="button"
                onClick={() => setActive(i)}
                onMouseEnter={() => setActive(i)}
                aria-label={`${stops[i].name} · ${stops[i].elev}`}
                className="absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
                style={{ left: `${(x(km) / W) * 100}%`, top: `${(y(m) / H) * 100}%` }}
              >
                <span
                  className={`block rounded-full border transition-all duration-300 ${
                    on
                      ? "h-3.5 w-3.5 border-[var(--tv-terracotta)] bg-[var(--tv-terracotta)] ring-4 ring-[var(--tv-terracotta)]/15"
                      : "h-2.5 w-2.5 border-[var(--tv-ink)] bg-[var(--tv-canvas)]"
                  }`}
                />
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex justify-between text-[12px] text-[var(--tv-ink-faint)]">
          <span className="tv-num">0 km</span>
          <span>{t.elevation.distance}</span>
          <span className="tv-num">38 km</span>
        </div>
      </div>

      {/* Stops */}
      <ol tabIndex={0} aria-label={t.elevation.eyebrow} className="tv-rail mt-8 md:mt-12 md:grid md:grid-cols-2 md:gap-x-8 lg:grid-cols-4">
        {stops.map((stop, i) => {
          const on = i === active;
          return (
            <li key={stop.step} className="w-[64%] md:w-auto">
              <button
                type="button"
                onClick={() => setActive(i)}
                onMouseEnter={() => setActive(i)}
                aria-pressed={on}
                className="group block w-full border-t py-5 text-left transition-colors"
                style={{ borderColor: on ? "var(--tv-ink)" : "var(--tv-border)" }}
              >
                <span
                  className={`tv-num text-[13px] transition-colors ${
                    on ? "text-[var(--tv-terracotta)]" : "text-[var(--tv-ink-muted)]"
                  }`}
                >
                  {stop.elev}
                </span>
                <span className="tv-h3 mt-1.5 block text-[var(--tv-ink)]">{stop.name}</span>
                <span className="mt-1.5 block text-[14px] leading-relaxed text-[var(--tv-ink-muted)]">
                  {stop.note}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
