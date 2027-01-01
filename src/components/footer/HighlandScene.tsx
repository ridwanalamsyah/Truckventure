"use client";

import React, { useCallback, useEffect, useRef } from "react";
import { FLEET_IMAGES, optimized } from "@/lib/media";

/**
 * Footer landscape: halftone ridges of the Bandung highlands sitting directly behind
 * the footer text, with the Hilux & Jimny convoy rolling in along a rugged offroad dirt trail.
 */

type CarId = "hilux" | "jimny" | "jimny_jangkrik";

const VB_W = 1440;
const VB_H = 420;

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

// Broad flat-topped volcano (Tangkuban Parahu silhouette north of Bandung)
const volcano = (x: number) => 86 * smooth(180, 430, x) * (1 - smooth(640, 900, x));

const FAR = ridge(215, 28, 1.3, volcano);
const MID = ridge(278, 32, 4.1);
const NEAR = ridge(340, 18, 2.2);

// Pines along the near ridge
const PINES = (() => {
  const out: { x: number; y: number; h: number }[] = [];
  let s = 7;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let x = -120; x < VB_W + 120; x += 16 + rnd() * 28) {
    const t = x / VB_W;
    const y =
      340 -
      18 *
        (0.55 * Math.sin(t * 6.1 + 2.2) +
          0.3 * Math.sin(t * 13.7 + 2.2 * 2.3) +
          0.15 * Math.sin(t * 29.3 + 2.2 * 0.7));
    if (rnd() > 0.35) out.push({ x, y: y + 2, h: 16 + rnd() * 22 });
  }
  return out;
})();

// Deterministic pebbles & grass tufts for the offroad dirt trail
const TRAIL_ROCKS = (() => {
  const out: { x: number; y: number; rx: number; ry: number; fill: string }[] = [];
  const palette = ["#8C7355", "#6E573E", "#4A3928", "#9E876A", "#3B2D1F"];
  let s = 23;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 68; i++) {
    out.push({
      x: Math.round(rnd() * VB_W),
      y: Math.round(14 + rnd() * 34),
      rx: Number((2.2 + rnd() * 5.2).toFixed(1)),
      ry: Number((1.2 + rnd() * 2.6).toFixed(1)),
      fill: palette[Math.floor(rnd() * palette.length)],
    });
  }
  return out;
})();

const TRAIL_TUFTS = (() => {
  const out: { x: number; h: number }[] = [];
  let s = 41;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let x = 18; x < VB_W - 18; x += 48 + rnd() * 95) {
    out.push({ x: Math.round(x), h: Math.round(5 + rnd() * 6) });
  }
  return out;
})();

function pine(x: number, y: number, h: number) {
  const w = h * 0.36;
  return `M${x},${y - h} L${x + w * 0.55},${y - h * 0.55} L${x + w * 0.32},${y - h * 0.55} L${x + w},${y} L${x - w},${y} L${x - w * 0.32},${y - h * 0.55} L${x - w * 0.55},${y - h * 0.55} Z`;
}

// ---------- copy ----------
const COPY = {
  id: { sceneLabel: "Ilustrasi dataran tinggi Bandung dengan konvoi Hilux, Jimny, dan Jimny Jangkrik Truckventure di jalur offroad" },
  en: { sceneLabel: "Illustration of the Bandung highlands with the Truckventure Hilux, Jimny and Jimny Jangkrik convoy on an offroad trail" },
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
  const carRefs = useRef<Record<CarId, HTMLDivElement | null>>({ hilux: null, jimny: null, jimny_jangkrik: null });
  const layerRefs = useRef<(SVGGElement | null)[]>([]);
  const lead = useRef(0);
  const pointer = useRef(0);
  const started = useRef(false);
  const done = useRef(false);

  const reduced = () =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const layout = useCallback(() => {
    const W = stageRef.current?.clientWidth ?? 1200;
    const wh = carRefs.current.hilux?.offsetWidth ?? 240;
    const wj = carRefs.current.jimny?.offsetWidth ?? 172;
    const wjk = carRefs.current.jimny_jangkrik?.offsetWidth ?? 186;
    const gap = Math.max(10, W * 0.018);
    const total = wjk + gap + wj + gap + wh;
    const start = W < 640 ? Math.max(8, (W - total) / 2) : W * 0.78 - total;
    return {
      W,
      wh,
      wj,
      wjk,
      jimny_jangkrik: start,
      jimny: start + wjk + gap,
      hilux: start + wjk + gap + wj + gap,
    };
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
    const depth = [6, 16, 28];
    layerRefs.current.forEach((g, i) => {
      if (!g) return;
      const dx = -p * depth[i] + pointer.current * depth[i] * 0.6;
      g.setAttribute("transform", `translate(${dx.toFixed(2)} 0)`);
    });
  }, []);

  const parkAll = useCallback(() => {
    const L = layout();
    paint("jimny_jangkrik", L.jimny_jangkrik, false);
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
    const from = {
      hilux: -L.wh - 40,
      jimny: -L.wh - L.wj - 110,
      jimny_jangkrik: -L.wh - L.wj - L.wjk - 180,
    };
    const t0 = performance.now();
    const ms = 2400;
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      const e = easeOut(k);
      const kj = easeOut(Math.min(1, Math.max(0, (now - t0 - 150) / (ms - 150))));
      const kjk = easeOut(Math.min(1, Math.max(0, (now - t0 - 300) / (ms - 300))));
      const xh = from.hilux + (L.hilux - from.hilux) * e;
      const xj = from.jimny + (L.jimny - from.jimny) * kj;
      const xjk = from.jimny_jangkrik + (L.jimny_jangkrik - from.jimny_jangkrik) * kjk;
      paint("hilux", xh, k < 1);
      paint("jimny", xj, kj < 1);
      paint("jimny_jangkrik", xjk, kjk < 1);
      lead.current = xh;
      paintRidges();
      if (k < 1 || kj < 1 || kjk < 1) requestAnimationFrame(step);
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
      { threshold: 0.2 }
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
    <div className="tv-highland relative overflow-hidden" onPointerMove={onPointerMove}>
      {/* Mountain ridges & pines sit directly BEHIND the footer text */}
      <svg
        className="tv-scene-ridges pointer-events-none absolute inset-x-0 z-0 w-full opacity-55"
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        preserveAspectRatio="xMidYMax slice"
        aria-hidden
      >
        <defs>
          <pattern id="tv-dot-far" width="5" height="5" patternUnits="userSpaceOnUse">
            <circle cx="2.5" cy="2.5" r="1.15" fill="#D2C8B6" />
          </pattern>
          <pattern id="tv-dot-mid" width="4.6" height="4.6" patternUnits="userSpaceOnUse">
            <rect width="4.6" height="4.6" fill="#EBE6DC" />
            <circle cx="2.3" cy="2.3" r="1.2" fill="#AEBAA8" />
          </pattern>
          <pattern id="tv-dot-near" width="4" height="4" patternUnits="userSpaceOnUse">
            <rect width="4" height="4" fill="#5D6B60" />
            <circle cx="2" cy="2" r="1.0" fill="#465249" />
          </pattern>
        </defs>

        <g ref={(el) => { layerRefs.current[0] = el; }}>
          <path d={FAR} fill="url(#tv-dot-far)" />
        </g>
        <g ref={(el) => { layerRefs.current[1] = el; }}>
          <path d={MID} fill="url(#tv-dot-mid)" />
        </g>
        <g ref={(el) => { layerRefs.current[2] = el; }}>
          <path d={NEAR} fill="url(#tv-dot-near)" />
          {PINES.map((p, i) => (
            <path key={i} d={pine(p.x, p.y, p.h)} fill="#253029" />
          ))}
        </g>
      </svg>

      {/* Footer text sits cleanly above the mountain backdrop */}
      <div className="tv-footer-sky relative z-10">{renderContent()}</div>

      {/* Compact vehicle & rugged offroad dirt trail strip right under the text */}
      <div
        ref={stageRef}
        className="tv-scene relative z-20 overflow-hidden"
        role="img"
        aria-label={c.sceneLabel}
      >
        {/* Rugged Offroad Dirt & Gravel Trail (replaces pale white/beige road) */}
        <svg
          className="tv-scene-road pointer-events-none absolute inset-x-0 bottom-0 w-full"
          viewBox={`0 0 ${VB_W} 56`}
          preserveAspectRatio="none"
          aria-hidden
        >
          <defs>
            <linearGradient id="tv-dirt-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8A6B4A" />
              <stop offset="32%" stopColor="#6B4F35" />
              <stop offset="100%" stopColor="#453221" />
            </linearGradient>
          </defs>
          {/* Grassy dirt shoulder along top edge */}
          <path
            d="M0,11 Q120,5 240,10 T480,8 T720,12 T960,7 T1200,11 T1440,9 L1440,56 L0,56 Z"
            fill="#566353"
          />
          {TRAIL_TUFTS.map((t, i) => (
            <path
              key={i}
              d={`M${t.x},10 L${t.x - 3},${10 - t.h} L${t.x + 1},9 L${t.x + 4},${11 - t.h * 0.8} L${t.x + 6},10 Z`}
              fill="#465445"
            />
          ))}
          {/* Main bumpy muddy offroad dirt track */}
          <path
            d="M0,15 Q160,11 320,16 T640,14 T960,17 T1280,13 T1440,15 L1440,56 L0,56 Z"
            fill="url(#tv-dirt-grad)"
          />
          {/* Deep tire ruts */}
          <path
            d="M0,28 Q240,25 480,29 T960,27 T1440,29"
            fill="none"
            stroke="#3C2B1C"
            strokeWidth="3.5"
            opacity="0.55"
          />
          <path
            d="M0,39 Q240,37 480,41 T960,38 T1440,40"
            fill="none"
            stroke="#2E2015"
            strokeWidth="4"
            opacity="0.5"
          />
          {/* Scattered gravel & trail rocks */}
          {TRAIL_ROCKS.map((r, i) => (
            <ellipse key={i} cx={r.x} cy={r.y} rx={r.rx} ry={r.ry} fill={r.fill} opacity="0.85" />
          ))}
        </svg>

        {(["hilux", "jimny", "jimny_jangkrik"] as CarId[]).map((id) => (
          <div
            key={id}
            ref={(el) => { carRefs.current[id] = el; }}
            className={`tv-car absolute left-0 mix-blend-multiply ${
              id === "hilux"
                ? "tv-car-hilux"
                : id === "jimny"
                  ? "tv-car-jimny"
                  : "tv-car-jangkrik"
            }`}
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
              sizes="240px"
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
