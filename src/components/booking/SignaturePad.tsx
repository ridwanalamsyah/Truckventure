"use client";

import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from "react";

export interface SignaturePadHandle {
  toDataURL: () => string | null;
  clear: () => void;
}

/**
 * DPR-aware signature canvas. Pointer capture + touch-action:none keep the page from
 * scrolling while signing on mobile; strokes are smoothed with quadratic curves.
 */
export const SignaturePad = forwardRef<
  SignaturePadHandle,
  { onDrawnChange: (drawn: boolean) => void; label: string }
>(function SignaturePad({ onDrawnChange, label }, ref) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawing = useRef(false);
  const drawn = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);

  const setup = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.strokeStyle = "#161A18";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    drawn.current = false;
    onDrawnChange(false);
  }, [onDrawnChange]);

  useEffect(() => {
    setup();
    let lastWidth = canvasRef.current?.getBoundingClientRect().width ?? 0;
    const onResize = () => {
      const w = canvasRef.current?.getBoundingClientRect().width ?? 0;
      if (Math.abs(w - lastWidth) > 1) {
        lastWidth = w;
        setup();
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [setup]);

  useImperativeHandle(ref, () => ({
    toDataURL: () => (drawn.current && canvasRef.current ? canvasRef.current.toDataURL("image/png") : null),
    clear: setup,
  }));

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  return (
    <canvas
      ref={canvasRef}
      aria-label={label}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        drawing.current = true;
        last.current = point(e);
        const ctx = e.currentTarget.getContext("2d");
        if (ctx) {
          ctx.beginPath();
          ctx.arc(last.current.x, last.current.y, 0.9, 0, Math.PI * 2);
          ctx.fillStyle = "#161A18";
          ctx.fill();
        }
        if (!drawn.current) {
          drawn.current = true;
          onDrawnChange(true);
        }
      }}
      onPointerMove={(e) => {
        if (!drawing.current || !last.current) return;
        const ctx = e.currentTarget.getContext("2d");
        if (!ctx) return;
        const p = point(e);
        const mid = { x: (last.current.x + p.x) / 2, y: (last.current.y + p.y) / 2 };
        ctx.beginPath();
        ctx.moveTo(last.current.x, last.current.y);
        ctx.quadraticCurveTo(last.current.x, last.current.y, mid.x, mid.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        last.current = p;
      }}
      onPointerUp={() => {
        drawing.current = false;
        last.current = null;
      }}
      onPointerCancel={() => {
        drawing.current = false;
        last.current = null;
      }}
      className="block h-36 w-full cursor-crosshair touch-none select-none rounded-[var(--tv-radius-sm)] bg-[var(--tv-surface)]"
      style={{ touchAction: "none" }}
    />
  );
});
