"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, Calendar, FileCheck2, Globe, MessageCircle, Users } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";

export default function LinksPage() {
  const { locale, setLocale, t } = useLocale();

  const links = [
    {
      href: "/booking",
      label: t.links.primaryCta,
      sub: "Mulai Rp 400K · Kalender Hilux & Jimny Real-Time",
      icon: Calendar,
      primary: true,
    },
    {
      href: "/cek-booking",
      label: t.links.checkCta,
      sub: "Download Invoice & E-Ticket PDF",
      icon: FileCheck2,
      primary: false,
    },
    {
      href: "/corporate",
      label: t.links.corpCta,
      sub: "Outing Kantor & Komunitas (> 6 orang)",
      icon: Users,
      primary: false,
    },
    {
      href: "/",
      label: t.links.homeCta,
      sub: "Itinerary, Armada & FAQ",
      icon: Globe,
      primary: false,
    },
  ];

  return (
    <div className="topo-surface flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] p-6 sm:p-8">
        <div className="flex items-center justify-between">
          <span className="font-code text-[10px] uppercase tracking-[0.18em] text-[var(--tv-olive)]">
            6°55&apos;S · 107°36&apos;E
          </span>
          <div className="inline-flex rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-surface)] p-0.5 font-code text-[11px]">
            <button
              type="button"
              onClick={() => setLocale("id")}
              className={`px-2 py-0.5 ${locale === "id" ? "bg-[var(--tv-ink)] text-white" : ""}`}
            >
              ID
            </button>
            <button
              type="button"
              onClick={() => setLocale("en")}
              className={`px-2 py-0.5 ${locale === "en" ? "bg-[var(--tv-ink)] text-white" : ""}`}
            >
              EN
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-col items-center text-center">
          <img
            src="/brand/logo_e_outro.png"
            alt="TRUCKVENTURE Logo"
            className="h-16 w-16 object-contain"
          />
          <h1 className="mt-3 font-editorial text-3xl text-[var(--tv-ink)]">TRUCKVENTURE</h1>
          <p className="mt-1 font-code text-[11px] uppercase tracking-[0.15em] text-[var(--tv-olive)]">
            {t.links.subtitle}
          </p>
        </div>

        <div className="mt-7 space-y-3">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`btn-tactile flex items-center justify-between rounded-sm border px-4 py-3.5 ${
                  item.primary
                    ? "border-[var(--tv-ink)] bg-[var(--tv-ink)] text-[var(--tv-canvas)] hover:bg-[var(--tv-terracotta)] hover:border-[var(--tv-terracotta)]"
                    : "border-[var(--tv-border-strong)] bg-[var(--tv-surface)] text-[var(--tv-ink)] hover:border-[var(--tv-ink)]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <div>
                    <p className="text-sm font-medium">{item.label}</p>
                    <p
                      className={`text-[11px] ${
                        item.primary ? "text-[var(--tv-canvas)]/75" : "text-[var(--tv-ink-muted)]"
                      }`}
                    >
                      {item.sub}
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0" />
              </Link>
            );
          })}

          <a
            href="https://wa.me/6281220001100?text=Halo%20Admin%20Truckventure%2C%20saya%20mau%20tanya%20jadwal%20trip%204x4%20Bandung."
            target="_blank"
            rel="noreferrer"
            className="btn-tactile flex items-center justify-between rounded-sm border border-[var(--tv-olive)] bg-[var(--tv-surface-warm)] px-4 py-3.5 text-[var(--tv-ink)] hover:bg-[var(--tv-olive)] hover:text-white"
          >
            <div className="flex items-center gap-3">
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span className="text-sm font-medium">{t.links.waCta}</span>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0" />
          </a>
        </div>

        <p className="mt-7 text-center font-code text-[11px] text-[var(--tv-olive)]">
          Beyond the Paved.
        </p>
      </div>
    </div>
  );
}
