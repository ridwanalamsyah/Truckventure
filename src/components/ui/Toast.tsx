"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";

/** Minimal toast: one message at a time, bottom-centre, auto-dismiss. */
export function useToast(duration = 2400) {
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback(
    (msg: string) => {
      setMessage(msg);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setMessage(""), duration);
    },
    [duration]
  );

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const node = (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed inset-x-0 bottom-[max(20px,env(safe-area-inset-bottom))] z-[60] flex justify-center px-5 transition-all duration-300 ${
        message ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
      }`}
    >
      {message && (
        <span className="inline-flex items-center gap-2 rounded-full bg-[var(--tv-ink)] px-5 py-3 text-[14px] text-[var(--tv-canvas)] shadow-[0_10px_30px_rgba(22,26,24,0.18)]">
          <Check className="h-4 w-4 text-[var(--tv-sand)]" />
          {message}
        </span>
      )}
    </div>
  );

  return { show, node };
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  }
}
