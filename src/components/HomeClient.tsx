"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useLocale } from "./LocaleProvider";
import { StickyMobileBar } from "./StickyMobileBar";
import { HeroSlides } from "./home/HeroSlides";
import { Reveal } from "./ui/Reveal";
import { ClosingCta, PackagesTeaser, StoriesSection, WhySection } from "./site/Sections";
import type { Package, Review } from "@/lib/types";

/**
 * Home stays short: hero, why, the four trips, guest stories, call to action.
 * Full catalogue, fleet and FAQ each have their own page.
 */
export function HomeClient({ packages, reviews }: { packages: Package[]; reviews: Review[] }) {
  const { t } = useLocale();

  return (
    <div>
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

      <WhySection />
      <PackagesTeaser packages={packages} />
      <StoriesSection reviews={reviews} />

      {/* Where to go next */}
      <nav aria-label={t.nav.menu} className="border-t border-[var(--tv-border)]">
        <ul className="tv-container grid md:grid-cols-3">
          {[
            { href: "/armada", label: t.pages.fleetTeaser },
            { href: "/faq", label: t.pages.faqTeaser },
            { href: "/field-notes", label: t.nav.journal },
          ].map((l, i) => (
            <li key={l.href} className={i > 0 ? "border-t border-[var(--tv-border)] md:border-l md:border-t-0 md:pl-8" : ""}>
              <Link
                href={l.href}
                className="group flex min-h-[64px] items-center justify-between gap-4 text-[17px] text-[var(--tv-ink)] md:min-h-[88px] md:text-[19px]"
              >
                {l.label}
                <ArrowRight className="h-4 w-4 text-[var(--tv-ink-faint)] transition-transform duration-300 group-hover:translate-x-1 group-hover:text-[var(--tv-ink)] md:mr-8" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <ClosingCta />
      <StickyMobileBar />
    </div>
  );
}
