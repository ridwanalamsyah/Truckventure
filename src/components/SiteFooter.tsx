"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale } from "./LocaleProvider";
import { PUBLIC_WA_NUMBER } from "@/lib/media";
import { buildWaLink } from "@/lib/whatsapp";
import { HighlandScene } from "./footer/HighlandScene";

export function SiteFooter() {
  const { locale, t } = useLocale();
  const pathname = usePathname();

  if (pathname === "/links" || pathname.startsWith("/admin")) return null;

  const explore = [
    { href: "/paket", label: t.nav.packages },
    { href: "/armada", label: t.nav.fleet },
    { href: "/faq", label: t.nav.faq },
    { href: "/booking", label: t.nav.booking },
    { href: "/cek-booking", label: t.nav.checkBooking },
  ];
  const more = [
    { href: "/field-notes", label: t.nav.journal },
    { href: "/voucher", label: t.nav.voucher },
    { href: "/corporate", label: "Corporate & Gathering" },
    { href: "/review", label: t.nav.review },
    { href: "/links", label: "Links" },
  ];

  return (
    <footer className="border-t border-[var(--tv-border)] bg-[var(--tv-canvas)]">
      <HighlandScene
        locale={locale}
        renderContent={() => (
          <div className="tv-container grid grid-cols-2 gap-x-6 gap-y-10 pt-14 md:grid-cols-12 md:gap-10 md:pt-20">
            <div className="col-span-2 md:col-span-5">
              <img
                src="/brand/logo_e_outro.png"
                alt="TRUCKVENTURE Overland Bandung"
                width={600}
                height={562}
                className="h-20 w-auto md:h-24"
              />
              <p className="tv-body mt-5 max-w-[38ch] text-[14px]">
                {t.footer.about}
              </p>
              
            </div>

            <FooterCol title={t.footer.explore} items={explore} />
            <FooterCol title={t.footer.more} items={more} />

            <div className="col-span-2 md:col-span-3">
              <p className="tv-label">{t.footer.contact}</p>
              <ul className="mt-4 space-y-1 text-[14px] text-[var(--tv-ink-muted)]">
                <li>
                  <a
                    href={buildWaLink(
                      PUBLIC_WA_NUMBER,
                      locale === "en"
                        ? "Hi Truckventure, I'd like to ask about a 4x4 trip."
                        : "Halo Truckventure, saya mau tanya jadwal trip 4x4.",
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[44px] items-center hover:text-[var(--tv-ink)]"
                  >
                    {t.footer.waChat} · +62 812 2000 1100
                  </a>
                </li>
                <li className="pt-1 leading-relaxed">Dago Giri, Bandung</li>
                <li className="tv-num">6°55′S · 107°36′E</li>
              </ul>
            </div>
          </div>
        )}
      />

      <div className="bg-[var(--tv-ink)] text-[var(--tv-canvas)]">
        <div className="tv-container flex flex-col gap-2 py-6 text-[13px] sm:flex-row sm:items-center sm:justify-between">
          <span className="tv-num opacity-80">
            © {new Date().getFullYear()} {t.footer.rights}
          </span>
          <span className="flex items-center gap-3 opacity-80">
            <span>Beyond the Paved.</span>
            <span className="tv-num hidden sm:inline">
              {locale === "en" ? "768 → 1,425 m asl" : "768 → 1.425 mdpl"}
            </span>
          </span>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({
  title,
  items,
}: {
  title: string;
  items: { href: string; label: string }[];
}) {
  return (
    <div className="md:col-span-2">
      <p className="tv-label">{title}</p>
      <ul className="mt-4 space-y-1 text-[14px] text-[var(--tv-ink-muted)]">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="inline-flex min-h-[44px] items-center hover:text-[var(--tv-ink)]"
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
