"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useLocale } from "./LocaleProvider";

export function SiteHeader() {
  const { locale, setLocale, t } = useLocale();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  if (pathname === "/links") return null;

  const navItems = [
    { href: "/", label: t.nav.home },
    { href: "/#paket", label: t.nav.packages },
    { href: "/voucher", label: "Gift Voucher" },
    { href: "/field-notes", label: "Field Notes" },
    { href: "/cek-booking", label: t.nav.checkBooking },
    { href: "/corporate", label: t.nav.corporate },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--tv-border)] bg-[var(--tv-canvas)]/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-3">
          {/* Official Logo E — original colors, never inverted */}
          <img
            src="/brand/logo_e_outro.png"
            alt="TRUCKVENTURE Logo"
            className="h-9 w-9 rounded-sm object-contain"
          />
          <div className="leading-tight">
            <span className="block font-editorial text-xl tracking-tight text-[var(--tv-ink)]">
              TRUCKVENTURE
            </span>
            <span className="block font-code text-[10px] uppercase tracking-[0.18em] text-[var(--tv-olive)]">
              {t.brandSub}
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-7 md:flex" aria-label="Main navigation">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`text-sm transition-colors ${
                pathname === item.href
                  ? "font-medium text-[var(--tv-ink)] underline decoration-[var(--tv-terracotta)] underline-offset-8"
                  : "text-[var(--tv-ink-muted)] hover:text-[var(--tv-ink)]"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <div
            className="inline-flex rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-surface)] p-0.5 font-code text-xs"
            role="group"
            aria-label="Language switcher"
          >
            <button
              type="button"
              onClick={() => setLocale("id")}
              className={`rounded-[2px] px-2 py-1 transition-colors ${
                locale === "id"
                  ? "bg-[var(--tv-ink)] text-[var(--tv-canvas)]"
                  : "text-[var(--tv-ink-muted)] hover:text-[var(--tv-ink)]"
              }`}
            >
              ID
            </button>
            <button
              type="button"
              onClick={() => setLocale("en")}
              className={`rounded-[2px] px-2 py-1 transition-colors ${
                locale === "en"
                  ? "bg-[var(--tv-ink)] text-[var(--tv-canvas)]"
                  : "text-[var(--tv-ink-muted)] hover:text-[var(--tv-ink)]"
              }`}
            >
              EN
            </button>
          </div>

          <Link
            href="/booking"
            className="btn-tactile hidden rounded-sm bg-[var(--tv-ink)] px-4 py-2 text-xs font-medium tracking-wide text-[var(--tv-canvas)] hover:bg-[var(--tv-olive)] sm:inline-flex"
          >
            {t.nav.booking}
          </Link>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-[var(--tv-border-strong)] text-[var(--tv-ink)] md:hidden"
            aria-label="Toggle menu"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-[var(--tv-border)] bg-[var(--tv-canvas)] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="py-1.5 text-sm font-medium text-[var(--tv-ink)]"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/booking"
              onClick={() => setOpen(false)}
              className="mt-1 rounded-sm bg-[var(--tv-ink)] px-4 py-2.5 text-center text-sm font-medium text-[var(--tv-canvas)]"
            >
              {t.nav.booking}
            </Link>
            <div className="flex items-center justify-between border-t border-[var(--tv-border)] pt-3 text-xs text-[var(--tv-olive)]">
              <Link href="/links" onClick={() => setOpen(false)}>
                /links
              </Link>
              <Link href="/admin" onClick={() => setOpen(false)}>
                {t.nav.admin}
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
