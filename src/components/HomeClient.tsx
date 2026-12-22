"use client";

import React from "react";
import { StickyMobileBar } from "./StickyMobileBar";
import { HeroSlides } from "./home/HeroSlides";
import { ClosingCta, FleetTeaser, PackagesTeaser, PhotosSection, StoriesSection, WhySection } from "./site/Sections";
import { fromPrice, priceUnitOf } from "@/lib/pricing";
import type { Package, Review, Vehicle } from "@/lib/types";

/** Home in order of what a guest asks: what is it, which trips, what does it look like, which car, who else went. */
export function HomeClient({ packages, vehicles, reviews }: { packages: Package[]; vehicles: Vehicle[]; reviews: Review[] }) {
  const perPerson = packages.filter((p) => priceUnitOf(p) === "pax").map(fromPrice);

  return (
    <div>
      <HeroSlides />
      <WhySection />
      <PackagesTeaser packages={packages} />
      <PhotosSection />
      <FleetTeaser vehicles={vehicles} />
      <StoriesSection reviews={reviews} />
      <ClosingCta />
      <StickyMobileBar fromPrice={perPerson.length ? Math.min(...perPerson) : null} />
    </div>
  );
}
