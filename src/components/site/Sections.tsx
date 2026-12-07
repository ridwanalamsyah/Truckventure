"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { useLocale } from "../LocaleProvider";
import { ElevationProfile } from "../home/ElevationProfile";
import { PackageCards } from "../home/PackageCards";
import { PackageCatalog } from "../home/PackageCatalog";
import { Reveal } from "../ui/Reveal";
import { fmt } from "@/lib/i18n";
import { PHOTOS, PUBLIC_WA_NUMBER, fleetImageFor, type ScenePhoto } from "@/lib/media";
import { buildWaLink } from "@/lib/whatsapp";
import type { Package, Review, Vehicle } from "@/lib/types";

export function SectionHead({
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

/** Opening block for the inner pages: a short title over a real trip frame. */
export function PageIntro({ title, sub, photo }: { title: string; sub: string; photo: ScenePhoto }) {
  return (
    <section className="tv-under-header relative isolate overflow-hidden bg-[var(--tv-ink)] text-[var(--tv-canvas)]">
      <picture className="absolute inset-0 -z-10" aria-hidden>
        <source media="(max-width: 640px)" srcSet={photo.sm} />
        <img src={photo.lg} alt="" className="tv-intro-img h-full w-full object-cover" />
      </picture>
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(22,26,24,0.5),rgba(22,26,24,0.2)_40%,rgba(22,26,24,0.75))]" />
      <div className="tv-container pb-8 pt-[calc(var(--tv-header-h)+72px)] md:pb-12 md:pt-[calc(var(--tv-header-h)+140px)]">
        <h1 className="tv-hero-in text-[36px] font-medium leading-[1.04] tracking-[-0.03em] md:text-[60px]">{title}</h1>
        <p
          className="tv-hero-in mt-3 max-w-[48ch] text-[15px] leading-relaxed text-[rgba(248,246,241,0.86)] md:text-[17px]"
          style={{ animationDelay: "120ms" }}
        >
          {sub}
        </p>
      </div>
    </section>
  );
}

export function WhySection() {
  const { t } = useLocale();
  return (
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
  );
}

/** Home: the four trips as photo cards, full comparison lives on /paket. */
export function PackagesTeaser({ packages }: { packages: Package[] }) {
  const { t } = useLocale();
  return (
    <section className="tv-section bg-[var(--tv-surface)]">
      <div className="tv-container">
        <SectionHead
          eyebrow={t.packagesSection.eyebrow}
          title={t.packagesSection.title}
          sub={t.packagesSection.sub}
        />
        <Reveal className="mt-8 md:mt-14">
          <PackageCards packages={packages} />
        </Reveal>
        <Link href="/paket" className="tv-link mt-6 inline-flex min-h-[44px] items-center gap-2 text-[15px] md:mt-10">
          {t.pages.seeAll}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}

export function RouteSection() {
  const { t } = useLocale();
  return (
    <section className="tv-section">
      <div className="tv-container">
        <SectionHead eyebrow={t.elevation.eyebrow} title={t.elevation.title} sub={t.elevation.sub} />
        <Reveal className="mt-10 md:mt-20">
          <ElevationProfile />
        </Reveal>
      </div>
    </section>
  );
}

export function StoriesSection({ reviews }: { reviews: Review[] }) {
  const { locale, t } = useLocale();
  if (!reviews.length) return null;
  return (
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
          {reviews.slice(0, 3).map((rev, i) => (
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
  );
}

export function FleetSection({ vehicles }: { vehicles: Vehicle[] }) {
  const { locale, t } = useLocale();
  return (
    <section className="tv-section">
      <div className="tv-container">
        <SectionHead eyebrow={t.fleet.eyebrow} title={t.fleet.title} />

        <ul className="mt-8 grid gap-10 md:mt-16 md:grid-cols-2">
          {vehicles.map((v, i) => {
            const specs = v.specs.filter((s) => !/^max/i.test(s));
            return (
              <Reveal as="li" key={v.id} delay={i * 100}>
                <article>
                  <div className="flex aspect-[16/10] items-end justify-center rounded-[14px] bg-[var(--tv-surface-warm)] px-5 pb-5 md:aspect-[16/9] md:px-10 md:pb-6">
                    <img
                      src={fleetImageFor(v.id)}
                      alt={v.name}
                      loading="lazy"
                      className="max-h-full w-full object-contain object-bottom mix-blend-multiply"
                    />
                  </div>
                  <div className="mt-4 flex items-baseline justify-between gap-3 md:mt-6">
                    <h2 className="text-[19px] font-medium text-[var(--tv-ink)] md:text-[22px]">{v.short_name}</h2>
                    <span className="tv-num shrink-0 text-[13px] text-[var(--tv-ink-muted)]">
                      {fmt(t.fleet.capacity, { n: v.capacity })}
                    </span>
                  </div>
                  <p className="tv-body mt-1.5 text-[14px] md:text-[15px]">{locale === "en" ? v.tagline_en : v.tagline_id}</p>
                  <ul className="mt-5 flex flex-wrap gap-2">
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

        <Reveal className="mt-14 grid gap-5 border-t border-[var(--tv-border)] pt-8 md:mt-24 md:grid-cols-12 md:gap-8 md:pt-10">
          <h2 className="text-[19px] font-medium text-[var(--tv-ink)] md:col-span-4 md:text-[22px]">{t.fleet.safetyTitle}</h2>
          <ul className="md:col-span-8">
            {t.fleet.safetyItems.map((item, i) => (
              <li
                key={i}
                className={`flex gap-4 py-3 text-[15px] leading-relaxed text-[var(--tv-ink-muted)] md:py-4 ${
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
  );
}

export function FaqSection() {
  const { t } = useLocale();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  return (
    <section className="tv-section">
      <div className="tv-container grid gap-10 md:grid-cols-12 md:gap-8">
        <Reveal className="border-b border-[var(--tv-border)] md:col-span-7">
          {t.faq.items.map((item, i) => {
            const isOpen = openFaq === i;
            return (
              <div key={i} className="border-t border-[var(--tv-border)]">
                <h2>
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
                </h2>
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

        <Reveal delay={120} className="md:col-span-5 md:pl-8">
          <div className="rounded-[var(--tv-radius)] bg-[var(--tv-surface-warm)] p-6">
            <h2 className="tv-label">{t.faq.checklistTitle}</h2>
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
      </div>
    </section>
  );
}

/** Photo-backed closing call to action, shared by home and the inner pages. */
export function ClosingCta({ photo = PHOTOS.dusk }: { photo?: ScenePhoto }) {
  const { locale, t } = useLocale();
  const waHref = buildWaLink(
    PUBLIC_WA_NUMBER,
    locale === "en" ? "Hi Truckventure, I'd like to ask about a 4x4 trip." : "Halo Truckventure, saya mau tanya jadwal trip 4x4."
  );
  return (
    <section className="relative isolate overflow-hidden bg-[var(--tv-ink)] text-[var(--tv-canvas)]">
      <img src={photo.lg} alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-70" />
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
  );
}

/* ─── Inner pages ───────────────────────────────────────────── */

export function PaketPage({ packages }: { packages: Package[] }) {
  const { t } = useLocale();
  return (
    <div>
      <PageIntro title={t.pages.paket.title} sub={t.pages.paket.sub} photo={PHOTOS.trail} />
      <section className="tv-section pt-10 md:pt-16">
        <div className="tv-container">
          <div className="md:hidden">
            <PackageCards packages={packages} />
          </div>
          <div className="hidden md:block">
            <PackageCatalog packages={packages} />
          </div>
          <p className="mt-8 flex flex-col gap-1 text-[14px] text-[var(--tv-ink-muted)] sm:flex-row sm:items-center sm:gap-3 md:mt-10 md:text-[15px]">
            <span>{t.packagesSection.customNote}</span>
            <Link href="/corporate" className="tv-link inline-flex min-h-[44px] items-center self-start">
              {t.packagesSection.customLink}
            </Link>
          </p>
        </div>
      </section>
      <div className="bg-[var(--tv-surface)]">
        <RouteSection />
      </div>
      <ClosingCta photo={PHOTOS.ridge} />
    </div>
  );
}

export function ArmadaPage({ vehicles }: { vehicles: Vehicle[] }) {
  const { t } = useLocale();
  return (
    <div>
      <PageIntro title={t.pages.armada.title} sub={t.pages.armada.sub} photo={PHOTOS.pov} />
      <FleetSection vehicles={vehicles} />
      <ClosingCta />
    </div>
  );
}

export function FaqPage() {
  const { t } = useLocale();
  return (
    <div>
      <PageIntro title={t.pages.faq.title} sub={t.pages.faq.sub} photo={PHOTOS.dusk} />
      <FaqSection />
      <ClosingCta photo={PHOTOS.ridge} />
    </div>
  );
}
