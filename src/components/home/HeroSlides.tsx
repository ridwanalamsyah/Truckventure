"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useLocale } from "../LocaleProvider";
import { HERO_MEDIA, HERO_SLIDES } from "@/lib/media";

const INTERVAL = 6000;

/**
 * Full-bleed photo hero. Slides cross-fade with a slow push-in; the dots are real
 * controls (pause on interaction), not decoration. If a field-footage loop is
 * configured in HERO_MEDIA it takes over the stage.
 */
export function HeroSlides() {
  const { locale, t } = useLocale();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (HERO_MEDIA || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % HERO_SLIDES.length), INTERVAL);
    return () => window.clearInterval(id);
  }, [paused]);

  const slide = HERO_SLIDES[i];

  return (
    <section className="tv-hero relative isolate overflow-hidden bg-[var(--tv-ink)] text-[var(--tv-canvas)]">
      {/* Stage */}
      <div className="absolute inset-0 -z-10" aria-hidden>
        {HERO_MEDIA ? (
          <video
            className="h-full w-full object-cover"
            src={HERO_MEDIA.video}
            poster={HERO_MEDIA.poster}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
          />
        ) : (
          HERO_SLIDES.map((s, n) => (
            <picture key={s.key} className={`tv-hero-slide ${n === i ? "is-on" : ""}`}>
              <source media="(max-width: 640px)" srcSet={s.portrait} />
              <source media="(max-width: 1100px)" srcSet={s.sm} />
              <img
                src={s.lg}
                alt=""
                loading={n === 0 ? "eager" : "lazy"}
                fetchPriority={n === 0 ? "high" : "auto"}
                className="h-full w-full object-cover"
              />
            </picture>
          ))
        )}
        {/* Legibility scrim — ink only, bottom-weighted */}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(22,26,24,0.5)_0%,rgba(22,26,24,0)_26%,rgba(22,26,24,0.1)_55%,rgba(22,26,24,0.8)_100%)]" />
      </div>

      <div className="tv-container flex h-full flex-col justify-end pb-8 pt-24 md:pb-14">
        <p className="tv-hero-in text-[13px] tracking-[0.01em] text-[rgba(248,246,241,0.82)]" style={{ animationDelay: "80ms" }}>
          {t.hero.eyebrow}
        </p>
        <h1
          className="tv-hero-in mt-3 max-w-[12ch] text-[44px] font-medium leading-[1.02] tracking-[-0.035em] sm:text-[64px] lg:text-[88px]"
          style={{ animationDelay: "160ms" }}
        >
          {t.hero.title}
        </h1>
        <p
          className="tv-hero-in mt-4 max-w-[38ch] text-[16px] leading-relaxed text-[rgba(248,246,241,0.88)] md:text-[18px]"
          style={{ animationDelay: "260ms" }}
        >
          {t.hero.subShort}
        </p>

        <div className="tv-hero-in mt-7 flex flex-wrap items-center gap-x-6 gap-y-3" style={{ animationDelay: "360ms" }}>
          <Link
            href="/booking"
            className="inline-flex min-h-[52px] items-center gap-2 rounded-full bg-[var(--tv-canvas)] px-6 text-[15px] font-medium text-[var(--tv-ink)] transition-transform active:scale-[0.98]"
          >
            {t.hero.ctaShort}
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/paket"
            className="inline-flex min-h-[44px] items-center text-[15px] underline decoration-[rgba(248,246,241,0.5)] underline-offset-[6px] hover:decoration-[var(--tv-canvas)]"
          >
            {t.hero.ctaSecondary}
          </Link>
        </div>

        {/* Slide controls + caption */}
        {!HERO_MEDIA && (
          <div className="mt-8 flex items-center justify-between gap-4 border-t border-[rgba(248,246,241,0.22)] pt-3">
            <p className="text-[13px] text-[rgba(248,246,241,0.78)]" aria-live="polite">
              {locale === "en" ? slide.caption_en : slide.caption_id}
            </p>
            <div className="flex">
              {HERO_SLIDES.map((s, n) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => {
                    setI(n);
                    setPaused(true);
                  }}
                  aria-label={`${t.hero.slide} ${n + 1}`}
                  aria-current={n === i}
                  className="flex h-11 w-9 items-center justify-center"
                >
                  <span
                    className={`block h-[3px] rounded-full transition-all duration-500 ${
                      n === i ? "w-6 bg-[var(--tv-canvas)]" : "w-3 bg-[rgba(248,246,241,0.45)]"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
