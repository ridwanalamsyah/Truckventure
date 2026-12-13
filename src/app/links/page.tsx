"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import { LocaleSwitch } from "@/components/SiteHeader";
import { FLEET_IMAGES, optimized } from "@/lib/media";
import { useContact } from "@/components/ContactProvider";
import { buildWaLink } from "@/lib/whatsapp";

export default function LinksPage() {
  const { locale, t } = useLocale();
  const { wa } = useContact();
  const en = locale === "en";

  const links = [
    { href: "/booking", label: t.links.primaryCta, sub: en ? "Live Hilux & Jimny calendar" : "Kalender Hilux & Jimny real-time" },
    { href: "/paket", label: en ? "Trips & prices" : "Paket & harga", sub: en ? "From IDR 400K per guest" : "Mulai Rp 400K per orang" },
    { href: "/cek-booking", label: t.links.checkCta },
    { href: "/voucher", label: "Gift Voucher" },
    { href: "/corporate", label: t.links.corpCta },
    { href: "/field-notes", label: t.nav.journal },
  ];

  return (
    <div className="min-h-[100svh] bg-[var(--tv-canvas)]">
      <div className="mx-auto flex min-h-[100svh] w-full max-w-[26rem] flex-col px-5 pb-[max(32px,env(safe-area-inset-bottom))] pt-5">
        <div className="flex justify-end">
          <LocaleSwitch />
        </div>

        <header className="mt-6 flex flex-col items-center text-center">
          <h1 className="sr-only">Truckventure Overland Bandung</h1>
          <img
            {...optimized("/brand/logo_e_outro.png", [256, 384])}
            sizes="160px"
            alt="TRUCKVENTURE Overland Bandung"
            className="h-32 w-auto"
          />
          <p className="mt-5 max-w-[28ch] text-[14px] leading-relaxed text-[var(--tv-ink-muted)]">{t.links.subtitle}</p>
        </header>

        <div className="mt-8 flex items-end justify-center gap-1 rounded-[var(--tv-radius)] bg-[var(--tv-surface-warm)] px-4 pb-3 pt-6">
          <img {...optimized(FLEET_IMAGES.hilux, [256, 384, 640])} sizes="56vw" alt="Hilux" className="w-[56%] mix-blend-multiply" />
          <img {...optimized(FLEET_IMAGES.jimny, [256, 384, 640])} sizes="42vw" alt="Jimny" className="w-[42%] mix-blend-multiply" />
        </div>

        <nav className="mt-6 space-y-3">
          {links.map((item, i) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-[60px] items-center justify-between gap-4 rounded-[var(--tv-radius)] px-5 py-3 transition-colors ${
                i === 0
                  ? "bg-[var(--tv-ink)] text-[var(--tv-canvas)] hover:bg-[#2a302d]"
                  : "bg-[var(--tv-surface)] text-[var(--tv-ink)] ring-1 ring-[var(--tv-border)] hover:ring-[var(--tv-ink)]"
              }`}
            >
              <span className="min-w-0">
                <span className="block text-[15px] font-medium leading-snug">{item.label}</span>
                {item.sub && (
                  <span className={`block text-[12px] ${i === 0 ? "text-[var(--tv-canvas)]/70" : "text-[var(--tv-ink-muted)]"}`}>
                    {item.sub}
                  </span>
                )}
              </span>
              <ArrowUpRight className="h-4 w-4 shrink-0 opacity-60" />
            </Link>
          ))}
          <a
            href={buildWaLink(
              wa,
              en ? "Hi Truckventure, I'd like to ask about a 4x4 trip in Bandung." : "Halo Admin Truckventure, saya mau tanya jadwal trip 4x4 Bandung."
            )}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-[60px] items-center justify-between gap-4 rounded-[var(--tv-radius)] px-5 text-[15px] font-medium text-[var(--tv-ink)] ring-1 ring-[var(--tv-border-strong)] ring-inset transition-colors hover:ring-[var(--tv-ink)]"
          >
            {t.links.waCta}
            <ArrowUpRight className="h-4 w-4 shrink-0 opacity-60" />
          </a>
        </nav>

        <p className="mt-auto pt-12 text-center text-[12px] text-[var(--tv-ink-faint)]">
          Dago Giri, Bandung · Beyond the Paved.
        </p>
      </div>
    </div>
  );
}
