"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useLocale } from "./LocaleProvider";
import { StickyMobileBar } from "./StickyMobileBar";
import { formatIDR } from "@/lib/i18n";
import type { Package, Review, Vehicle } from "@/lib/types";

export function HomeClient({
  packages,
  vehicles,
  reviews,
}: {
  packages: Package[];
  vehicles: Vehicle[];
  reviews: Review[];
}) {
  const { locale, t } = useLocale();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [openDetails, setOpenDetails] = useState<string | null>(null);

  return (
    <div className="pb-20 md:pb-0">
      {/* 1. HERO — Open, calm, zero nested boxes */}
      <section className="mx-auto max-w-5xl px-6 pb-20 pt-16 md:pb-28 md:pt-24">
        <p className="text-xs text-[var(--tv-ink-muted)]">
          Overland Bandung · Private 4x4 &amp; Camping
        </p>
        <h1 className="mt-4 max-w-3xl text-3xl font-medium leading-[1.14] tracking-[-0.03em] text-[var(--tv-ink)] sm:text-5xl">
          {t.hero.headline}
        </h1>
        <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-[var(--tv-ink-muted)]">
          {t.hero.sub}
        </p>

        <div className="mt-9 flex flex-wrap items-center gap-5">
          <Link
            href="/booking"
            className="btn-tactile inline-flex items-center rounded-full bg-[var(--tv-ink)] px-6 py-3 text-sm font-medium text-[var(--tv-canvas)] hover:opacity-85"
          >
            {t.hero.ctaPrimary}
          </Link>
          <a
            href="#paket"
            className="text-sm font-medium text-[var(--tv-ink)] underline decoration-[var(--tv-border-strong)] underline-offset-8 hover:decoration-[var(--tv-ink)]"
          >
            {t.hero.ctaSecondary}
          </a>
          <span className="font-code text-xs text-[var(--tv-ink-muted)]">
            {t.hero.priceHint} / unit
          </span>
        </div>

        {/* Official Fleet Stage — Pure Alabaster canvas, real livery */}
        <div className="mt-20 grid items-end gap-12 border-t border-[var(--tv-border)] pt-14 md:grid-cols-12">
          <div className="md:col-span-7">
            <img
              src="/media/hilux_official.png"
              alt="White Toyota Hilux Double Cab — Official Truckventure Livery"
              className="h-52 w-full object-contain sm:h-64"
            />
            <div className="mt-4 flex items-baseline justify-between text-xs text-[var(--tv-ink-muted)]">
              <span className="font-medium text-[var(--tv-ink)]">
                White Toyota Hilux Double Cab
              </span>
              <span>Kanopi kanvas tan · Maks 6 orang</span>
            </div>
          </div>

          <div className="md:col-span-5">
            <img
              src="/media/jimny_official.png"
              alt="Petrol-Blue Suzuki Jimny — Official Truckventure Livery"
              className="h-44 w-full object-contain sm:h-52"
            />
            <div className="mt-4 flex items-baseline justify-between text-xs text-[var(--tv-ink-muted)]">
              <span className="font-medium text-[var(--tv-ink)]">Petrol-Blue Suzuki Jimny</span>
              <span>4WD · Maks 4 orang</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. KENAPA TRUCKVENTURE — Quiet 3-column open editorial text */}
      <section className="border-t border-[var(--tv-border)] py-24 md:py-28">
        <div className="mx-auto max-w-5xl px-6">
          <h2 className="max-w-lg text-2xl font-medium tracking-[-0.025em] text-[var(--tv-ink)] sm:text-3xl">
            {t.why.title}
          </h2>

          <div className="mt-14 grid gap-12 md:grid-cols-3">
            {t.why.items.map((item) => (
              <div key={item.code}>
                <h3 className="text-base font-medium text-[var(--tv-ink)]">{item.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-[var(--tv-ink-muted)]">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. KATALOG PAKET TRIP — Minimalist hairline list (zero boxy cards) */}
      <section id="paket" className="border-t border-[var(--tv-border)] bg-[var(--tv-surface)] py-24 md:py-32">
        <div className="mx-auto max-w-5xl px-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <h2 className="text-2xl font-medium tracking-[-0.025em] text-[var(--tv-ink)] sm:text-3xl">
              {t.packagesSection.title}
            </h2>
            <p className="max-w-sm text-sm text-[var(--tv-ink-muted)]">{t.packagesSection.sub}</p>
          </div>

          <div className="mt-14 divide-y divide-[var(--tv-border)] border-y border-[var(--tv-border)]">
            {packages.map((pkg) => {
              const title = locale === "en" ? pkg.title_en : pkg.title_id;
              const summary = locale === "en" ? pkg.summary_en : pkg.summary_id;
              const inclusions = locale === "en" ? pkg.inclusions_en : pkg.inclusions_id;
              const isExpanded = openDetails === pkg.id;

              return (
                <article key={pkg.id} className="py-10">
                  <div className="grid items-start gap-8 md:grid-cols-12">
                    <div className="md:col-span-6">
                      <div className="flex items-baseline gap-3">
                        <h3 className="text-xl font-medium tracking-[-0.02em] text-[var(--tv-ink)]">
                          {title}
                        </h3>
                        <span className="text-xs text-[var(--tv-ink-muted)]">
                          {pkg.duration_label} · Maks {pkg.max_pax} org
                        </span>
                      </div>
                      <p className="mt-2.5 text-sm leading-relaxed text-[var(--tv-ink-muted)]">
                        {summary}
                      </p>

                      <button
                        type="button"
                        onClick={() => setOpenDetails(isExpanded ? null : pkg.id)}
                        className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--tv-ink-muted)] hover:text-[var(--tv-ink)]"
                      >
                        <span>
                          {isExpanded
                            ? locale === "en"
                              ? "Hide inclusions & itinerary"
                              : "Tutup fasilitas & itinerary"
                            : locale === "en"
                            ? "View inclusions & itinerary"
                            : "Lihat fasilitas & itinerary"}
                        </span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform ${
                            isExpanded ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                    </div>

                    <div className="flex gap-8 md:col-span-4 md:justify-end">
                      <div>
                        <span className="block text-[11px] text-[var(--tv-ink-muted)]">
                          {t.packagesSection.weekday}
                        </span>
                        <span className="mt-1 block font-code text-base font-medium text-[var(--tv-ink)]">
                          {formatIDR(pkg.base_price_weekday)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[11px] text-[var(--tv-ink-muted)]">Weekend</span>
                        <span className="mt-1 block font-code text-base font-medium text-[var(--tv-ink)]">
                          {formatIDR(pkg.base_price_weekend)}
                        </span>
                      </div>
                    </div>

                    <div className="md:col-span-2 md:text-right">
                      <Link
                        href={`/booking?pkg=${pkg.slug}`}
                        className="btn-tactile inline-flex rounded-full border border-[var(--tv-ink)] px-5 py-2 text-xs font-medium text-[var(--tv-ink)] hover:bg-[var(--tv-ink)] hover:text-[var(--tv-canvas)]"
                      >
                        {locale === "en" ? "Select" : "Pilih"}
                      </Link>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-8 grid gap-8 border-t border-[var(--tv-border)] pt-6 text-sm md:grid-cols-2">
                      <div>
                        <p className="text-xs font-medium text-[var(--tv-ink)]">
                          {locale === "en" ? "Included" : "Sudah termasuk"}
                        </p>
                        <ul className="mt-3 space-y-2 text-xs text-[var(--tv-ink-muted)]">
                          {inclusions.map((inc, idx) => (
                            <li key={idx}>— {inc}</li>
                          ))}
                        </ul>
                      </div>
                      {pkg.itinerary_json.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-[var(--tv-ink)]">Itinerary</p>
                          <ol className="mt-3 space-y-2.5 text-xs">
                            {pkg.itinerary_json.map((it, idx) => (
                              <li key={idx} className="flex gap-3">
                                <span className="w-24 shrink-0 font-code text-[var(--tv-ink-muted)]">
                                  {it.time}
                                </span>
                                <span className="text-[var(--tv-ink)]">
                                  {locale === "en" ? it.title_en : it.title_id}
                                </span>
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 text-sm text-[var(--tv-ink-muted)]">
            <span>{t.packagesSection.customNote}</span>
            <Link
              href="/corporate"
              className="font-medium text-[var(--tv-ink)] underline underline-offset-4"
            >
              {t.packagesSection.customLink}
            </Link>
          </div>
        </div>
      </section>

      {/* 4. ALUR & ELEVASI — Clean horizontal line, no cards or fake bars */}
      <section className="border-t border-[var(--tv-border)] py-24 md:py-28">
        <div className="mx-auto max-w-5xl px-6">
          <h2 className="text-2xl font-medium tracking-[-0.025em] text-[var(--tv-ink)] sm:text-3xl">
            {t.elevation.title}
          </h2>

          <div className="mt-14 grid gap-10 sm:grid-cols-2 md:grid-cols-4">
            {t.elevation.stops.map((stop) => (
              <div key={stop.step} className="border-t border-[var(--tv-border-strong)] pt-5">
                <span className="font-code text-xs text-[var(--tv-terracotta)]">{stop.elev}</span>
                <h3 className="mt-2 text-base font-medium text-[var(--tv-ink)]">{stop.name}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--tv-ink-muted)]">
                  {stop.note}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. ARMADA & SAFETY — Spacious official vehicle profiles without heavy boxes */}
      <section className="border-t border-[var(--tv-border)] bg-[var(--tv-surface)] py-24 md:py-32">
        <div className="mx-auto max-w-5xl px-6">
          <h2 className="text-2xl font-medium tracking-[-0.025em] text-[var(--tv-ink)] sm:text-3xl">
            {t.fleet.title}
          </h2>

          <div className="mt-16 grid gap-16 md:grid-cols-2">
            {vehicles.map((v) => {
              const imgSrc = v.id.includes("jimny")
                ? "/media/jimny_official.png"
                : "/media/hilux_official.png";
              return (
                <div key={v.id}>
                  <div className="flex h-52 items-center justify-center sm:h-60">
                    <img src={imgSrc} alt={v.name} className="max-h-full w-full object-contain" />
                  </div>
                  <div className="mt-6 border-t border-[var(--tv-border)] pt-5">
                    <div className="flex items-baseline justify-between">
                      <h3 className="text-lg font-medium text-[var(--tv-ink)]">{v.name}</h3>
                      <span className="font-code text-xs text-[var(--tv-ink-muted)]">
                        Maks {v.capacity} pax
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--tv-ink-muted)]">
                      {locale === "en" ? v.tagline_en : v.tagline_id}
                    </p>
                    <p className="mt-3 text-xs text-[var(--tv-olive)]">{v.specs.join(" · ")}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-20 border-t border-[var(--tv-border)] pt-10">
            <p className="text-xs font-medium text-[var(--tv-ink)]">{t.fleet.safetyTitle}</p>
            <div className="mt-4 grid gap-6 text-sm text-[var(--tv-ink-muted)] md:grid-cols-3">
              {t.fleet.safetyItems.map((item, idx) => (
                <p key={idx}>{item}</p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. CERITA TAMU — Open quotes without card borders or codes */}
      {reviews.length > 0 && (
        <section className="border-t border-[var(--tv-border)] py-24 md:py-28">
          <div className="mx-auto max-w-5xl px-6">
            <h2 className="text-2xl font-medium tracking-[-0.025em] text-[var(--tv-ink)] sm:text-3xl">
              {t.gallery.title}
            </h2>

            <div className="mt-14 grid gap-12 md:grid-cols-3">
              {reviews.slice(0, 3).map((rev) => (
                <blockquote key={rev.id} className="flex flex-col justify-between">
                  <p className="text-[15px] leading-relaxed text-[var(--tv-ink)]">
                    “{locale === "en" ? rev.quote_en || rev.quote_id : rev.quote_id}”
                  </p>
                  <footer className="mt-6 text-xs text-[var(--tv-ink-muted)]">
                    <span className="font-medium text-[var(--tv-ink)]">{rev.author_name}</span> ·{" "}
                    {rev.author_city}
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. FAQ & CHECKLIST BAWAAN */}
      <section className="border-t border-[var(--tv-border)] bg-[var(--tv-surface)] py-24 md:py-32">
        <div className="mx-auto grid max-w-5xl gap-16 px-6 md:grid-cols-12">
          <div className="md:col-span-5">
            <h2 className="text-2xl font-medium tracking-[-0.025em] text-[var(--tv-ink)] sm:text-3xl">
              {t.faq.title}
            </h2>
            <p className="mt-6 text-xs font-medium text-[var(--tv-ink)]">
              {t.faq.checklistTitle}
            </p>
            <ul className="mt-4 space-y-3 text-sm text-[var(--tv-ink-muted)]">
              {t.faq.checklist.map((item, idx) => (
                <li key={idx}>— {item}</li>
              ))}
            </ul>
          </div>

          <div className="divide-y divide-[var(--tv-border)] border-y border-[var(--tv-border)] md:col-span-7">
            {t.faq.items.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className="py-6">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-6 text-left"
                    aria-expanded={isOpen}
                  >
                    <span className="text-base font-medium text-[var(--tv-ink)]">{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[var(--tv-ink-muted)] transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-3 pr-6 text-sm leading-relaxed text-[var(--tv-ink-muted)]">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <StickyMobileBar />
    </div>
  );
}
