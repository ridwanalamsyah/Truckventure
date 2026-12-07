"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale } from "./LocaleProvider";
import { PUBLIC_WA_NUMBER } from "@/lib/media";
import { buildWaLink } from "@/lib/whatsapp";

/** Quiet footer: name, the pages people look for, WhatsApp. */
export function SiteFooter() {
  const { locale, t } = useLocale();
  const pathname = usePathname();

  if (pathname === "/links" || pathname.startsWith("/admin") || pathname.startsWith("/peserta")) return null;

  const links = [
    { href: "/paket", label: t.nav.packages },
    { href: "/armada", label: t.nav.fleet },
    { href: "/faq", label: t.nav.faq },
    { href: "/field-notes", label: t.nav.journal },
    { href: "/cek-booking", label: t.nav.checkBooking },
    { href: "/voucher", label: t.nav.voucher },
    { href: "/corporate", label: "Corporate" },
  ];

  const wa = buildWaLink(
    PUBLIC_WA_NUMBER,
    locale === "en" ? "Hi Truckventure, I'd like to ask about a trip." : "Halo Truckventure, saya mau tanya soal trip."
  );

  return (
    <footer className="border-t border-[var(--tv-border)]">
      <div className="tv-container py-10 md:py-14">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-[15px] font-medium text-[var(--tv-ink)]">Truckventure</p>
            <p className="mt-1 text-[14px] text-[var(--tv-ink-muted)]">
              {locale === "en" ? "Private 4x4 trips · Bandung" : "Trip 4x4 privat · Bandung"}
            </p>
            <a
              href={wa}
              target="_blank"
              rel="noreferrer"
              className="tv-link mt-3 inline-flex min-h-[44px] items-center text-[14px]"
            >
              WhatsApp
            </a>
          </div>

          <nav aria-label="Footer">
            <ul className="grid grid-cols-2 gap-x-10 text-[14px] text-[var(--tv-ink-muted)] sm:grid-cols-3 md:grid-cols-4">
              {links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-flex min-h-[40px] items-center hover:text-[var(--tv-ink)]">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <p className="tv-num mt-8 text-[12px] text-[var(--tv-ink-faint)]">© {new Date().getFullYear()} Truckventure</p>
      </div>
    </footer>
  );
}
