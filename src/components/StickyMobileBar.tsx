"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useLocale } from "./LocaleProvider";
import { fmt } from "@/lib/i18n";
import { shortIDR } from "@/lib/pricing";

/**
 * Mobile-only booking bar. Appears once the hero CTA has scrolled away and hides again
 * near the footer so it never covers the last content or footer links.
 */
export function StickyMobileBar({ fromPrice }: { fromPrice: number | null }) {
  const { locale, t } = useLocale();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const nearBottom =
        window.innerHeight + y > document.documentElement.scrollHeight - 420;
      setVisible(y > 520 && !nearBottom);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-[var(--tv-border)] bg-[var(--tv-canvas)]/95 backdrop-blur-md transition-transform duration-300 md:hidden ${
        visible ? "translate-y-0" : "translate-y-full"
      }`}
      aria-hidden={!visible}
    >
      <div className="tv-container flex items-center justify-between gap-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
        <div className="leading-tight">
          {fromPrice !== null && (
            <>
              <p className="text-[15px] font-medium text-[var(--tv-ink)]">{fmt(t.stickyBar.from, { x: shortIDR(fromPrice, locale) })}</p>
              <p className="text-[12px] text-[var(--tv-ink-muted)]">{t.stickyBar.fromSub}</p>
            </>
          )}
        </div>
        <Link href="/booking" tabIndex={visible ? 0 : -1} className="tv-btn tv-btn-primary tv-btn-sm">
          {t.stickyBar.cta}
        </Link>
      </div>
    </div>
  );
}
