"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { useLocale } from "../LocaleProvider";
import { PackageCards } from "../home/PackageCards";
import { Reveal } from "../ui/Reveal";
import { fmt, formatIDR, localizeDuration } from "@/lib/i18n";
import { unitSuffix } from "@/lib/pricing";
import { fleetImageFor, optimized, packagePhoto, tripPhoto } from "@/lib/media";
import { WaLink } from "../ContactProvider";
import type { Package, Review, Vehicle } from "@/lib/types";

export function SectionHead({
  title,
  sub,
  aside,
}: {
  title: string;
  sub?: string;
  aside?: React.ReactNode;
}) {
  return (
    <Reveal className="grid gap-4 md:grid-cols-12 md:items-end md:gap-8">
      <div className="md:col-span-7">
        <h2 className="tv-h2 text-[var(--tv-ink)]">{title}</h2>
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

/** Opening block for the inner pages: title and one line, no imagery. */
export function PageIntro({ title, sub, narrow }: { title: string; sub?: string; narrow?: boolean }) {
  return (
    <section>
      <div className={`tv-container pb-6 pt-10 md:pb-10 md:pt-20 ${narrow ? "max-w-[44rem]" : ""}`}>
        <h1 className="tv-hero-in text-[32px] font-medium leading-[1.1] tracking-[-0.025em] text-[var(--tv-ink)] md:text-[48px]">
          {title}
        </h1>
        {sub && (
          <p
            className="tv-hero-in tv-body mt-3 max-w-[46ch] text-[15px] leading-relaxed md:text-[17px]"
            style={{ animationDelay: "120ms" }}
          >
            {sub}
          </p>
        )}
      </div>
    </section>
  );
}

export function WhySection() {
  const { t } = useLocale();
  return (
    <section className="tv-section">
      <div className="tv-container">
        <h2 className="tv-h2 max-w-[18ch] text-[var(--tv-ink)]">{t.why.title}</h2>
        <img
          {...tripPhoto("kebun-teh")}
          sizes="(min-width: 1280px) 1160px, 92vw"
          loading="lazy"
          alt={t.why.photoAlt}
          className="mt-8 aspect-[4/3] w-full rounded-[14px] object-cover object-right md:mt-12 md:aspect-[21/9]"
        />
        <ul className="mt-8 grid gap-7 md:mt-10 md:grid-cols-3 md:gap-10">
          {t.why.items.map((item) => (
            <li key={item.title}>
              <h3 className="text-[17px] font-medium leading-snug text-[var(--tv-ink)] md:text-[18px]">{item.title}</h3>
              <p className="tv-body mt-2 text-[15px] leading-relaxed">{item.desc}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Real frames from the owner's own trips. */
export function PhotosSection() {
  const { t } = useLocale();
  return (
    <section className="tv-section">
      <div className="tv-container">
        <h2 className="tv-h2 text-[var(--tv-ink)]">{t.photos.title}</h2>
        <ul className="mt-8 grid grid-cols-2 gap-3 md:mt-12 md:grid-cols-3 md:gap-5">
          {(["sungai", "curug", "senja"] as const).map((name, i) => (
            <li key={name} className={i === 0 ? "col-span-2 md:col-span-1" : ""}>
              <figure>
                <img
                  {...tripPhoto(name)}
                  sizes={i === 0 ? "(min-width: 768px) 31vw, 92vw" : "(min-width: 768px) 31vw, 45vw"}
                  loading="lazy"
                  alt=""
                  className="aspect-[4/3] w-full rounded-[14px] object-cover"
                />
                <figcaption className="tv-meta mt-2">{t.photos.items[i]}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Home: which cars there are, with the way to the full page. */
export function FleetTeaser({ vehicles }: { vehicles: Vehicle[] }) {
  const { t } = useLocale();
  return (
    <section className="tv-section pt-0 md:pt-0">
      <div className="tv-container">
        <SectionHead
          title={t.fleet.title}
          aside={
            <Link href="/armada" className="tv-link inline-flex min-h-[44px] items-center text-[15px] md:float-right">
              {t.fleet.see}
            </Link>
          }
        />
        <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3 md:mt-10 md:gap-5">
          {vehicles.map((v) => (
            <li key={v.id}>
              <div className="flex aspect-[16/11] items-end justify-center rounded-[14px] bg-[var(--tv-surface-warm)] px-3 pb-3 md:aspect-[16/7] md:px-8 md:pb-6">
                <img
                  {...optimized(fleetImageFor(v.id), [256, 384, 640])}
                  sizes="(min-width: 768px) 40vw, 42vw"
                  loading="lazy"
                  alt=""
                  className="max-h-full w-full object-contain object-bottom mix-blend-multiply"
                />
              </div>
              <p className="mt-3 text-[15px] font-medium text-[var(--tv-ink)] md:text-[17px]">{v.name}</p>
              <p className="tv-meta">{fmt(t.fleet.capacity, { n: v.capacity })}</p>
            </li>
          ))}
        </ul>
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

export function StoriesSection({ reviews }: { reviews: Review[] }) {
  const { locale, t } = useLocale();
  if (!reviews.length) return null;
  return (
    <section className="tv-section">
      <div className="tv-container">
        <SectionHead
          title={t.gallery.title}
          aside={
            <Link href="/review" className="tv-link inline-flex min-h-[44px] items-center text-[15px] md:float-right">
              {t.gallery.writeReview}
            </Link>
          }
        />
        <ul tabIndex={0} aria-label={locale === "en" ? "Guest reviews" : "Ulasan tamu"} className="tv-rail mt-8 md:mx-0 md:mt-16 md:grid md:grid-cols-3 md:gap-8 md:overflow-visible md:p-0">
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

export function FleetSection({ vehicles, withHead = true }: { vehicles: Vehicle[]; withHead?: boolean }) {
  const { locale, t } = useLocale();
  return (
    <section className={withHead ? "tv-section" : "pb-16 md:pb-24"}>
      <div className="tv-container">
        {withHead && <SectionHead title={t.fleet.title} />}

        <ul className={`grid gap-10 md:grid-cols-3 ${withHead ? "mt-8 md:mt-16" : ""}`}>
          {vehicles.map((v, i) => {
            return (
              <Reveal as="li" key={v.id} delay={i * 100}>
                <article>
                  <div className="flex aspect-[16/10] items-end justify-center rounded-[14px] bg-[var(--tv-surface-warm)] px-5 pb-5 md:aspect-[16/9] md:px-10 md:pb-6">
                    <img
                      {...optimized(fleetImageFor(v.id), [384, 640, 828])}
                      sizes="(min-width: 768px) 45vw, 90vw"
                      alt={v.name}
                      className="max-h-full w-full object-contain object-bottom mix-blend-multiply"
                    />
                  </div>
                  <div className="mt-4 flex items-baseline justify-between gap-3 md:mt-6">
                    <h2 className="text-[19px] font-medium text-[var(--tv-ink)] md:text-[22px]">{v.name}</h2>
                    <span className="tv-num shrink-0 text-[13px] text-[var(--tv-ink-muted)]">
                      {fmt(t.fleet.capacity, { n: v.capacity })}
                    </span>
                  </div>
                  <p className="tv-body mt-1.5 text-[14px] md:text-[15px]">{locale === "en" ? v.tagline_en : v.tagline_id}</p>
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
                className={`py-3 text-[15px] leading-relaxed text-[var(--tv-ink-muted)] md:py-4 ${
                  i > 0 ? "border-t border-[var(--tv-border)]" : "pt-0"
                }`}
              >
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
    <section className="pb-16 md:pb-24">
      <div className="tv-container max-w-[44rem]">
        <Reveal className="border-b border-[var(--tv-border)]">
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

      </div>
    </section>
  );
}

/** Closing call to action, shared by home and the inner pages. */
export function ClosingCta() {
  const { locale, t } = useLocale();
  const waText = locale === "en" ? "Hi Truckventure, I'd like to ask about a 4x4 trip." : "Halo Truckventure, saya mau tanya jadwal trip 4x4.";
  return (
    <section className="relative isolate overflow-hidden bg-[var(--tv-ink)] text-[var(--tv-canvas)]">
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
          <WaLink text={waText}
            className="inline-flex min-h-[44px] items-center text-[15px] underline decoration-[rgba(248,246,241,0.5)] underline-offset-[6px]"
          >
            {t.closing.wa}
          </WaLink>
        </div>
      </Reveal>
    </section>
  );
}

/** End of an inner page: one plain next step instead of another big banner. */
export function NextStep({ text, cta, href }: { text: string; cta: string; href: string }) {
  const { locale } = useLocale();
  const waText = locale === "en" ? "Hi Truckventure, I'd like to ask about a trip." : "Halo Truckventure, saya mau tanya soal trip.";
  return (
    <section className="border-t border-[var(--tv-border)]">
      <div className="tv-container flex flex-col gap-5 py-12 md:flex-row md:items-center md:justify-between md:py-16">
        <p className="text-[19px] font-medium tracking-[-0.015em] text-[var(--tv-ink)] md:text-[22px]">{text}</p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link href={href} className="tv-btn tv-btn-primary">
            {cta}
            <ArrowRight className="h-4 w-4" />
          </Link>
          <WaLink text={waText} className="tv-link inline-flex min-h-[44px] items-center text-[15px]">
            WhatsApp
          </WaLink>
        </div>
      </div>
    </section>
  );
}

/* ─── Inner pages ───────────────────────────────────────────── */

function PackageRow({ pkg }: { pkg: Package }) {
  const { locale, t } = useLocale();
  const [open, setOpen] = useState(false);
  const ps = t.packagesSection;
  const title = locale === "en" ? pkg.title_en : pkg.title_id;
  const summary = locale === "en" ? pkg.summary_en : pkg.summary_id;
  const inclusions = locale === "en" ? pkg.inclusions_en : pkg.inclusions_id;
  const unit = unitSuffix(pkg, locale);
  const weekendDiffers = pkg.base_price_weekend !== pkg.base_price_weekday;

  return (
    <li className="border-t border-[var(--tv-border)] py-8 md:py-10">
      <div className="md:grid md:grid-cols-12 md:gap-8">
        <img
          {...tripPhoto(packagePhoto(pkg.id))}
          sizes="(min-width: 768px) 280px, 92vw"
          loading="lazy"
          alt=""
          className="mb-5 aspect-[3/2] w-full rounded-[10px] object-cover md:col-span-3 md:mb-0 md:aspect-[4/3]"
        />
        <div className="md:col-span-5">
          <h2 className="text-[21px] font-medium tracking-[-0.015em] text-[var(--tv-ink)] md:text-[24px]">{title}</h2>
          <p className="tv-meta mt-1">
            {localizeDuration(pkg.duration_label, locale)} · {fmt(ps.guestsMax, { n: pkg.max_pax })}
          </p>
          <p className="tv-body mt-3 text-[15px] leading-relaxed">{summary}</p>
        </div>
        <div className="mt-5 md:col-span-4 md:mt-0 md:text-right">
          <p className="tv-num text-[20px] font-medium text-[var(--tv-ink)]">
            {formatIDR(pkg.base_price_weekday)} <span className="text-[14px] font-normal text-[var(--tv-ink-muted)]">{unit}</span>
          </p>
          {weekendDiffers && (
            <p className="tv-num mt-0.5 text-[13px] text-[var(--tv-ink-muted)]">
              Weekend {formatIDR(pkg.base_price_weekend)}
            </p>
          )}
          <div className="mt-4 flex items-center gap-5 md:justify-end">
            <Link href={`/booking?pkg=${pkg.slug}`} className="tv-btn tv-btn-primary tv-btn-sm">
              {t.hero.ctaPrimary}
            </Link>
            <button
              type="button"
              onClick={() => setOpen(!open)}
              aria-expanded={open}
              className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] text-[var(--tv-ink-muted)] hover:text-[var(--tv-ink)]"
            >
              {open ? ps.hideDetails : locale === "en" ? "Details" : "Lihat detail"}
              <Plus className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-45" : ""}`} />
            </button>
          </div>
        </div>
      </div>
      {open && (
        <div className="tv-fade-up mt-6 grid gap-8 md:grid-cols-2">
        <ul className="space-y-2">
          {inclusions.map((inc, i) => (
            <li key={i} className="flex gap-3 text-[14px] leading-relaxed text-[var(--tv-ink-muted)]">
              <span className="mt-[0.7em] h-px w-3 shrink-0 bg-[var(--tv-ink-faint)]" />
              {inc}
            </li>
          ))}
        </ul>
        {pkg.itinerary_json.length > 0 && (
          <ol className="space-y-2" aria-label={ps.itinerary}>
            {pkg.itinerary_json.map((it, i) => (
              <li key={i} className="grid grid-cols-[7rem_1fr] gap-3 text-[14px] leading-relaxed">
                <span className="tv-num text-[var(--tv-ink-muted)]">{localizeDuration(it.time, locale)}</span>
                <span className="text-[var(--tv-ink)]">{locale === "en" ? it.title_en : it.title_id}</span>
              </li>
            ))}
          </ol>
        )}
        </div>
      )}
    </li>
  );
}

export function PaketPage({ packages }: { packages: Package[] }) {
  const { locale, t } = useLocale();
  return (
    <div>
      <PageIntro title={t.pages.paket.title} sub={t.pages.paket.sub} />
      <section className="pb-12 md:pb-16">
        <div className="tv-container">
          <ul className="border-b border-[var(--tv-border)]">
            {packages.map((p) => (
              <PackageRow key={p.id} pkg={p} />
            ))}
          </ul>
        </div>
        <p className="tv-container mt-6 text-[14px] text-[var(--tv-ink-muted)]">
          {t.packagesSection.customNote}{" "}
          <Link href="/corporate" className="tv-link">
            {locale === "en" ? "Ask for a quote" : "Minta penawaran"}
          </Link>
        </p>
      </section>
      <NextStep
        text={locale === "en" ? "Not sure which one to pick?" : "Masih bingung pilih yang mana?"}
        cta={locale === "en" ? "Check dates" : "Cek jadwal"}
        href="/booking"
      />
    </div>
  );
}

export function ArmadaPage({ vehicles }: { vehicles: Vehicle[] }) {
  const { locale, t } = useLocale();
  return (
    <div>
      <PageIntro title={t.pages.armada.title} sub={t.pages.armada.sub} />
      <FleetSection vehicles={vehicles} withHead={false} />
      <NextStep
        text={locale === "en" ? "See which vehicle is free on your date." : "Cek mobil mana yang kosong di tanggal Anda."}
        cta={locale === "en" ? "Check dates" : "Cek jadwal"}
        href="/booking"
      />
    </div>
  );
}

export function FaqPage() {
  const { locale, t } = useLocale();
  return (
    <div>
      <PageIntro title={t.pages.faq.title} sub={t.pages.faq.sub} narrow />
      <FaqSection />
      <NextStep
        text={locale === "en" ? "Ready to pick a date?" : "Siap pilih tanggal?"}
        cta={locale === "en" ? "Check dates" : "Cek jadwal"}
        href="/booking"
      />
    </div>
  );
}
