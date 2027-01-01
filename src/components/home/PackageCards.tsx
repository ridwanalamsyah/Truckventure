"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import { useLocale } from "../LocaleProvider";
import { fmt, localizeDuration } from "@/lib/i18n";
import { packagePhoto, tripPhoto } from "@/lib/media";
import { fromPrice, shortIDR, unitSuffix } from "@/lib/pricing";
import type { Package } from "@/lib/types";

/** Package cards: a swipe rail on phones, a grid on larger screens. Details open in a sheet. */
export function PackageCards({ packages }: { packages: Package[] }) {
  const { locale, t } = useLocale();
  const ps = t.packagesSection;
  const [sheet, setSheet] = useState<Package | null>(null);

  useEffect(() => {
    if (!sheet) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSheet(null);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [sheet]);

  return (
    <>
      <ul className="tv-rail md:grid md:grid-cols-2 md:gap-5 lg:grid-cols-3">
        {packages.map((pkg) => {
          const title = locale === "en" ? pkg.title_en : pkg.title_id;
          const summary = locale === "en" ? pkg.summary_en : pkg.summary_id;
          const badge = locale === "en" ? pkg.badge_en : pkg.badge_id;
          return (
            <li key={pkg.id} className="w-[84%] max-w-[340px] md:w-auto md:max-w-none">
              <article className="flex h-full flex-col overflow-hidden rounded-[14px] bg-[var(--tv-canvas)] ring-1 ring-inset ring-[var(--tv-border)]">
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--tv-surface-warm)]">
                  <img
                    {...tripPhoto(packagePhoto(pkg.id))}
                    sizes="(min-width: 1024px) 31vw, (min-width: 768px) 46vw, 84vw"
                    loading="lazy"
                    alt={title}
                    className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                  />
                  {badge && (
                    <span className="absolute left-3 top-3 rounded-full bg-[rgba(22,26,24,0.78)] px-2.5 py-1 text-[11px] font-medium tracking-wide text-[#F8F6F1] backdrop-blur-sm">
                      {badge}
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-[17px] font-medium leading-snug tracking-[-0.01em] text-[var(--tv-ink)]">{title}</h3>
                  <p className="tv-meta mt-1">
                    {localizeDuration(pkg.duration_label, locale)} · {fmt(ps.guestsMax, { n: pkg.max_pax })}
                  </p>
                  <p className="tv-body mt-2.5 line-clamp-3 text-[13.5px] leading-relaxed">{summary}</p>
                  <p className="mt-auto flex items-baseline gap-1.5 pt-4">
                    <span className="text-[12.5px] text-[var(--tv-ink-muted)]">{t.pages.from}</span>
                    <span className="tv-num text-[19px] font-medium text-[var(--tv-ink)]">
                      {shortIDR(fromPrice(pkg), locale)}
                    </span>
                    <span className="text-[12.5px] text-[var(--tv-ink-muted)]">{unitSuffix(pkg, locale)}</span>
                  </p>
                  <div className="mt-4 flex items-center gap-2">
                    <Link
                      href={`/booking?pkg=${pkg.slug}`}
                      className="tv-btn tv-btn-primary tv-btn-sm flex-1"
                      aria-label={`${ps.select}: ${title}`}
                    >
                      {locale === "en" ? "Select Trip" : "Pilih Trip"}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setSheet(pkg)}
                      className="tv-btn tv-btn-secondary tv-btn-sm"
                    >
                      {locale === "en" ? "Details" : "Detail"}
                    </button>
                  </div>
                </div>
              </article>
            </li>
          );
        })}
      </ul>

      {/* Bottom sheet */}
      <div
        className={`fixed inset-0 z-[70] transition-opacity duration-300 ${sheet ? "opacity-100" : "pointer-events-none opacity-0"}`}
        aria-hidden={!sheet}
      >
        <button
          type="button"
          aria-label={locale === "en" ? "Close" : "Tutup"}
          onClick={() => setSheet(null)}
          className="absolute inset-0 bg-[rgba(22,26,24,0.45)]"
          tabIndex={sheet ? 0 : -1}
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label={sheet ? (locale === "en" ? sheet.title_en : sheet.title_id) : undefined}
          className={`absolute inset-x-0 bottom-0 mx-auto max-h-[86svh] max-w-[640px] overflow-y-auto rounded-t-[18px] bg-[var(--tv-canvas)] px-5 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-3 transition-transform duration-400 ease-[cubic-bezier(0.22,0.61,0.36,1)] ${
            sheet ? "translate-y-0" : "translate-y-full"
          }`}
        >
          <div className="mx-auto h-1 w-10 rounded-full bg-[var(--tv-border-strong)]" />
          {sheet && (
            <>
              <div className="mt-4 flex items-start justify-between gap-4">
                <div>
                  <h3 className="tv-h3 text-[var(--tv-ink)]">{locale === "en" ? sheet.title_en : sheet.title_id}</h3>
                  <p className="tv-meta mt-1">
                    {localizeDuration(sheet.duration_label, locale)} · {fmt(ps.guestsMax, { n: sheet.max_pax })}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSheet(null)}
                  aria-label={locale === "en" ? "Close" : "Tutup"}
                  className="-mr-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-4 overflow-hidden rounded-[12px]">
                <img
                  {...tripPhoto(packagePhoto(sheet.id))}
                  sizes="600px"
                  alt={locale === "en" ? sheet.title_en : sheet.title_id}
                  className="aspect-[16/9] w-full object-cover"
                />
              </div>
              <p className="tv-body mt-4 text-[15px]">{locale === "en" ? sheet.summary_en : sheet.summary_id}</p>

              <dl className="mt-5 grid grid-cols-2 gap-3">
                {[
                  [sheet.base_price_weekend === sheet.base_price_weekday ? (locale === "en" ? "Price" : "Harga") : ps.weekday, sheet.base_price_weekday],
                  ["Weekend", sheet.base_price_weekend],
                ]
                  .filter(([, v], i) => i === 0 || v !== sheet.base_price_weekday)
                  .map(([k, v]) => (
                  <div key={k as string} className="rounded-[10px] bg-[var(--tv-surface-warm)] px-3 py-2.5">
                    <dt className="text-[12px] text-[var(--tv-ink-muted)]">{k}</dt>
                    <dd className="tv-num mt-0.5 text-[16px] font-medium">
                      {shortIDR(v as number, locale)}
                      <span className="text-[12px] font-normal text-[var(--tv-ink-muted)]"> {unitSuffix(sheet, locale)}</span>
                    </dd>
                  </div>
                ))}
              </dl>

              <p className="tv-label mt-6">{ps.included}</p>
              <ul className="mt-3 space-y-2">
                {(locale === "en" ? sheet.inclusions_en : sheet.inclusions_id).map((inc, i) => (
                  <li key={i} className="flex gap-3 text-[14px] leading-relaxed text-[var(--tv-ink-muted)]">
                    <span className="mt-[0.7em] h-px w-3 shrink-0 bg-[var(--tv-ink-faint)]" />
                    {inc}
                  </li>
                ))}
              </ul>

              {sheet.itinerary_json.length > 0 && (
                <>
                  <p className="tv-label mt-6">{ps.itinerary}</p>
                  <ol className="relative mt-3 space-y-4 border-l border-[var(--tv-border-strong)] pl-5">
                    {sheet.itinerary_json.map((it, i) => (
                      <li key={i} className="relative">
                        <span className="absolute -left-[24.5px] top-[7px] h-2 w-2 rounded-full border border-[var(--tv-ink)] bg-[var(--tv-canvas)]" />
                        <span className="tv-num text-[12px] text-[var(--tv-ink-muted)]">{localizeDuration(it.time, locale)}</span>
                        <p className="text-[15px] font-medium text-[var(--tv-ink)]">{locale === "en" ? it.title_en : it.title_id}</p>
                      </li>
                    ))}
                  </ol>
                </>
              )}

              <Link href={`/booking?pkg=${sheet.slug}`} className="tv-btn tv-btn-primary mt-7 w-full">
                {t.hero.ctaPrimary}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          )}
        </div>
      </div>
    </>
  );
}
