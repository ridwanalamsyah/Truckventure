"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { useLocale } from "../LocaleProvider";
import { fmt, formatIDR, localizeDuration, localizeElevation } from "@/lib/i18n";
import { packagePhoto } from "@/lib/media";
import { priceUnitOf, shortIDR, unitSuffix } from "@/lib/pricing";
import type { Package } from "@/lib/types";

export function PackageCatalog({ packages }: { packages: Package[] }) {
  const { locale, t } = useLocale();
  const [open, setOpen] = useState<string | null>(null);
  const ps = t.packagesSection;

  return (
    <div>
      {/* Desktop column header — makes the list read as a comparison table */}
      <div className="hidden grid-cols-12 gap-8 border-b border-[var(--tv-ink)] pb-3 text-[13px] text-[var(--tv-ink-muted)] md:grid">
        <span className="col-span-6">{ps.eyebrow}</span>
        <span className="col-span-2">{ps.weekday}</span>
        <span className="col-span-2">Weekend</span>
        <span className="col-span-2 text-right">&nbsp;</span>
      </div>

      <ul className="border-b border-[var(--tv-border)] max-md:border-t">
        {packages.map((pkg) => {
          const title = locale === "en" ? pkg.title_en : pkg.title_id;
          const summary = locale === "en" ? pkg.summary_en : pkg.summary_id;
          const badge = locale === "en" ? pkg.badge_en : pkg.badge_id;
          const inclusions = locale === "en" ? pkg.inclusions_en : pkg.inclusions_id;
          const isOpen = open === pkg.id;
          const ph = packagePhoto(pkg.slug);
          const perPax = priceUnitOf(pkg) === "pax";

          return (
            <li key={pkg.id} className="border-t border-[var(--tv-border)] first:border-t-0">
              <div className="grid gap-6 py-8 md:grid-cols-12 md:gap-8 md:py-10">
                <img
                  src={ph.sm}
                  alt={locale === "en" ? ph.caption_en : ph.caption_id}
                  loading="lazy"
                  className="hidden aspect-[4/3] w-full rounded-[10px] object-cover md:col-span-2 md:block"
                />
                <div className="md:col-span-4">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <h3 className="tv-h3 text-[var(--tv-ink)]">{title}</h3>
                    {badge && !/^(mulai|from)/i.test(badge) && <span className="tv-chip">{badge}</span>}
                  </div>
                  <p className="tv-meta mt-1.5">
                    {localizeDuration(pkg.duration_label, locale)} ·{" "}
                    {fmt(ps.guestsMax, { n: pkg.max_pax })}
                  </p>
                  <p className="tv-body mt-4 text-[15px] leading-relaxed">{summary}</p>
                </div>

                {/* Prices — two columns on mobile, table columns on desktop */}
                <div className="grid grid-cols-2 gap-6 md:col-span-4 md:gap-8">
                  <PriceCell label={ps.weekday} value={pkg.base_price_weekday} suffix={unitSuffix(pkg, locale)} />
                  <PriceCell label="Weekend" value={pkg.base_price_weekend} suffix={unitSuffix(pkg, locale)} />
                  {perPax && (
                    <p className="col-span-2 -mt-2 text-[13px] text-[var(--tv-ink-muted)]">
                      {fmt(ps.splitHint, { x: shortIDR(pkg.base_price_weekday * pkg.max_pax, locale), n: pkg.max_pax })}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-4 md:col-span-2 md:flex-col md:items-end md:justify-start">
                  <Link
                    href={`/booking?pkg=${pkg.slug}`}
                    className="tv-btn tv-btn-primary tv-btn-sm md:w-full"
                    aria-label={`${ps.select}: ${title}`}
                  >
                    {locale === "en" ? "Book" : "Pilih"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : pkg.id)}
                    aria-expanded={isOpen}
                    aria-controls={`pkg-${pkg.id}`}
                    className="inline-flex min-h-[44px] items-center gap-2 text-[13px] font-medium text-[var(--tv-ink)]"
                  >
                    {isOpen ? ps.hideDetails : ps.showDetails}
                    <Plus
                      className={`h-3.5 w-3.5 transition-transform duration-300 ${isOpen ? "rotate-45" : ""}`}
                    />
                  </button>
                </div>
              </div>

              {/* Expandable inclusions + itinerary (grid-rows trick for smooth height) */}
              <div
                id={`pkg-${pkg.id}`}
                className={`grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,0.61,0.36,1)] ${
                  isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                }`}
              >
                <div className="overflow-hidden">
                  <div className="grid gap-10 pb-10 md:grid-cols-12 md:gap-8">
                    <div className="md:col-span-5">
                      <p className="tv-label">{ps.included}</p>
                      <ul className="mt-4 space-y-3">
                        {inclusions.map((inc, i) => (
                          <li key={i} className="flex gap-3 text-[14px] leading-relaxed text-[var(--tv-ink-muted)]">
                            <span className="mt-[0.7em] h-px w-3 shrink-0 bg-[var(--tv-ink-faint)]" />
                            {inc}
                          </li>
                        ))}
                      </ul>
                    </div>
                    {pkg.itinerary_json.length > 0 && (
                      <div className="md:col-span-7">
                        <p className="tv-label">{ps.itinerary}</p>
                        <ol className="relative mt-4 space-y-5 border-l border-[var(--tv-border-strong)] pl-6">
                          {pkg.itinerary_json.map((it, i) => (
                            <li key={i} className="relative">
                              <span className="absolute -left-[28.5px] top-[7px] h-2 w-2 rounded-full border border-[var(--tv-ink)] bg-[var(--tv-canvas)]" />
                              <div className="flex flex-wrap items-baseline gap-x-3">
                                <span className="tv-num text-[13px] text-[var(--tv-ink-muted)]">
                                  {localizeDuration(it.time, locale)}
                                </span>
                                <span className="text-[15px] font-medium text-[var(--tv-ink)]">
                                  {locale === "en" ? it.title_en : it.title_id}
                                </span>
                                {it.elevation && (
                                  <span className="tv-num text-[12px] text-[var(--tv-terracotta)]">
                                    {localizeElevation(it.elevation, locale)}
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-[14px] leading-relaxed text-[var(--tv-ink-muted)]">
                                {locale === "en" ? it.detail_en : it.detail_id}
                              </p>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function PriceCell({ label, value, suffix }: { label: string; value: number; suffix: string }) {
  return (
    <div>
      <span className="block text-[13px] text-[var(--tv-ink-muted)] md:hidden">{label}</span>
      <span className="tv-num mt-1 block text-[18px] font-medium tracking-[-0.01em] text-[var(--tv-ink)] md:mt-0 md:text-[19px]">
        {formatIDR(value)}
      </span>
      <span className="mt-0.5 block text-[12px] text-[var(--tv-ink-muted)]">{suffix}</span>
    </div>
  );
}
