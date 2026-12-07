import React from "react";

/**
 * Official Logo E mark (cropped from logo_e_outro.png, original colours, never inverted)
 * paired with a typeset wordmark. The full lockup already contains the name, so it is
 * only used where it can render large enough to read (footer, /links).
 */
export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <img
        src="/brand/logo_e_mark.png"
        alt=""
        width={448}
        height={421}
        className={compact ? "h-8 w-auto" : "h-9 w-auto md:h-10"}
      />
      <span className="flex flex-col whitespace-nowrap leading-none">
        <span className="text-[15px] font-semibold tracking-[0.08em] text-[var(--tv-ink)]">
          TRUCKVENTURE
        </span>
        <span className="mt-1 text-[10.5px] font-medium tracking-[0.18em] text-[var(--tv-terracotta)]">
          OVERLAND · BANDUNG
        </span>
      </span>
    </span>
  );
}
