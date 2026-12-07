"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FLEET_IMAGES } from "@/lib/media";

/**
 * Footer landscape: halftone ridges of the Bandung highlands with a drivable fleet.
 * Picking a vehicle sends the current one off to the right and drives the new one in
 * from the left; the ridges drift with it (parallax). No canvas, no libraries.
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
  id: {
    pick: "Pilih unit",
    hilux: { name: "Hilux 4×4", line: "Kabin lega, kanopi kanvas, sampai 6 tamu." },
    jimny: { name: "Jimny 4×4", line: "Lincah di jalur sempit, sampai 4 tamu." },
    book: "Pesan unit ini",
    sceneLabel: "Ilustrasi dataran tinggi Bandung dengan armada Truckventure",
  },
  en: {
    pick: "Pick a ride",
    hilux: { name: "Hilux 4×4", line: "Roomy cabin, canvas canopy, up to 6 guests." },
    jimny: { name: "Jimny 4×4", line: "Nimble on narrow tracks, up to 4 guests." },
    book: "Book this one",
    sceneLabel: "Illustration of the Bandung highlands with the Truckventure fleet",
  },
} as const;

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeIn = (t: number) => t * t * t;

export function HighlandScene({
  locale,
  renderContent,
}: {
  locale: "id" | "en";
  renderContent: (picker: React.ReactNode) => React.ReactNode;
}) {
  const c = COPY[locale];
  const [active, setActive] = useState<CarId>("hilux");
  const [arrived, setArrived] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const carRefs = useRef<Record<CarId, HTMLDivElement | null>>({ hilux: null, jimny: null });
  const layerRefs = useRef<(SVGGElement | null)[]>([]);
  const pos = useRef<Record<CarId, number | null>>({ hilux: null, jimny: null }); // null = off stage
  const parked = useRef<CarId | null>(null);
  const token = useRef(0);
  const pointer = useRef(0);
  const started = useRef(false);

  const reduced = () =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const metrics = useCallback(() => {
    const W = stageRef.current?.clientWidth ?? 1200;
    const el = carRefs.current;
    const w = (id: CarId) => el[id]?.offsetWidth ?? 280;
    const park = (id: CarId) => (W < 640 ? W / 2 - w(id) / 2 : W * 0.6 - w(id) / 2);
    return { W, w, park };
  }, []);

  const paint = useCallback((id: CarId, x: number | null, driving: boolean) => {
    const el = carRefs.current[id];
    if (!el) return;
    pos.current[id] = x;
    el.style.transform = `translate3d(${x === null ? -9999 : x}px,0,0)`;
    el.style.visibility = x === null ? "hidden" : "visible";
    el.dataset.driving = driving ? "true" : "false";
  }, []);

  const paintRidges = useCallback((carX: number) => {
    const { W } = metrics();
    const p = carX / Math.max(1, W); // -0.3 … 1.3
    const depth = [6, 16, 30];
    layerRefs.current.forEach((g, i) => {
      if (!g) return;
      const dx = -p * depth[i] + pointer.current * depth[i] * 0.6;
      g.setAttribute("transform", `translate(${dx.toFixed(2)} 0)`);
    });
  }, [metrics]);

  const tween = useCallback(
    (id: CarId, from: number, to: number, ms: number, ease: (t: number) => number, my: number) =>
      new Promise<boolean>((resolve) => {
        const t0 = performance.now();
        const step = (now: number) => {
          if (my !== token.current) return resolve(false);
          const k = Math.min(1, (now - t0) / ms);
          const x = from + (to - from) * ease(k);
          paint(id, x, k < 1);
          paintRidges(x);
          if (k < 1) requestAnimationFrame(step);
          else resolve(true);
        };
        requestAnimationFrame(step);
      }),
    [paint, paintRidges]
  );

  const drive = useCallback(
    async (next: CarId) => {
      const my = ++token.current;
      setArrived(false);
      const { W, w, park } = metrics();

      if (reduced()) {
        (Object.keys(carRefs.current) as CarId[]).forEach((id) => paint(id, id === next ? park(id) : null, false));
        parked.current = next;
        paintRidges(park(next));
        setArrived(true);
        return;
      }

      // Whoever is on stage drives off to the right first.
      const others = (Object.keys(carRefs.current) as CarId[]).filter((id) => pos.current[id] !== null);
      await Promise.all(
        others.map(async (id) => {
          const from = pos.current[id] ?? 0;
          const ok = await tween(id, from, W + 40, Math.max(450, ((W + 40 - from) / W) * 1100), easeIn, my);
          if (ok) paint(id, null, false);
        })
      );
      if (my !== token.current) return;

      const target = park(next);
      const ok = await tween(next, -w(next) - 30, target, 1900, easeOut, my);
      if (!ok) return;
      parked.current = next;
      setArrived(true);
    },
    [metrics, paint, paintRidges, tween]
  );

  // First drive when the scene scrolls into view
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !started.current) {
          started.current = true;
          drive("hilux");
        }
      },
      { threshold: 0.35 }
    );
    io.observe(stage);
    return () => io.disconnect();
  }, [drive]);

  // Keep the parked car in place on resize
  useEffect(() => {
    const onResize = () => {
      const id = parked.current;
      if (!id || pos.current[id] === null) return;
      const { park } = metrics();
      paint(id, park(id), false);
      paintRidges(park(id));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [metrics, paint, paintRidges]);

  const onPointerMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || reduced()) return;
    const r = e.currentTarget.getBoundingClientRect();
    pointer.current = ((e.clientX - r.left) / r.width - 0.5) * -1;
    const id = parked.current;
    paintRidges(id && pos.current[id] !== null ? (pos.current[id] as number) : 0);
  };

  const choose = (id: CarId) => {
    setActive(id);
    started.current = true;
    drive(id);
  };

  const picker = (
    <div className="mt-8">
      <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label={c.pick}>
        <span className="tv-label mr-1">{c.pick}</span>
        {(["hilux", "jimny"] as CarId[]).map((id) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={active === id}
            onClick={() => choose(id)}
            className={`inline-flex min-h-[44px] items-center rounded-full border px-4 text-[14px] transition-colors ${
              active === id
                ? "border-[var(--tv-ink)] bg-[var(--tv-ink)] text-[var(--tv-canvas)]"
                : "border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] text-[var(--tv-ink)] hover:border-[var(--tv-ink)]"
            }`}
          >
            {c[id].name}
          </button>
        ))}
      </div>
      <p
        className={`mt-2 flex flex-wrap items-center gap-x-3 text-[14px] text-[var(--tv-ink-muted)] transition-opacity duration-500 ${
          arrived ? "opacity-100" : "opacity-0"
        }`}
        aria-live="polite"
      >
        <span>{c[active].line}</span>
        <Link
          href="/booking"
          className="inline-flex min-h-[44px] items-center gap-1.5 font-medium text-[var(--tv-ink)] underline decoration-[var(--tv-terracotta)] decoration-1 underline-offset-4"
        >
          {c.book}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </p>
    </div>
  );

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

          <circle cx="1180" cy="150" r="16" fill="#C87A4B" className="max-md:hidden" />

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
        <div className="relative">{renderContent(picker)}</div>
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
              src={FLEET_IMAGES[id]}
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
