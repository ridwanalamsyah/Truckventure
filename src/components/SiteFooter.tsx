"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale } from "./LocaleProvider";
import { formatWa, useContact } from "./ContactProvider";
import { buildWaLink } from "@/lib/whatsapp";
import { HighlandScene } from "./footer/HighlandScene";
import { optimized } from "@/lib/media";

export function SiteFooter() {
  const { locale, t } = useLocale();
  const pathname = usePathname();
  const contact = useContact();

  if (pathname === "/links" || pathname.startsWith("/admin")) return null;

  const links = [
    { href: "/paket", label: t.nav.packages },
    { href: "/armada", label: t.nav.fleet },
    { href: "/faq", label: t.nav.faq },
    { href: "/cek-booking", label: t.nav.checkBooking },
    { href: "/voucher", label: t.nav.voucher },
    { href: "/corporate", label: "Corporate" },
  ];

  return (
    <footer className="border-t border-[var(--tv-border)] bg-[var(--tv-canvas)]">
      <HighlandScene
        locale={locale}
        renderContent={() => (
          <div className="tv-container grid grid-cols-2 gap-x-6 gap-y-10 pt-14 md:grid-cols-12 md:gap-10 md:pt-20">
            <div className="col-span-2 md:col-span-5">
              <img
                {...optimized("/brand/logo_e_outro.png", [128, 256])}
                sizes="128px"
                loading="lazy"
                alt="TRUCKVENTURE Overland Bandung"
                className="h-20 w-auto md:h-24"
              />
              <p className="tv-body mt-5 max-w-[38ch] text-[14px]">
                {t.footer.about}
              </p>
              
            </div>

            <FooterCol title={t.footer.explore} items={links} />

            <div className="col-span-2 md:col-span-3">
              <p className="tv-label">{t.footer.contact}</p>
              <ul className="mt-4 space-y-1 text-[14px] text-[var(--tv-ink-muted)]">
                <li>
                  <a
                    href={buildWaLink(
                      contact.wa,
                      locale === "en"
                        ? "Hi Truckventure, I'd like to ask about a 4x4 trip."
                        : "Halo Truckventure, saya mau tanya jadwal trip 4x4.",
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[44px] items-center hover:text-[var(--tv-ink)]"
                  >
                    {t.footer.waChat} · {formatWa(contact.wa)}
                  </a>
                </li>
                <li className="pt-1 leading-relaxed">
                  {contact.mapsUrl ? (
                    <a href={contact.mapsUrl} target="_blank" rel="noreferrer" className="hover:text-[var(--tv-ink)]">
                      {contact.meetingPoint}
                    </a>
                  ) : (
                    contact.meetingPoint
                  )}
                </li>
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
    <div className="col-span-2 md:col-span-4">
      <p className="tv-label">{title}</p>
      <ul className="mt-4 grid grid-cols-2 gap-x-6 text-[14px] text-[var(--tv-ink-muted)]">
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
