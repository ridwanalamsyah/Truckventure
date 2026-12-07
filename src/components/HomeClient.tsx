"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown, Compass, MapPin, ShieldCheck, Users } from "lucide-react";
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
  const [openItinerary, setOpenItinerary] = useState<string | null>(null);

  return (
    <div className="pb-16 md:pb-0">
      {/* 1. HERO EDITORIAL */}
      <section className="topo-surface border-b border-[var(--tv-border)]">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-12 md:py-20">
          <div className="flex flex-col justify-between md:col-span-7">
            <div>
              <p className="font-code text-[11px] uppercase tracking-[0.2em] text-[var(--tv-olive)]">
                {t.hero.kicker}
              </p>
              <h1 className="mt-4 font-editorial text-4xl leading-[1.06] text-[var(--tv-ink)] sm:text-5xl md:text-6xl">
                {t.hero.headline}
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--tv-ink-muted)]">
                {t.hero.sub}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/booking"
                  className="btn-tactile inline-flex items-center gap-2 rounded-sm bg-[var(--tv-ink)] px-6 py-3.5 text-sm font-medium text-[var(--tv-canvas)] hover:bg-[var(--tv-terracotta)]"
                >
                  <span>{t.hero.ctaPrimary}</span>
                  <span className="font-code text-xs opacity-80">· {t.hero.priceHint}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#paket"
                  className="btn-tactile inline-flex items-center rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-surface)] px-5 py-3.5 text-sm font-medium text-[var(--tv-ink)] hover:border-[var(--tv-ink)]"
                >
                  {t.hero.ctaSecondary}
                </a>
              </div>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[var(--tv-border-strong)] pt-5 font-code text-xs text-[var(--tv-olive)]">
              <span className="inline-flex items-center gap-1.5">
                <Compass className="h-3.5 w-3.5 text-[var(--tv-terracotta)]" />
                {t.hero.coords}
              </span>
              <span>PRIVATE 4x4 · MAX 6 PAX/UNIT</span>
              <span>ID / EN</span>
            </div>
          </div>

          {/* Asymmetric Fleet Showcase Frame */}
          <div className="md:col-span-5">
            <div className="relative overflow-hidden rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-surface)] p-5">
              <div className="flex items-center justify-between border-b border-[var(--tv-border)] pb-3">
                <span className="font-code text-[11px] uppercase tracking-[0.18em] text-[var(--tv-olive)]">
                  FIELD RIGS · BANDUNG
                </span>
                <span className="font-code text-[11px] text-[var(--tv-terracotta)]">
                  01 / 02 UNITS
                </span>
              </div>

              <div className="mt-4 space-y-4">
                <div className="rounded-sm bg-[var(--tv-canvas)] p-4">
                  <img
                    src="/media/hilux_overland_cutout.png"
                    alt="White Toyota Hilux Double Cab Overland Bandung"
                    className="mx-auto h-36 w-full object-contain"
                  />
                  <div className="mt-3 flex items-baseline justify-between border-t border-[var(--tv-border)] pt-2.5">
                    <span className="font-editorial text-lg text-[var(--tv-ink)]">
                      White Toyota Hilux Double Cab
                    </span>
                    <span className="font-code text-[11px] text-[var(--tv-olive)]">MAX 6 PAX</span>
                  </div>
                </div>

                <div className="rounded-sm bg-[var(--tv-canvas)] p-4">
                  <img
                    src="/media/jimny_overland_cutout.png"
                    alt="Petrol-Blue Suzuki Jimny Overland Bandung"
                    className="mx-auto h-32 w-full object-contain"
                  />
                  <div className="mt-3 flex items-baseline justify-between border-t border-[var(--tv-border)] pt-2.5">
                    <span className="font-editorial text-lg text-[var(--tv-ink)]">
                      Petrol-Blue Suzuki Jimny
                    </span>
                    <span className="font-code text-[11px] text-[var(--tv-olive)]">MAX 4 PAX</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. KENAPA TRUCKVENTURE (Editorial Numbered Rows — Anti-Slop) */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <p className="font-code text-[11px] uppercase tracking-[0.2em] text-[var(--tv-terracotta)]">
              {t.why.label}
            </p>
            <h2 className="mt-3 font-editorial text-3xl leading-tight text-[var(--tv-ink)] sm:text-4xl">
              {t.why.title}
            </h2>
          </div>

          <div className="divide-y divide-[var(--tv-border)] border-y border-[var(--tv-border)] md:col-span-8">
            {t.why.items.map((item) => (
              <div key={item.code} className="grid gap-3 py-6 sm:grid-cols-12">
                <span className="font-code text-xs text-[var(--tv-terracotta)] sm:col-span-2">
                  /{item.code}
                </span>
                <div className="sm:col-span-10">
                  <h3 className="font-editorial text-2xl text-[var(--tv-ink)]">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--tv-ink-muted)]">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. KATALOG PAKET TRIP */}
      <section id="paket" className="border-y border-[var(--tv-border)] bg-[var(--tv-surface)] py-16 md:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="font-code text-[11px] uppercase tracking-[0.2em] text-[var(--tv-olive)]">
                {t.packagesSection.label}
              </p>
              <h2 className="mt-2 font-editorial text-3xl text-[var(--tv-ink)] sm:text-4xl">
                {t.packagesSection.title}
              </h2>
            </div>
            <p className="max-w-md text-sm text-[var(--tv-ink-muted)]">{t.packagesSection.sub}</p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {packages.map((pkg) => {
              const title = locale === "en" ? pkg.title_en : pkg.title_id;
              const summary = locale === "en" ? pkg.summary_en : pkg.summary_id;
              const inclusions = locale === "en" ? pkg.inclusions_en : pkg.inclusions_id;
              const badge = locale === "en" ? pkg.badge_en : pkg.badge_id;
              const splitEstimate = Math.round(pkg.base_price_weekday / 4);

              return (
                <article
                  key={pkg.id}
                  className="flex flex-col justify-between rounded-sm border border-[var(--tv-border)] bg-[var(--tv-canvas)] p-6 transition-colors hover:border-[var(--tv-ink)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-code text-[11px] uppercase tracking-wider text-[var(--tv-olive)]">
                        {pkg.duration_label} · {t.packagesSection.maxPax} {pkg.max_pax}{" "}
                        {t.packagesSection.paxUnit}
                      </span>
                      {badge && (
                        <span className="rounded-sm bg-[var(--tv-surface-warm)] px-2.5 py-1 font-code text-[11px] text-[var(--tv-terracotta)]">
                          {badge}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3 font-editorial text-3xl text-[var(--tv-ink)]">{title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--tv-ink-muted)]">
                      {summary}
                    </p>

                    <div className="mt-5 grid grid-cols-2 gap-3 border-y border-[var(--tv-border)] py-4">
                      <div>
                        <span className="block font-code text-[10px] uppercase tracking-wider text-[var(--tv-olive)]">
                          {t.packagesSection.weekday}
                        </span>
                        <span className="mt-0.5 block font-code text-lg font-semibold text-[var(--tv-ink)]">
                          {formatIDR(pkg.base_price_weekday)}
                        </span>
                      </div>
                      <div className="border-l border-[var(--tv-border)] pl-3">
                        <span className="block font-code text-[10px] uppercase tracking-wider text-[var(--tv-olive)]">
                          {t.packagesSection.weekend}
                        </span>
                        <span className="mt-0.5 block font-code text-lg font-semibold text-[var(--tv-terracotta)]">
                          {formatIDR(pkg.base_price_weekend)}
                        </span>
                      </div>
                    </div>

                    <ul className="mt-4 space-y-2 text-sm text-[var(--tv-ink)]">
                      {inclusions.map((inc, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--tv-olive)]" />
                          <span>{inc}</span>
                        </li>
                      ))}
                    </ul>

                    {pkg.itinerary_json.length > 0 && (
                      <div className="mt-4 border-t border-[var(--tv-border)] pt-3">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenItinerary(openItinerary === pkg.id ? null : pkg.id)
                          }
                          className="inline-flex items-center gap-1 font-code text-xs text-[var(--tv-olive)] hover:text-[var(--tv-ink)]"
                        >
                          <span>
                            {openItinerary === pkg.id
                              ? locale === "en"
                                ? "Hide Itinerary"
                                : "Tutup Itinerary"
                              : locale === "en"
                              ? "View Itinerary"
                              : "Lihat Itinerary"}
                          </span>
                          <ChevronDown
                            className={`h-3.5 w-3.5 transition-transform ${
                              openItinerary === pkg.id ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                        {openItinerary === pkg.id && (
                          <ol className="mt-3 space-y-2 rounded-sm bg-[var(--tv-surface)] p-3 text-xs">
                            {pkg.itinerary_json.map((it, idx) => (
                              <li key={idx} className="flex gap-2.5">
                                <span className="shrink-0 font-code text-[var(--tv-terracotta)]">
                                  {it.time}
                                </span>
                                <div>
                                  <p className="font-medium text-[var(--tv-ink)]">
                                    {locale === "en" ? it.title_en : it.title_id}
                                    {it.elevation ? ` · ${it.elevation}` : ""}
                                  </p>
                                  <p className="text-[var(--tv-ink-muted)]">
                                    {locale === "en" ? it.detail_en : it.detail_id}
                                  </p>
                                </div>
                              </li>
                            ))}
                          </ol>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-3 border-t border-[var(--tv-border)] pt-4">
                    <span className="font-code text-xs text-[var(--tv-olive)]">
                      ≈ {formatIDR(splitEstimate)} / {locale === "en" ? "pax (4 guests)" : "org (isi 4)"}
                    </span>
                    <Link
                      href={`/booking?pkg=${pkg.slug}`}
                      className="btn-tactile inline-flex items-center gap-1.5 rounded-sm bg-[var(--tv-ink)] px-4 py-2.5 text-xs font-medium text-[var(--tv-canvas)] hover:bg-[var(--tv-terracotta)]"
                    >
                      <span>{t.packagesSection.chooseBtn}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-3 rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface-warm)] px-6 py-4 sm:flex-row sm:items-center">
            <p className="text-sm text-[var(--tv-ink)]">{t.packagesSection.customNote}</p>
            <Link
              href="/corporate"
              className="font-code text-xs font-medium uppercase tracking-wider text-[var(--tv-terracotta)] underline underline-offset-4 hover:text-[var(--tv-ink)]"
            >
              {t.packagesSection.customLink} →
            </Link>
          </div>
        </div>
      </section>

      {/* 4. PETA ALUR & ELEVASI RINGKAS */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
        <p className="font-code text-[11px] uppercase tracking-[0.2em] text-[var(--tv-olive)]">
          {t.elevation.label}
        </p>
        <h2 className="mt-2 font-editorial text-3xl text-[var(--tv-ink)] sm:text-4xl">
          {t.elevation.title}
        </h2>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {t.elevation.stops.map((stop, idx) => (
            <div
              key={stop.step}
              className="relative flex flex-col justify-between rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-5"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-code text-xs text-[var(--tv-terracotta)]">
                    STAGE {stop.step}
                  </span>
                  <span className="rounded-sm bg-[var(--tv-surface-warm)] px-2 py-0.5 font-code text-[11px] text-[var(--tv-ink)]">
                    {stop.elev}
                  </span>
                </div>
                <h3 className="mt-4 font-editorial text-2xl text-[var(--tv-ink)]">{stop.name}</h3>
                <p className="mt-2 text-sm text-[var(--tv-ink-muted)]">{stop.note}</p>
              </div>
              <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--tv-surface-warm)]">
                <div
                  className="h-full bg-[var(--tv-olive)]"
                  style={{ width: `${(idx + 1) * 25}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. ARMADA & KRU */}
      <section className="border-y border-[var(--tv-border)] bg-[var(--tv-surface-warm)] py-16 md:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="font-code text-[11px] uppercase tracking-[0.2em] text-[var(--tv-olive)]">
            {t.fleet.label}
          </p>
          <h2 className="mt-2 font-editorial text-3xl text-[var(--tv-ink)] sm:text-4xl">
            {t.fleet.title}
          </h2>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {vehicles.map((v) => (
              <div
                key={v.id}
                className="rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-surface)] p-6"
              >
                <div className="flex items-center justify-between font-code text-xs text-[var(--tv-olive)]">
                  <span>{v.plate_number}</span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" /> MAX {v.capacity} PAX
                  </span>
                </div>
                <div className="my-5 rounded-sm bg-[var(--tv-canvas)] p-6">
                  <img
                    src={v.image_url}
                    alt={v.name}
                    className="mx-auto h-40 w-full object-contain"
                  />
                </div>
                <h3 className="font-editorial text-2xl text-[var(--tv-ink)]">{v.name}</h3>
                <p className="mt-1.5 text-sm text-[var(--tv-ink-muted)]">
                  {locale === "en" ? v.tagline_en : v.tagline_id}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {v.specs.map((spec) => (
                    <span
                      key={spec}
                      className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-canvas)] px-2.5 py-1 font-code text-[11px] text-[var(--tv-ink)]"
                    >
                      {spec}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-ink)] p-6 text-[var(--tv-canvas)]">
            <div className="flex items-center gap-2 font-code text-xs uppercase tracking-[0.18em] text-[var(--tv-sand)]">
              <ShieldCheck className="h-4 w-4" />
              <span>{t.fleet.safetyTitle}</span>
            </div>
            <ul className="mt-4 grid gap-3 text-sm md:grid-cols-3">
              {t.fleet.safetyItems.map((item, idx) => (
                <li key={idx} className="border-l border-[var(--tv-olive)] pl-3 text-[var(--tv-canvas)]/90">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 6. GALERI LAPANGAN & TESTIMONI ASLI */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
        <p className="font-code text-[11px] uppercase tracking-[0.2em] text-[var(--tv-olive)]">
          {t.gallery.label}
        </p>
        <h2 className="mt-2 font-editorial text-3xl text-[var(--tv-ink)] sm:text-4xl">
          {t.gallery.title}
        </h2>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {reviews.map((rev, idx) => (
            <blockquote
              key={rev.id}
              className="flex flex-col justify-between rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-6"
            >
              <div>
                <div className="flex items-center justify-between font-code text-[11px] text-[var(--tv-olive)]">
                  <span>REV-{String(idx + 1).padStart(2, "0")}</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-[var(--tv-terracotta)]" />
                    {"★".repeat(rev.rating)} · {rev.author_city}
                  </span>
                </div>
                <p className="mt-5 font-editorial text-xl leading-snug text-[var(--tv-ink)]">
                  “{locale === "en" ? rev.quote_en || rev.quote_id : rev.quote_id}”
                </p>
              </div>
              <footer className="mt-6 border-t border-[var(--tv-border)] pt-4">
                <p className="text-sm font-semibold text-[var(--tv-ink)]">{rev.author_name}</p>
                <p className="font-code text-xs text-[var(--tv-olive)]">{rev.trip_title}</p>
              </footer>
            </blockquote>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--tv-border)] pt-5 font-code text-xs">
          <Link
            href="/field-notes"
            className="text-[var(--tv-olive)] underline underline-offset-4 hover:text-[var(--tv-ink)]"
          >
            {locale === "en" ? "Read Field Notes & Bandung Trail Guides →" : "Baca Field Notes & Panduan Jalur Bandung →"}
          </Link>
          <Link
            href="/voucher"
            className="text-[var(--tv-terracotta)] underline underline-offset-4 hover:text-[var(--tv-ink)]"
          >
            {locale === "en" ? "Send a Digital Gift Voucher →" : "Kirim Digital Gift Voucher →"}
          </Link>
        </div>
      </section>

      {/* 7. FAQ & CHECKLIST "CUKUP BAWA APA AJA?" */}
      <section className="border-t border-[var(--tv-border)] bg-[var(--tv-surface)] py-16 md:py-24">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="font-code text-[11px] uppercase tracking-[0.2em] text-[var(--tv-terracotta)]">
              {t.faq.label}
            </p>
            <h2 className="mt-2 font-editorial text-3xl text-[var(--tv-ink)] sm:text-4xl">
              {t.faq.title}
            </h2>

            <div className="mt-6 rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] p-6">
              <p className="font-code text-xs uppercase tracking-wider text-[var(--tv-olive)]">
                {t.faq.checklistTitle}
              </p>
              <ul className="mt-4 space-y-3 text-sm text-[var(--tv-ink)]">
                {t.faq.checklist.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-surface)] font-code text-[10px] text-[var(--tv-terracotta)]">
                      {idx + 1}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="divide-y divide-[var(--tv-border)] border-y border-[var(--tv-border)] md:col-span-7">
            {t.faq.items.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className="py-5">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left"
                    aria-expanded={isOpen}
                  >
                    <span className="font-editorial text-2xl text-[var(--tv-ink)]">{item.q}</span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[var(--tv-olive)] transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-3 pr-8 text-sm leading-relaxed text-[var(--tv-ink-muted)]">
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
