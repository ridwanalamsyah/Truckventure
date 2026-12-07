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
    { href: "/#paket", label: t.nav.packages },
    { href: "/field-notes", label: "Jurnal" },
    { href: "/cek-booking", label: t.nav.checkBooking },
    { href: "/corporate", label: t.nav.corporate },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--tv-border)]/80 bg-[var(--tv-canvas)]/92 backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-5xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-3.5" aria-label="TRUCKVENTURE Home">
          {/* Official Logo E — original colors, never inverted */}
          <img
            src="/brand/logo_e_outro.png"
            alt="TRUCKVENTURE Overland Bandung"
            className="h-11 w-auto object-contain"
          />
        </Link>

        <nav className="hidden items-center gap-9 md:flex" aria-label="Main navigation">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-[13.5px] transition-colors ${
                  active
                    ? "font-medium text-[var(--tv-ink)]"
                    : "text-[var(--tv-ink-muted)] hover:text-[var(--tv-ink)]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-5">
          <div className="flex items-center gap-1.5 text-xs text-[var(--tv-ink-muted)]" role="group" aria-label="Language">
            <button
              type="button"
              onClick={() => setLocale("id")}
              className={`px-1 py-0.5 transition-colors ${
                locale === "id" ? "font-semibold text-[var(--tv-ink)]" : "hover:text-[var(--tv-ink)]"
              }`}
            >
              ID
            </button>
            <span className="text-[var(--tv-border-strong)]">/</span>
            <button
              type="button"
              onClick={() => setLocale("en")}
              className={`px-1 py-0.5 transition-colors ${
                locale === "en" ? "font-semibold text-[var(--tv-ink)]" : "hover:text-[var(--tv-ink)]"
              }`}
            >
              EN
            </button>
          </div>

          <Link
            href="/booking"
            className="btn-tactile hidden rounded-full bg-[var(--tv-ink)] px-5 py-2.5 text-[13px] font-medium text-[var(--tv-canvas)] hover:opacity-85 sm:inline-flex"
          >
            Booking
          </Link>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center text-[var(--tv-ink)] md:hidden"
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-[var(--tv-border)] bg-[var(--tv-canvas)] px-6 py-6 md:hidden">
          <div className="flex flex-col gap-4">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="text-base text-[var(--tv-ink)]"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/voucher"
              onClick={() => setOpen(false)}
              className="text-base text-[var(--tv-ink-muted)]"
            >
              Gift Voucher
            </Link>
            <Link
              href="/booking"
              onClick={() => setOpen(false)}
              className="mt-2 rounded-full bg-[var(--tv-ink)] px-5 py-3 text-center text-sm font-medium text-[var(--tv-canvas)]"
            >
              {t.nav.booking}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
