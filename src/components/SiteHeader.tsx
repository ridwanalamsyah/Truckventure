"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { useLocale } from "./LocaleProvider";
import { BrandMark } from "./BrandMark";

export function LocaleSwitch({ className = "", light = false }: { className?: string; light?: boolean }) {
  const { locale, setLocale } = useLocale();
  return (
    <div
      className={`inline-flex items-center rounded-full border p-0.5 text-[12px] transition-colors ${
        light ? "border-[rgba(248,246,241,0.35)]" : "border-[var(--tv-border)]"
      } ${className}`}
      role="group"
      aria-label="Language"
    >
      {(["id", "en"] as const).map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLocale(code)}
          aria-pressed={locale === code}
          className={`min-h-[44px] min-w-[44px] rounded-full px-2.5 font-medium uppercase tracking-[0.04em] transition-colors ${
            locale === code
              ? light
                ? "bg-[var(--tv-canvas)] text-[var(--tv-ink)]"
                : "bg-[var(--tv-ink)] text-[var(--tv-canvas)]"
              : light
                ? "text-[rgba(248,246,241,0.8)] hover:text-[var(--tv-canvas)]"
                : "text-[var(--tv-ink-muted)] hover:text-[var(--tv-ink)]"
          }`}
        >
          {code}
        </button>
      ))}
    </div>
  );
}

/** Pages that open with a full-bleed photo the header can float over. */
const PHOTO_TOP_PAGES = ["/", "/paket", "/armada", "/faq"];

export function SiteHeader() {
  const { t } = useLocale();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close drawer on navigation & lock body scroll while open
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (pathname === "/links" || pathname.startsWith("/admin")) return null;

  const navItems = [
    { href: "/paket", label: t.nav.packages },
    { href: "/armada", label: t.nav.fleet },
    { href: "/field-notes", label: t.nav.journal },
    { href: "/faq", label: t.nav.faq },
    { href: "/cek-booking", label: t.nav.checkBooking },
    { href: "/corporate", label: t.nav.corporate },
  ];

  const isActive = (href: string) => pathname.startsWith(href);
  // Over the home hero photo the bar is transparent until you scroll or open the menu
  const overHero = PHOTO_TOP_PAGES.includes(pathname) && !scrolled && !open;

  return (
    <>
      <header
        data-over-hero={overHero}
        className={`sticky top-0 z-40 transition-[background-color,border-color] duration-300 ${
          overHero
            ? "border-b border-transparent bg-transparent"
            : scrolled || open
              ? "border-b border-[var(--tv-border)] bg-[var(--tv-canvas)]/95 backdrop-blur-md"
              : "border-b border-transparent bg-[var(--tv-canvas)]"
        }`}
      >
        <div className="tv-container flex h-[var(--tv-header-h)] items-center justify-between gap-6">
          <Link href="/" aria-label="TRUCKVENTURE Overland Bandung — Home" className="-m-1 inline-flex min-h-[44px] items-center p-1">
            <BrandMark tone={overHero ? "light" : "dark"} />
          </Link>

          <nav className="hidden items-center gap-0.5 xl:flex" aria-label="Main">
            {navItems.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative inline-flex min-h-[44px] items-center px-3 text-[14px] transition-colors ${
                    overHero
                      ? "text-[rgba(248,246,241,0.86)] hover:text-[var(--tv-canvas)]"
                      : active
                        ? "text-[var(--tv-ink)]"
                        : "text-[var(--tv-ink-muted)] hover:text-[var(--tv-ink)]"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-3.5 bottom-2 h-px bg-[var(--tv-terracotta)]" />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <div className="hidden sm:block">
              <LocaleSwitch light={overHero} />
            </div>
            <Link
              href="/booking"
              className={`tv-btn tv-btn-sm hidden md:inline-flex ${
                overHero ? "bg-[var(--tv-canvas)] text-[var(--tv-ink)] hover:bg-white" : "tv-btn-primary"
              }`}
            >
              {t.nav.booking}
            </Link>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className={`-mr-2 inline-flex h-11 min-w-11 items-center justify-center gap-2 px-2 text-[14px] font-medium transition-colors xl:hidden ${
                overHero ? "text-[var(--tv-canvas)]" : "text-[var(--tv-ink)]"
              }`}
              aria-expanded={open}
              aria-controls="mobile-drawer"
            >
              <span>{open ? t.nav.close : t.nav.menu}</span>
              <span className="relative block h-3 w-5" aria-hidden>
                <span
                  className={`absolute left-0 h-px w-5 bg-current transition-transform duration-300 ${
                    open ? "top-1.5 rotate-45" : "top-0.5"
                  }`}
                />
                <span
                  className={`absolute left-0 h-px w-5 bg-current transition-transform duration-300 ${
                    open ? "top-1.5 -rotate-45" : "top-2.5"
                  }`}
                />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      <div
        id="mobile-drawer"
        className={`fixed inset-x-0 bottom-0 top-[var(--tv-header-h)] z-30 bg-[var(--tv-canvas)] transition-[opacity,visibility] duration-300 xl:hidden ${
          open ? "visible opacity-100" : "invisible opacity-0"
        }`}
        aria-hidden={!open}
      >
        <div className="tv-container flex h-full flex-col overflow-y-auto pb-[max(24px,env(safe-area-inset-bottom))] pt-6">
          <nav aria-label="Mobile">
            <ul className="divide-y divide-[var(--tv-border)] border-y border-[var(--tv-border)]">
              {[...navItems, { href: "/voucher", label: t.nav.voucher }].map(
                (item, i) => (
                  <li
                    key={item.href}
                    className={open ? "tv-fade-up" : ""}
                    style={{ animationDelay: `${i * 40}ms` }}
                  >
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      tabIndex={open ? 0 : -1}
                      className="flex min-h-[60px] items-center justify-between text-[22px] tracking-[-0.02em] text-[var(--tv-ink)]"
                    >
                      {item.label}
                      <ArrowRight className="h-4 w-4 text-[var(--tv-ink-faint)]" />
                    </Link>
                  </li>
                )
              )}
            </ul>
          </nav>

          <div className="mt-auto space-y-5 pt-10">
            <div className="flex items-center justify-between">
              <span className="tv-meta">Bahasa / Language</span>
              <LocaleSwitch />
            </div>
            <Link
              href="/booking"
              onClick={() => setOpen(false)}
              tabIndex={open ? 0 : -1}
              className="tv-btn tv-btn-primary tv-btn-block"
            >
              {t.nav.booking}
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
