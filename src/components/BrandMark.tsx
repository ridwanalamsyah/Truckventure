import React from "react";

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
    <span className="flex items-center gap-3">
      <span
        className={`flex shrink-0 items-center justify-center rounded-full transition-[background-color,padding] duration-300 ${
          light ? "bg-[var(--tv-canvas)] p-1.5" : "p-0"
        }`}
      >
        <img
          src="/brand/logo_e_mark.png"
          alt=""
          width={448}
          height={421}
          className={`w-auto transition-[height] duration-300 ${
            light ? "h-7 md:h-8" : compact ? "h-8" : "h-9 md:h-10"
          }`}
        />
      </span>
      <span className="flex flex-col whitespace-nowrap leading-none">
        <span
          className={`text-[15px] font-semibold tracking-[0.08em] transition-colors duration-300 ${
            light ? "text-[var(--tv-canvas)]" : "text-[var(--tv-ink)]"
          }`}
        >
          TRUCKVENTURE
        </span>
        <span
          className={`mt-1 text-[10.5px] font-medium tracking-[0.18em] transition-colors duration-300 ${
            light ? "text-[var(--tv-sand)]" : "text-[var(--tv-terracotta)]"
          }`}
        >
          OVERLAND · BANDUNG
        </span>
      </span>
    </span>
  );
}
