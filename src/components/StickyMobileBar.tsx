"use client";

import React from "react";
import Link from "next/link";
import { useLocale } from "./LocaleProvider";

export function StickyMobileBar() {
  const { t } = useLocale();

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--tv-border)] bg-[var(--tv-canvas)]/95 px-5 py-3.5 backdrop-blur-md md:hidden">
      <div className="mx-auto flex max-w-md items-center justify-between gap-4">
        <p className="text-xs font-medium text-[var(--tv-ink)]">{t.stickyBar.from}</p>
        <Link
          href="/booking"
          className="btn-tactile rounded-full bg-[var(--tv-ink)] px-5 py-2.5 text-xs font-medium text-[var(--tv-canvas)]"
        >
          {t.stickyBar.cta}
        </Link>
      </div>
    </div>
  );
}
