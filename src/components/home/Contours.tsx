import React from "react";

/**
 * Deterministic topographic contour lines (hairline, warm stone). Used as quiet texture
 * behind the fleet stage — no gradients, no stock imagery.
 */
function ring(cx: number, cy: number, r: number, seed: number, steps = 72): string {
  const pts: [number, number][] = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const wobble =
      1 +
      0.11 * Math.sin(a * 3 + seed) +
      0.06 * Math.sin(a * 5 + seed * 1.7) +
      0.03 * Math.cos(a * 9 + seed * 0.6);
    pts.push([cx + Math.cos(a) * r * 1.55 * wobble, cy + Math.sin(a) * r * wobble]);
  }
  // Closed Catmull-Rom → cubic Bézier
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length; i++) {
    const p0 = pts[(i - 1 + pts.length) % pts.length];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length];
    const p3 = pts[(i + 2) % pts.length];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d + "Z";
}

const PATHS = (() => {
  const out: string[] = [];
  for (let i = 1; i <= 11; i++) out.push(ring(780, 250, i * 34, i * 0.35));
  for (let i = 1; i <= 6; i++) out.push(ring(140, 430, i * 30, 2 + i * 0.4));
  return out;
})();

export function Contours({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1200 520"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      aria-hidden
      fill="none"
    >
      {PATHS.map((d, i) => (
        <path key={i} d={d} stroke="#DDD6C8" strokeWidth={1} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  );
}
