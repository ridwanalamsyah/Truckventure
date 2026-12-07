"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";

export default function LinksPage() {
  const { locale, setLocale, t } = useLocale();

  const links = [
    { href: "/booking", label: t.links.primaryCta, primary: true },
    { href: "/cek-booking", label: t.links.checkCta, primary: false },
    { href: "/voucher", label: "Digital Gift Voucher", primary: false },
    { href: "/corporate", label: t.links.corpCta, primary: false },
    { href: "/", label: t.links.homeCta, primary: false },
  ];

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--tv-canvas)] px-6 py-16">
      <div className="w-full max-w-sm">
        <div className="flex justify-end text-xs text-[var(--tv-ink-muted)]">
          <button
            type="button"
            onClick={() => setLocale("id")}
            className={locale === "id" ? "font-semibold text-[var(--tv-ink)]" : ""}
          >
            ID
          </button>
          <span className="mx-1.5">/</span>
          <button
            type="button"
            onClick={() => setLocale("en")}
            className={locale === "en" ? "font-semibold text-[var(--tv-ink)]" : ""}
          >
            EN
          </button>
        </div>

        <div className="mt-4 flex flex-col items-center text-center">
          <img
            src="/brand/logo_e_outro.png"
            alt="TRUCKVENTURE Overland Bandung"
            className="h-20 w-auto object-contain"
          />
          <p className="mt-4 text-xs text-[var(--tv-ink-muted)]">{t.links.subtitle}</p>
        </div>

        <div className="mt-10 space-y-3">
          {links.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`btn-tactile flex items-center justify-between rounded-full px-6 py-3.5 text-sm font-medium ${
                item.primary
                  ? "bg-[var(--tv-ink)] text-[var(--tv-canvas)] hover:opacity-85"
                  : "border border-[var(--tv-border)] bg-[var(--tv-surface)] text-[var(--tv-ink)] hover:border-[var(--tv-ink)]"
              }`}
            >
              <span>{item.label}</span>
              <ArrowUpRight className="h-4 w-4 shrink-0 opacity-70" />
            </Link>
          ))}

          <a
            href="https://wa.me/6281220001100?text=Halo%20Admin%20Truckventure%2C%20saya%20mau%20tanya%20jadwal%20trip%204x4%20Bandung."
            target="_blank"
            rel="noreferrer"
            className="btn-tactile flex items-center justify-between rounded-full border border-[var(--tv-border)] px-6 py-3.5 text-sm font-medium text-[var(--tv-ink-muted)] hover:border-[var(--tv-ink)] hover:text-[var(--tv-ink)]"
          >
            <span>{t.links.waCta}</span>
            <ArrowUpRight className="h-4 w-4 shrink-0 opacity-70" />
          </a>
        </div>
      </div>
    </div>
  );
}
