import React from "react";
import { optimized } from "@/lib/media";

/**
 * Official Logo E mark (cropped from logo_e_outro.png, original colours, never inverted)
 * paired with a typeset wordmark. The full lockup already contains the name, so it is
 * only used where it can render large enough to read (footer, /links).
 *
 * tone="light" is for the transparent header over the hero photo: the mark keeps its
 * own colours and sits on a small alabaster disc, only the typeset wordmark turns light.
 */
export function BrandMark({ compact = false, tone = "dark" }: { compact?: boolean; tone?: "dark" | "light" }) {
  const light = tone === "light";
  return (
    <span className="flex items-center gap-2.5">
      <span
        className={`flex shrink-0 items-center justify-center rounded-full transition-[background-color,padding] duration-300 ${
          light ? "bg-[var(--tv-canvas)] p-1.5" : "p-0"
        }`}
      >
        <img
          {...optimized("/brand/logo_e_mark.png", [48, 96])}
          sizes="48px"
          alt=""
          className={`w-auto transition-[height] duration-300 ${
            light ? "h-7 md:h-8" : compact ? "h-8" : "h-9 md:h-10"
          }`}
        />
      </span>
      <span
        className={`whitespace-nowrap text-[16px] font-medium tracking-[-0.01em] transition-colors duration-300 ${
          light ? "text-[var(--tv-canvas)]" : "text-[var(--tv-ink)]"
        }`}
      >
        Truckventure
      </span>
    </span>
  );
}
