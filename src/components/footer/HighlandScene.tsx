"use client";

import React, { useCallback, useEffect, useRef } from "react";
import { FLEET_IMAGES, optimized } from "@/lib/media";

/**
 * Footer landscape: halftone ridges of the Bandung highlands. When it scrolls into view the
 * Hilux and Jimny roll in from the left as a convoy and park; the ridges drift with them.
 */

type CarId = "hilux" | "jimny";

const VB_W = 1440;
const VB_H = 360;

// ---------- deterministic ridge geometry ----------
function ridge(base: number, amp: number, seed: number, extra?: (x: number) => number): string {
  const pts: [number, number][] = [];
  for (let x = -160; x <= VB_W + 160; x += 12) {
    const t = x / VB_W;
    const y =
      base -
      amp *
        (0.55 * Math.sin(t * 6.1 + seed) +
          0.3 * Math.sin(t * 13.7 + seed * 2.3) +
          0.15 * Math.sin(t * 29.3 + seed * 0.7)) -
      (extra ? extra(x) : 0);
    pts.push([x, y]);
  }
  let d = `M${pts[0][0]},${VB_H + 20}`;
  for (const [x, y] of pts) d += ` L${x},${y.toFixed(1)}`;
  return d + ` L${pts[pts.length - 1][0]},${VB_H + 20} Z`;
}

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

// A broad, flat-topped volcano on the far ridge — a nod to the skyline north of Bandung.
const volcano = (x: number) => 78 * smooth(180, 430, x) * (1 - smooth(640, 900, x));

const FAR = ridge(206, 26, 1.3, volcano);
const MID = ridge(258, 30, 4.1);
const NEAR = ridge(306, 20, 2.2);

// Pines along the near ridge
const PINES = (() => {
  const out: { x: number; y: number; h: number }[] = [];
  let s = 7;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let x = -120; x < VB_W + 120; x += 14 + rnd() * 26) {
    const t = x / VB_W;
    const y =
      306 - 20 * (0.55 * Math.sin(t * 6.1 + 2.2) + 0.3 * Math.sin(t * 13.7 + 2.2 * 2.3) + 0.15 * Math.sin(t * 29.3 + 2.2 * 0.7));
    if (rnd() > 0.35) out.push({ x, y: y + 2, h: 16 + rnd() * 22 });
  }
  return out;
})();

function pine(x: number, y: number, h: number) {
  const w = h * 0.36;
  return `M${x},${y - h} L${x + w * 0.55},${y - h * 0.55} L${x + w * 0.32},${y - h * 0.55} L${x + w},${y} L${x - w},${y} L${x - w * 0.32},${y - h * 0.55} L${x - w * 0.55},${y - h * 0.55} Z`;
}

// ---------- copy ----------
const COPY = {
  id: { sceneLabel: "Ilustrasi dataran tinggi Bandung dengan Hilux dan Jimny Truckventure" },
  en: { sceneLabel: "Illustration of the Bandung highlands with the Truckventure Hilux and Jimny" },
} as const;

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export function HighlandScene({
  locale,
  renderContent,
}: {
  locale: "id" | "en";
  renderContent: () => React.ReactNode;
}) {
  const c = COPY[locale];
  const stageRef = useRef<HTMLDivElement>(null);
  const carRefs = useRef<Record<CarId, HTMLDivElement | null>>({ hilux: null, jimny: null });
  const layerRefs = useRef<(SVGGElement | null)[]>([]);
  const lead = useRef(0); // x of the lead car, drives the parallax
  const pointer = useRef(0);
  const started = useRef(false);
  const done = useRef(false);

  const reduced = () =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Parked convoy: Hilux in front, Jimny right behind it.
  const layout = useCallback(() => {
    const W = stageRef.current?.clientWidth ?? 1200;
    const wh = carRefs.current.hilux?.offsetWidth ?? 250;
    const wj = carRefs.current.jimny?.offsetWidth ?? 180;
    const gap = Math.max(14, W * 0.02);
    const total = wj + gap + wh;
    const start = W < 640 ? (W - total) / 2 : W * 0.68 - total;
    return { W, wh, wj, jimny: start, hilux: start + wj + gap };
  }, []);

  const paint = useCallback((id: CarId, x: number, driving: boolean) => {
    const el = carRefs.current[id];
    if (!el) return;
    el.style.transform = `translate3d(${x}px,0,0)`;
    el.style.visibility = "visible";
    el.dataset.driving = driving ? "true" : "false";
  }, []);

  const paintRidges = useCallback(() => {
    const W = stageRef.current?.clientWidth ?? 1200;
    const p = lead.current / Math.max(1, W);
    const depth = [6, 16, 30];
    layerRefs.current.forEach((g, i) => {
      if (!g) return;
      const dx = -p * depth[i] + pointer.current * depth[i] * 0.6;
      g.setAttribute("transform", `translate(${dx.toFixed(2)} 0)`);
    });
  }, []);

  const parkAll = useCallback(() => {
    const L = layout();
    paint("jimny", L.jimny, false);
    paint("hilux", L.hilux, false);
    lead.current = L.hilux;
    paintRidges();
  }, [layout, paint, paintRidges]);

  const driveIn = useCallback(() => {
    if (reduced()) {
      parkAll();
      done.current = true;
      return;
    }
    const L = layout();
    const from = { hilux: -L.wh - 40, jimny: -L.wh - L.wj - 120 };
    const t0 = performance.now();
    const ms = 2300;
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      const e = easeOut(k);
      // Jimny trails slightly, so the pair reads as a convoy
      const kj = easeOut(Math.min(1, Math.max(0, (now - t0 - 160) / (ms - 160))));
      const xh = from.hilux + (L.hilux - from.hilux) * e;
      const xj = from.jimny + (L.jimny - from.jimny) * kj;
      paint("hilux", xh, k < 1);
      paint("jimny", xj, kj < 1);
      lead.current = xh;
      paintRidges();
      if (k < 1 || kj < 1) requestAnimationFrame(step);
      else done.current = true;
    };
    requestAnimationFrame(step);
  }, [layout, paint, paintRidges, parkAll]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !started.current) {
          started.current = true;
          driveIn();
        }
      },
      { threshold: 0.35 }
    );
    io.observe(stage);
    const onResize = () => done.current && parkAll();
    window.addEventListener("resize", onResize);
    return () => {
      io.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [driveIn, parkAll]);

  const onPointerMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || reduced()) return;
    const r = e.currentTarget.getBoundingClientRect();
    pointer.current = ((e.clientX - r.left) / r.width - 0.5) * -1;
    paintRidges();
  };

  return (
    <div className="tv-highland" onPointerMove={onPointerMove}>
      {/* Footer content sits in the sky, ridges drawn behind it */}
      <div className="tv-footer-sky relative">
        <svg
          className="tv-scene-ridges pointer-events-none absolute inset-x-0 bottom-0 w-full"
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          preserveAspectRatio="xMidYMax slice"
          aria-hidden
        >
          <defs>
            <pattern id="tv-dot-far" width="5" height="5" patternUnits="userSpaceOnUse">
              <circle cx="2.5" cy="2.5" r="1.15" fill="#CFC6B4" />
            </pattern>
            <pattern id="tv-dot-mid" width="4.6" height="4.6" patternUnits="userSpaceOnUse">
              <rect width="4.6" height="4.6" fill="#E9E4D9" />
              <circle cx="2.3" cy="2.3" r="1.25" fill="#A3AAA2" />
            </pattern>
            <pattern id="tv-dot-near" width="4" height="4" patternUnits="userSpaceOnUse">
              <rect width="4" height="4" fill="#4E5B52" />
              <circle cx="2" cy="2" r="1.05" fill="#3A443D" />
            </pattern>
          </defs>

          <circle cx="1352" cy="196" r="15" fill="#C87A4B" className="max-md:hidden" />

          <g ref={(el) => { layerRefs.current[0] = el; }}>
            <path d={FAR} fill="url(#tv-dot-far)" />
          </g>
          <g ref={(el) => { layerRefs.current[1] = el; }}>
            <path d={MID} fill="url(#tv-dot-mid)" />
          </g>
          <g ref={(el) => { layerRefs.current[2] = el; }}>
            <path d={NEAR} fill="url(#tv-dot-near)" />
            {PINES.map((p, i) => (
              <path key={i} d={pine(p.x, p.y, p.h)} fill="#161A18" />
            ))}
            <rect x={-200} y={VB_H - 2} width={VB_W + 400} height={6} fill="#161A18" />
          </g>
        </svg>
        <div className="relative">{renderContent()}</div>
      </div>

      {/* Lane right under the text */}
      <div ref={stageRef} className="tv-scene relative overflow-hidden" role="img" aria-label={c.sceneLabel}>
        {/* Plain meadow lane (kept flat so the official PNGs blend cleanly) + dirt road */}
        <div className="absolute inset-x-0 bottom-[var(--road-h)] top-0 bg-[#EFEBE2]" />
        <div className="tv-scene-road absolute inset-x-0 bottom-0 bg-[#E3DDCF]">
          <div className="absolute inset-x-0 top-[38%] h-px bg-[repeating-linear-gradient(90deg,#C9B08C_0_18px,transparent_18px_34px)] opacity-70" />
        </div>

        {(["hilux", "jimny"] as CarId[]).map((id) => (
          <div
            key={id}
            ref={(el) => { carRefs.current[id] = el; }}
            className={`tv-car absolute left-0 mix-blend-multiply ${id === "hilux" ? "tv-car-hilux" : "tv-car-jimny"}`}
            style={{ visibility: "hidden" }}
            data-driving="false"
          >
            <span className="tv-car-dust" aria-hidden>
              <i />
              <i />
              <i />
            </span>
            <img
              {...optimized(FLEET_IMAGES[id], [256, 384, 640])}
              sizes="250px"
              loading="lazy"
              alt=""
              draggable={false}
              className="tv-car-body block w-full select-none"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
