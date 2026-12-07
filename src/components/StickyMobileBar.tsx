"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useLocale } from "./LocaleProvider";

export function StickyMobileBar() {
  const { t } = useLocale();

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--tv-border-strong)] bg-[var(--tv-canvas)]/98 px-4 py-3 shadow-[0_-6px_20px_rgba(22,26,24,0.06)] md:hidden">
      <div className="mx-auto flex max-w-md items-center justify-between gap-3">
        <div>
          <p className="font-code text-[11px] uppercase tracking-wider text-[var(--tv-olive)]">
            TRUCKVENTURE 4x4
          </p>
          <p className="text-xs font-semibold text-[var(--tv-ink)]">{t.stickyBar.from}</p>
        </div>
        <Link
          href="/booking"
          className="btn-tactile inline-flex items-center gap-1.5 rounded-sm bg-[var(--tv-terracotta)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[var(--tv-ink)]"
        >
          <span>{t.stickyBar.cta}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
