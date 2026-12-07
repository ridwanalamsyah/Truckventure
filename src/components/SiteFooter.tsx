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
    <footer className="border-t border-[var(--tv-border)] bg-[var(--tv-canvas)] pb-28 pt-20 md:pb-20">
      <div className="mx-auto grid max-w-5xl gap-12 px-6 md:grid-cols-12">
        <div className="md:col-span-6">
          <img
            src="/brand/logo_e_outro.png"
            alt="TRUCKVENTURE Overland Bandung"
            className="h-14 w-auto object-contain"
          />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-[var(--tv-ink-muted)]">
            {locale === "en"
              ? "Private 4x4 overland & highland camping in Bandung. In-house Hilux & Jimny fleet, max 6 guests per unit."
              : "Ekspedisi privat 4x4 & camping dataran tinggi Bandung. Armada Hilux & Jimny milik sendiri, maksimal 6 orang per unit."}
          </p>
          <p className="mt-4 font-code text-xs text-[var(--tv-ink-muted)]">
            Dago Giri, Bandung · 6°55&apos;S 107°36&apos;E
          </p>
        </div>

        <div className="md:col-span-3">
          <p className="text-xs font-medium text-[var(--tv-ink)]">
            {locale === "en" ? "Explore" : "Jelajah"}
          </p>
          <ul className="mt-4 space-y-3 text-sm text-[var(--tv-ink-muted)]">
            <li>
              <Link href="/booking" className="hover:text-[var(--tv-ink)]">
                {t.nav.booking}
              </Link>
            </li>
            <li>
              <Link href="/cek-booking" className="hover:text-[var(--tv-ink)]">
                {t.nav.checkBooking}
              </Link>
            </li>
            <li>
              <Link href="/voucher" className="hover:text-[var(--tv-ink)]">
                Gift Voucher
              </Link>
            </li>
            <li>
              <Link href="/field-notes" className="hover:text-[var(--tv-ink)]">
                Field Notes
              </Link>
            </li>
          </ul>
        </div>

        <div className="md:col-span-3">
          <p className="text-xs font-medium text-[var(--tv-ink)]">
            {locale === "en" ? "More" : "Lainnya"}
          </p>
          <ul className="mt-4 space-y-3 text-sm text-[var(--tv-ink-muted)]">
            <li>
              <Link href="/corporate" className="hover:text-[var(--tv-ink)]">
                Corporate &amp; Gathering
              </Link>
            </li>
            <li>
              <Link href="/review" className="hover:text-[var(--tv-ink)]">
                {locale === "en" ? "Guest Review" : "Ulasan Alumni"}
              </Link>
            </li>
            <li>
              <Link href="/links" className="hover:text-[var(--tv-ink)]">
                Links
              </Link>
            </li>
            <li>
              <Link href="/admin" className="hover:text-[var(--tv-ink)]">
                Admin
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-16 flex max-w-5xl flex-col justify-between gap-2 border-t border-[var(--tv-border)] px-6 pt-8 text-xs text-[var(--tv-ink-muted)] sm:flex-row">
        <span>© {new Date().getFullYear()} Truckventure Overland Bandung</span>
        <span>Beyond the Paved.</span>
      </div>
    </footer>
  );
}
