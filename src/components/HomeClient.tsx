"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { useLocale } from "./LocaleProvider";
import { StickyMobileBar } from "./StickyMobileBar";
import { Contours } from "./home/Contours";
import { ElevationProfile } from "./home/ElevationProfile";
import { PackageCatalog } from "./home/PackageCatalog";
import { fmt } from "@/lib/i18n";
import { FLEET_IMAGES, GALLERY, HERO_MEDIA, PUBLIC_WA_NUMBER, fleetImageFor } from "@/lib/media";
import { buildWaLink } from "@/lib/whatsapp";
import type { Package, Review, Vehicle } from "@/lib/types";

function SectionHead({
  eyebrow,
  title,
  sub,
  aside,
}: {
  eyebrow: string;
  title: string;
  sub?: string;
  aside?: React.ReactNode;
}) {
  return (
    <div className="grid gap-6 md:grid-cols-12 md:items-end md:gap-8">
      <div className="md:col-span-7">
        <p className="tv-eyebrow">{eyebrow}</p>
        <h2 className="tv-h2 mt-5 text-[var(--tv-ink)]">{title}</h2>
      </div>
      {(sub || aside) && (
        <div className="md:col-span-5 md:pb-1.5">
          {sub && <p className="tv-body text-[15px]">{sub}</p>}
          {aside}
        </div>
      )}
    </div>
  );
}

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
  const [heroRun, setHeroRun] = useState({ hilux: 0, jimny: 0 });
  const replay = (id: "hilux" | "jimny") => setHeroRun((r) => ({ ...r, [id]: r[id] + 1 }));
  const replayLabel = locale === "en" ? "Drive it again" : "Jalankan lagi";

  const [leadReview, ...moreReviews] = reviews;

  return (
    <div>
      {/* ─── 1. HERO ─────────────────────────────────────────── */}
      <section className="pt-10 md:pt-20">
        <div className="tv-container">
          <p className="tv-eyebrow">{t.hero.eyebrow}</p>
          <h1 className="tv-display mt-6 max-w-[17ch] text-[var(--tv-ink)]">{t.hero.headline}</h1>

          <div className="mt-8 grid gap-10 md:mt-10 md:grid-cols-12 md:items-end md:gap-8">
            <p className="tv-lead md:col-span-6">{t.hero.sub}</p>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center md:col-span-6 md:justify-end">
              <Link href="/booking" className="tv-btn tv-btn-primary">
                {t.hero.ctaPrimary}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a href="#paket" className="tv-btn tv-btn-secondary">
                {t.hero.ctaSecondary}
              </a>
            </div>
          </div>
        </div>

        {/* Stage: field footage when available, otherwise the official fleet on a contour plate */}
        <div className="tv-container mt-14 md:mt-20">
          {HERO_MEDIA ? (
            <div className="relative overflow-hidden rounded-[var(--tv-radius)] bg-[var(--tv-surface-warm)]">
              <video
                className="aspect-[4/5] w-full object-cover sm:aspect-[16/9]"
                src={HERO_MEDIA.video}
                poster={HERO_MEDIA.poster}
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                aria-label={locale === "en" ? HERO_MEDIA.alt_en : HERO_MEDIA.alt_id}
              />
            </div>
          ) : (
            <div className="relative overflow-hidden rounded-[var(--tv-radius)] bg-[var(--tv-surface-warm)]">
              <Contours className="absolute inset-0 h-full w-full" />
              <div className="relative grid items-end gap-2 px-5 pb-8 pt-12 sm:grid-cols-12 sm:gap-0 sm:px-10 sm:pb-12 sm:pt-20">
                <figure className="sm:col-span-7">
                  <button type="button" onClick={() => replay("hilux")} aria-label={`Hilux 4×4 — ${replayLabel}`} className="block w-full cursor-pointer">
                    <img
                      key={`h${heroRun.hilux}`}
                      src={FLEET_IMAGES.hilux}
                      alt="White Toyota Hilux Double Cab — Truckventure livery"
                      width={840}
                      height={360}
                      fetchPriority="high"
                      className="tv-drive-in w-full mix-blend-multiply"
                    />
                  </button>
                </figure>
                <figure className="mx-auto w-[78%] sm:col-span-5 sm:-ml-6 sm:w-full">
                  <button type="button" onClick={() => replay("jimny")} aria-label={`Jimny 4×4 — ${replayLabel}`} className="block w-full cursor-pointer">
                    <img
                      key={`j${heroRun.jimny}`}
                      src={FLEET_IMAGES.jimny}
                      alt="Petrol-Blue Suzuki Jimny — Truckventure livery"
                      width={690}
                      height={370}
                      style={heroRun.jimny === 0 ? { animationDelay: "220ms" } : undefined}
                      className="tv-drive-in w-full mix-blend-multiply"
                    />
                  </button>
                </figure>
              </div>
            </div>
          )}

          <dl className="grid grid-cols-1 border-b border-[var(--tv-border)] sm:grid-cols-3">
            {t.hero.facts.map((f, i) => (
              <div
                key={f.k}
                className={`flex items-baseline justify-between gap-4 py-5 sm:block sm:py-6 ${
                  i > 0 ? "border-t border-[var(--tv-border)] sm:border-l sm:border-t-0 sm:pl-6" : ""
                }`}
              >
                <dt className="text-[13px] text-[var(--tv-ink-muted)]">{f.k}</dt>
                <dd className="tv-num text-[15px] font-medium text-[var(--tv-ink)] sm:mt-1.5 sm:text-[17px]">
                  {f.v}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ─── 2. WHY ──────────────────────────────────────────── */}
      <section className="tv-section">
        <div className="tv-container grid gap-12 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-5">
            <p className="tv-eyebrow">{t.why2.eyebrow}</p>
            <h2 className="tv-h2 mt-5 max-w-[16ch] text-[var(--tv-ink)]">{t.why.title}</h2>
          </div>
          <ol className="md:col-span-7">
            {t.why.items.map((item, i) => (
              <li
                key={item.code}
                className={`grid gap-2 py-7 sm:grid-cols-[2.5rem_1fr] sm:gap-6 ${
                  i > 0 ? "border-t border-[var(--tv-border)]" : "pt-0 md:pt-2"
                }`}
              >
                <span className="tv-num text-[13px] text-[var(--tv-terracotta)]">{i + 1}</span>
                <div>
                  <h3 className="tv-h3 text-[var(--tv-ink)]">{item.title}</h3>
                  <p className="tv-body mt-2.5 text-[15px] leading-relaxed">{item.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ─── 3. PACKAGES ─────────────────────────────────────── */}
      <section id="paket" className="tv-section bg-[var(--tv-surface)]">
        <div className="tv-container">
          <SectionHead
            eyebrow={t.packagesSection.eyebrow}
            title={t.packagesSection.title}
            sub={t.packagesSection.sub}
          />
          <div className="mt-14 md:mt-20">
            <PackageCatalog packages={packages} />
          </div>
          <p className="mt-10 flex flex-col gap-2 text-[15px] text-[var(--tv-ink-muted)] sm:flex-row sm:items-center sm:gap-3">
            <span>{t.packagesSection.customNote}</span>
            <Link href="/corporate" className="tv-link inline-flex min-h-[44px] items-center">
              {t.packagesSection.customLink}
            </Link>
          </p>
        </div>
      </section>

      {/* ─── 4. ROUTE & ELEVATION ────────────────────────────── */}
      <section className="tv-section">
        <div className="tv-container">
          <SectionHead
            eyebrow={t.elevation.eyebrow}
            title={t.elevation.title}
            sub={t.elevation.sub}
          />
          <div className="mt-14 md:mt-20">
            <ElevationProfile />
          </div>
        </div>
      </section>

      {/* ─── 5. FLEET & SAFETY ───────────────────────────────── */}
      <section className="tv-section bg-[var(--tv-surface)]">
        <div className="tv-container">
          <SectionHead eyebrow={t.fleet.eyebrow} title={t.fleet.title} />

          <div className="mt-14 grid gap-16 md:mt-20 md:grid-cols-2 md:gap-10">
            {vehicles.map((v) => {
              const specs = v.specs.filter((s) => !/^max/i.test(s));
              return (
                <article key={v.id}>
                  <div className="flex aspect-[16/9] items-end justify-center rounded-[var(--tv-radius)] bg-[var(--tv-canvas)] px-6 pb-6 sm:px-10">
                    <img
                      src={fleetImageFor(v.id)}
                      alt={v.name}
                      loading="lazy"
                      className="max-h-full w-full object-contain object-bottom mix-blend-multiply"
                    />
                  </div>
                  <div className="mt-6 flex items-baseline justify-between gap-4">
                    <h3 className="tv-h3 text-[var(--tv-ink)]">{v.name}</h3>
                    <span className="tv-num shrink-0 text-[13px] text-[var(--tv-ink-muted)]">
                      {fmt(t.fleet.capacity, { n: v.capacity })}
                    </span>
                  </div>
                  <p className="tv-body mt-2 text-[15px]">{locale === "en" ? v.tagline_en : v.tagline_id}</p>
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {specs.map((s) => (
                      <li key={s} className="tv-chip">
                        {s}
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>

          <div className="mt-20 grid gap-8 border-t border-[var(--tv-border)] pt-10 md:mt-28 md:grid-cols-12">
            <h3 className="tv-h3 text-[var(--tv-ink)] md:col-span-4">{t.fleet.safetyTitle}</h3>
            <ul className="md:col-span-8">
              {t.fleet.safetyItems.map((item, i) => (
                <li
                  key={i}
                  className={`flex gap-4 py-4 text-[15px] leading-relaxed text-[var(--tv-ink-muted)] ${
                    i > 0 ? "border-t border-[var(--tv-border)]" : "pt-0"
                  }`}
                >
                  <span className="tv-num w-5 shrink-0 text-[13px] leading-[1.9] text-[var(--tv-ink-faint)]">
                    {i + 1}
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ─── 6. GALLERY & GUEST STORIES ──────────────────────── */}
      {(GALLERY.length > 0 || leadReview) && (
        <section className="tv-section">
          <div className="tv-container">
            <SectionHead
              eyebrow={t.gallery.eyebrow}
              title={t.gallery.title}
              aside={
                <Link href="/review" className="tv-link inline-flex min-h-[44px] items-center text-[15px]">
                  {t.gallery.writeReview}
                </Link>
              }
            />

            {GALLERY.length > 0 && (
              <div className="-mx-5 mt-14 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-12 md:overflow-visible md:px-0">
                {GALLERY.slice(0, 5).map((photo, i) => (
                  <figure
                    key={photo.src}
                    className={`w-[78%] shrink-0 snap-start md:w-auto ${
                      i === 0 ? "md:col-span-7 md:row-span-2" : "md:col-span-5"
                    }`}
                  >
                    <img
                      src={photo.src}
                      width={photo.w}
                      height={photo.h}
                      loading="lazy"
                      alt={locale === "en" ? photo.caption_en : photo.caption_id}
                      className="aspect-[4/5] w-full rounded-[var(--tv-radius)] object-cover md:aspect-auto md:h-full"
                    />
                    <figcaption className="tv-meta mt-3">
                      {locale === "en" ? photo.caption_en : photo.caption_id}
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}

            {leadReview && (
              <div className="mt-14 grid gap-12 md:mt-20 md:grid-cols-12 md:gap-8">
                <blockquote className="md:col-span-7">
                  <p className="text-[22px] leading-[1.45] tracking-[-0.015em] text-[var(--tv-ink)] md:text-[28px]">
                    “{locale === "en" ? leadReview.quote_en || leadReview.quote_id : leadReview.quote_id}”
                  </p>
                  <footer className="tv-meta mt-6">
                    <span className="font-medium text-[var(--tv-ink)]">{leadReview.author_name}</span> ·{" "}
                    {leadReview.author_city}
                    {leadReview.trip_title ? ` · ${leadReview.trip_title}` : ""}
                  </footer>
                </blockquote>
                {moreReviews.length > 0 && (
                  <div className="md:col-span-5">
                    {moreReviews.slice(0, 2).map((rev, i) => (
                      <blockquote
                        key={rev.id}
                        className={`py-6 ${i > 0 ? "border-t border-[var(--tv-border)]" : "border-t border-[var(--tv-border)] md:border-t-0 md:pt-1"}`}
                      >
                        <p className="text-[15px] leading-relaxed text-[var(--tv-ink)]">
                          “{locale === "en" ? rev.quote_en || rev.quote_id : rev.quote_id}”
                        </p>
                        <footer className="tv-meta mt-3">
                          <span className="font-medium text-[var(--tv-ink)]">{rev.author_name}</span> ·{" "}
                          {rev.author_city}
                        </footer>
                      </blockquote>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ─── 7. FAQ & CHECKLIST ──────────────────────────────── */}
      <section className="tv-section bg-[var(--tv-surface)]">
        <div className="tv-container grid gap-14 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-5">
            <p className="tv-eyebrow">{t.faq.eyebrow}</p>
            <h2 className="tv-h2 mt-5 text-[var(--tv-ink)]">{t.faq.title}</h2>

            <div className="mt-10 rounded-[var(--tv-radius)] bg-[var(--tv-canvas)] p-6 md:mr-8">
              <p className="tv-label">{t.faq.checklistTitle}</p>
              <ul className="mt-4 space-y-3">
                {t.faq.checklist.map((item, i) => (
                  <li key={i} className="flex gap-3 text-[14px] leading-relaxed text-[var(--tv-ink-muted)]">
                    <span className="mt-[5px] h-3.5 w-3.5 shrink-0 rounded-[4px] border border-[var(--tv-border-strong)]" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="border-b border-[var(--tv-border)] md:col-span-7">
            {t.faq.items.map((item, i) => {
              const isOpen = openFaq === i;
              return (
                <div key={i} className="border-t border-[var(--tv-border)]">
                  <h3>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : i)}
                      className="flex min-h-[64px] w-full items-center justify-between gap-6 py-5 text-left"
                      aria-expanded={isOpen}
                      aria-controls={`faq-${i}`}
                    >
                      <span className="text-[16px] font-medium leading-snug text-[var(--tv-ink)] md:text-[17px]">
                        {item.q}
                      </span>
                      <Plus
                        className={`h-4 w-4 shrink-0 text-[var(--tv-ink-muted)] transition-transform duration-300 ${
                          isOpen ? "rotate-45" : ""
                        }`}
                      />
                    </button>
                  </h3>
                  <div
                    id={`faq-${i}`}
                    className={`grid transition-[grid-template-rows] duration-400 ${
                      isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p className="tv-body pb-6 pr-8 text-[15px] leading-relaxed">{item.a}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── 8. CLOSING ──────────────────────────────────────── */}
      <section className="tv-section">
        <div className="tv-container grid gap-10 md:grid-cols-12 md:items-end md:gap-8">
          <div className="md:col-span-7">
            <h2 className="tv-h2 max-w-[20ch] text-[var(--tv-ink)]">{t.closing.title}</h2>
            <p className="tv-body mt-5 text-[15px]">{t.closing.sub}</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row md:col-span-5 md:justify-end">
            <Link href="/booking" className="tv-btn tv-btn-primary">
              {t.hero.ctaPrimary}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href={buildWaLink(
                PUBLIC_WA_NUMBER,
                locale === "en"
                  ? "Hi Truckventure, I'd like to ask about a 4x4 trip."
                  : "Halo Truckventure, saya mau tanya jadwal trip 4x4."
              )}
              target="_blank"
              rel="noreferrer"
              className="tv-btn tv-btn-secondary"
            >
              {t.closing.wa}
            </a>
          </div>
        </div>
      </section>

      <StickyMobileBar />
    </div>
  );
}
