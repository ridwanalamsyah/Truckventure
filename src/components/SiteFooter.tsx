"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale } from "./LocaleProvider";

export function SiteFooter() {
  const { locale, t } = useLocale();
  const pathname = usePathname();

  if (pathname === "/links" || pathname.startsWith("/admin")) return null;

  return (
    <footer className="border-t border-[var(--tv-border)] bg-[var(--tv-surface-warm)] pb-24 pt-14 md:pb-14">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 md:grid-cols-12">
        <div className="md:col-span-5">
          <div className="flex items-center gap-3">
            <img
              src="/brand/logo_e_outro.png"
              alt="TRUCKVENTURE Logo"
              className="h-10 w-10 rounded-sm object-contain"
            />
            <div>
              <p className="font-editorial text-2xl text-[var(--tv-ink)]">TRUCKVENTURE</p>
              <p className="font-code text-[11px] uppercase tracking-[0.16em] text-[var(--tv-olive)]">
                Overland Bandung · {t.tagline}
              </p>
            </div>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-[var(--tv-ink-muted)]">
            {locale === "en"
              ? "Private 4x4 overland & highland camping operator in Bandung. Own fleet, local crew, all-in camp setup."
              : "Operator ekspedisi privat 4x4 & camping dataran tinggi Bandung. Armada milik sendiri, kru lokal, konsep all-in."}
          </p>
          <p className="mt-4 font-code text-xs text-[var(--tv-olive)]">
            6°55&apos;S · 107°36&apos;E · Dago Giri, Bandung
          </p>
        </div>

        <div className="md:col-span-4">
          <p className="font-code text-[11px] uppercase tracking-[0.18em] text-[var(--tv-olive)]">
            {locale === "en" ? "Navigation" : "Navigasi"}
          </p>
          <ul className="mt-3 space-y-2 text-sm text-[var(--tv-ink)]">
            <li>
              <Link href="/booking" className="hover:text-[var(--tv-terracotta)]">
                {t.nav.booking}
              </Link>
            </li>
            <li>
              <Link href="/cek-booking" className="hover:text-[var(--tv-terracotta)]">
                {t.nav.checkBooking}
              </Link>
            </li>
            <li>
              <Link href="/corporate" className="hover:text-[var(--tv-terracotta)]">
                {t.nav.corporate}
              </Link>
            </li>
            <li>
              <Link href="/links" className="hover:text-[var(--tv-terracotta)]">
                Link-in-Bio (/links)
              </Link>
            </li>
          </ul>
        </div>

        <div className="md:col-span-3">
          <p className="font-code text-[11px] uppercase tracking-[0.18em] text-[var(--tv-olive)]">
            {locale === "en" ? "Operations" : "Operasional"}
          </p>
          <ul className="mt-3 space-y-2 text-sm text-[var(--tv-ink-muted)]">
            <li>White Toyota Hilux Double Cab</li>
            <li>Petrol-Blue Suzuki Jimny</li>
            <li className="pt-2">
              <Link
                href="/admin"
                className="font-code text-xs text-[var(--tv-olive)] underline underline-offset-4 hover:text-[var(--tv-ink)]"
              >
                Panel Admin &amp; Kru →
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-10 flex max-w-6xl flex-col justify-between gap-2 border-t border-[var(--tv-border)] px-4 pt-6 text-xs text-[var(--tv-ink-muted)] sm:flex-row sm:px-6">
        <span>© {new Date().getFullYear()} TRUCKVENTURE · Overland Bandung.</span>
        <span className="font-code">Beyond the Paved.</span>
      </div>
    </footer>
  );
}
