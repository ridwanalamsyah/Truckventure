"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { useLocale } from "./LocaleProvider";
import { StickyMobileBar } from "./StickyMobileBar";
import { ElevationProfile } from "./home/ElevationProfile";
import { PackageCatalog } from "./home/PackageCatalog";
import { PackageCards } from "./home/PackageCards";
import { HeroSlides } from "./home/HeroSlides";
import { Reveal } from "./ui/Reveal";
import { fmt } from "@/lib/i18n";
import { PHOTOS, PUBLIC_WA_NUMBER, fleetImageFor } from "@/lib/media";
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
    <Reveal className="grid gap-4 md:grid-cols-12 md:items-end md:gap-8">
      <div className="md:col-span-7">
        <p className="tv-eyebrow">{eyebrow}</p>
        <h2 className="tv-h2 mt-4 text-[var(--tv-ink)] md:mt-5">{title}</h2>
      </div>
      {(sub || aside) && (
        <div className="md:col-span-5 md:pb-1.5">
          {/* Long supporting copy is desktop-only; phones get the headline and the content */}
          {sub && <p className="tv-body hidden text-[15px] md:block">{sub}</p>}
          {aside}
        </div>
      )}
    </Reveal>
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
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const cap = (p: { caption_id: string; caption_en: string }) => (locale === "en" ? p.caption_en : p.caption_id);
  const moments = [PHOTOS.kopi, PHOTOS.camp, PHOTOS.curug, PHOTOS.track];
  const [leadReview, ...moreReviews] = reviews;
  const waHref = buildWaLink(
    PUBLIC_WA_NUMBER,
    locale === "en" ? "Hi Truckventure, I'd like to ask about a 4x4 trip." : "Halo Truckventure, saya mau tanya jadwal trip 4x4."
  );

  return (
    <div>
      {/* ─── 1. HERO ─────────────────────────────────────────── */}
      <HeroSlides />

      {/* Quick facts */}
      <div className="border-b border-[var(--tv-border)]">
        <dl className="tv-container grid grid-cols-3">
          {t.hero.facts.map((f, i) => (
            <Reveal key={f.k} delay={i * 80} className={`py-4 md:py-6 ${i > 0 ? "border-l border-[var(--tv-border)] pl-3 md:pl-6" : ""}`}>
              <dt className="text-[12px] text-[var(--tv-ink-muted)] md:text-[13px]">{f.k}</dt>
              <dd className="tv-num mt-1 text-[13px] font-medium leading-snug text-[var(--tv-ink)] md:text-[17px]">{f.v}</dd>
            </Reveal>
          ))}
        </dl>
      </div>

      {/* ─── 2. WHY ──────────────────────────────────────────── */}
      <section className="tv-section">
        <div className="tv-container grid gap-8 md:grid-cols-12 md:gap-8">
          <Reveal className="md:col-span-5">
            <p className="tv-eyebrow">{t.why2.eyebrow}</p>
            <h2 className="tv-h2 mt-4 max-w-[16ch] text-[var(--tv-ink)] md:mt-5">{t.why.title}</h2>
          </Reveal>
          <ol className="md:col-span-7">
            {t.why.items.map((item, i) => (
              <Reveal
                as="li"
                key={item.code}
                delay={i * 90}
                className={`grid grid-cols-[2rem_1fr] gap-3 py-4 md:grid-cols-[2.5rem_1fr] md:gap-6 md:py-7 ${
                  i > 0 ? "border-t border-[var(--tv-border)]" : "pt-0 md:pt-2"
                }`}
              >
                <span className="tv-num pt-0.5 text-[13px] text-[var(--tv-terracotta)]">{i + 1}</span>
                <div>
                  <h3 className="text-[17px] font-medium leading-snug text-[var(--tv-ink)] md:text-[20px]">{item.title}</h3>
                  <p className="tv-body mt-2.5 hidden text-[15px] leading-relaxed md:block">{item.desc}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ─── 3. PACKAGES ─────────────────────────────────────── */}
      <section id="paket" className="tv-section scroll-mt-16 bg-[var(--tv-surface)]">
        <div className="tv-container">
          <SectionHead eyebrow={t.packagesSection.eyebrow} title={t.packagesSection.title} sub={t.packagesSection.sub} />
          <Reveal className="mt-8 md:hidden">
            <PackageCards packages={packages} />
          </Reveal>
          <Reveal className="mt-20 hidden md:block">
            <PackageCatalog packages={packages} />
          </Reveal>
          <p className="mt-8 flex flex-col gap-1 text-[14px] text-[var(--tv-ink-muted)] sm:flex-row sm:items-center sm:gap-3 md:mt-10 md:text-[15px]">
            <span>{t.packagesSection.customNote}</span>
            <Link href="/corporate" className="tv-link inline-flex min-h-[44px] items-center self-start">
              {t.packagesSection.customLink}
            </Link>
          </p>
        </div>
      </section>

      {/* ─── 4. ROUTE & ELEVATION ────────────────────────────── */}
      <section className="tv-section">
        <div className="tv-container">
          <SectionHead eyebrow={t.elevation.eyebrow} title={t.elevation.title} sub={t.elevation.sub} />
          <Reveal className="mt-10 md:mt-20">
            <ElevationProfile />
          </Reveal>
        </div>
      </section>

      {/* ─── 5. MOMENTS (photo rail) ─────────────────────────── */}
      <section className="pb-16 md:pb-28">
        <div className="tv-container">
          <ul className="tv-rail md:grid md:grid-cols-4 md:gap-4 md:overflow-visible md:p-0 md:m-0">
            {moments.map((ph, i) => (
              <Reveal as="li" key={ph.key} delay={i * 90} className="w-[64%] md:w-auto">
                <figure>
                  <div className="overflow-hidden rounded-[14px]">
                    <img
                      src={ph.sm}
                      alt={cap(ph)}
                      loading="lazy"
                      className="aspect-[4/5] w-full object-cover transition-transform duration-700 hover:scale-[1.04]"
                    />
                  </div>
                  <figcaption className="tv-meta mt-2.5">{cap(ph)}</figcaption>
                </figure>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* ─── 6. FLEET & SAFETY ───────────────────────────────── */}
      <section className="tv-section bg-[var(--tv-surface)]">
        <div className="tv-container">
          <SectionHead eyebrow={t.fleet.eyebrow} title={t.fleet.title} />

          <ul className="tv-rail mt-8 md:mx-0 md:mt-20 md:grid md:grid-cols-2 md:gap-10 md:overflow-visible md:p-0">
            {vehicles.map((v, i) => {
              const specs = v.specs.filter((s) => !/^max/i.test(s));
              return (
                <Reveal as="li" key={v.id} delay={i * 100} className="w-[84%] md:w-auto">
                  <article>
                    <div className="flex aspect-[16/10] items-end justify-center rounded-[14px] bg-[var(--tv-canvas)] px-5 pb-5 md:aspect-[16/9] md:px-10 md:pb-6">
                      <img
                        src={fleetImageFor(v.id)}
                        alt={v.name}
                        loading="lazy"
                        className="max-h-full w-full object-contain object-bottom mix-blend-multiply"
                      />
                    </div>
                    <div className="mt-4 flex items-baseline justify-between gap-3 md:mt-6">
                      <h3 className="text-[17px] font-medium text-[var(--tv-ink)] md:text-[20px]">{v.short_name}</h3>
                      <span className="tv-num shrink-0 text-[13px] text-[var(--tv-ink-muted)]">
                        {fmt(t.fleet.capacity, { n: v.capacity })}
                      </span>
                    </div>
                    <p className="tv-body mt-1.5 text-[14px] md:text-[15px]">{locale === "en" ? v.tagline_en : v.tagline_id}</p>
                    <ul className="mt-5 hidden flex-wrap gap-2 md:flex">
                      {specs.map((s) => (
                        <li key={s} className="tv-chip">
                          {s}
                        </li>
                      ))}
                    </ul>
                  </article>
                </Reveal>
              );
            })}
          </ul>

          <Reveal className="mt-12 grid gap-5 border-t border-[var(--tv-border)] pt-8 md:mt-28 md:grid-cols-12 md:gap-8 md:pt-10">
            <h3 className="text-[17px] font-medium text-[var(--tv-ink)] md:col-span-4 md:text-[20px]">{t.fleet.safetyTitle}</h3>
            <ul className="md:col-span-8">
              {t.fleet.safetyItems.map((item, i) => (
                <li
                  key={i}
                  className={`flex gap-4 py-3 text-[14px] leading-relaxed text-[var(--tv-ink-muted)] md:py-4 md:text-[15px] ${
                    i > 0 ? "border-t border-[var(--tv-border)]" : "pt-0"
                  }`}
                >
                  <span className="tv-num w-5 shrink-0 text-[13px] leading-[1.9] text-[var(--tv-ink-faint)]">{i + 1}</span>
                  {item}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* ─── 7. GUEST STORIES ────────────────────────────────── */}
      {leadReview && (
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
            <ul className="tv-rail mt-8 md:mx-0 md:mt-16 md:grid md:grid-cols-3 md:gap-8 md:overflow-visible md:p-0">
              {[leadReview, ...moreReviews.slice(0, 2)].map((rev, i) => (
                <Reveal as="li" key={rev.id} delay={i * 100} className="w-[84%] md:w-auto">
                  <blockquote className="flex h-full flex-col justify-between rounded-[14px] bg-[var(--tv-surface)] p-5 md:p-7">
                    <p className="text-[16px] leading-relaxed text-[var(--tv-ink)] md:text-[17px]">
                      “{locale === "en" ? rev.quote_en || rev.quote_id : rev.quote_id}”
                    </p>
                    <footer className="tv-meta mt-5">
                      <span className="font-medium text-[var(--tv-ink)]">{rev.author_name}</span> · {rev.author_city}
                    </footer>
                  </blockquote>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ─── 8. FAQ ──────────────────────────────────────────── */}
      <section className="tv-section bg-[var(--tv-surface)]">
        <div className="tv-container grid gap-8 md:grid-cols-12 md:gap-8">
          <Reveal className="md:col-span-5">
            <p className="tv-eyebrow">{t.faq.eyebrow}</p>
            <h2 className="tv-h2 mt-4 text-[var(--tv-ink)] md:mt-5">{t.faq.title}</h2>

            <div className="mt-10 hidden rounded-[var(--tv-radius)] bg-[var(--tv-canvas)] p-6 md:mr-8 md:block">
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
          </Reveal>

          <Reveal className="border-b border-[var(--tv-border)] md:col-span-7">
            {[
              ...t.faq.items,
              // On phones the packing list lives inside the FAQ instead of a separate box
              { q: t.faq.checklistTitle, a: t.faq.checklist.join(" · "), mobileOnly: true },
            ].map((item, i) => {
              const isOpen = openFaq === i;
              const mobileOnly = "mobileOnly" in item;
              return (
                <div key={i} className={`border-t border-[var(--tv-border)] ${mobileOnly ? "md:hidden" : ""}`}>
                  <h3>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : i)}
                      className="flex min-h-[60px] w-full items-center justify-between gap-6 py-4 text-left"
                      aria-expanded={isOpen}
                      aria-controls={`faq-${i}`}
                    >
                      <span className="text-[16px] font-medium leading-snug text-[var(--tv-ink)] md:text-[17px]">{item.q}</span>
                      <Plus
                        className={`h-4 w-4 shrink-0 text-[var(--tv-ink-muted)] transition-transform duration-300 ${isOpen ? "rotate-45" : ""}`}
                      />
                    </button>
                  </h3>
                  <div
                    id={`faq-${i}`}
                    className={`grid transition-[grid-template-rows] duration-400 ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
                  >
                    <div className="overflow-hidden">
                      <p className="tv-body pb-5 pr-8 text-[15px] leading-relaxed">{item.a}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </Reveal>
        </div>
      </section>

      {/* ─── 9. CLOSING — photo-backed ───────────────────────── */}
      <section className="relative isolate overflow-hidden bg-[var(--tv-ink)] text-[var(--tv-canvas)]">
        <img src={PHOTOS.camp.lg} alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-60" />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(22,26,24,0.2),rgba(22,26,24,0.75))]" />
        <Reveal className="tv-container py-20 md:py-32">
          <h2 className="max-w-[18ch] text-[32px] font-medium leading-[1.08] tracking-[-0.03em] md:text-[52px]">{t.closing.title}</h2>
          <p className="mt-4 max-w-[44ch] text-[15px] leading-relaxed text-[rgba(248,246,241,0.86)] md:text-[17px]">{t.closing.sub}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link
              href="/booking"
              className="inline-flex min-h-[52px] items-center gap-2 rounded-full bg-[var(--tv-canvas)] px-6 text-[15px] font-medium text-[var(--tv-ink)]"
            >
              {t.hero.ctaPrimary}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] items-center text-[15px] underline decoration-[rgba(248,246,241,0.5)] underline-offset-[6px]"
            >
              {t.closing.wa}
            </a>
          </div>
        </Reveal>
      </section>

      <StickyMobileBar />
    </div>
  );
}
