import React from "react";
import { expireOverdueHolds, readDb } from "@/lib/store";
import { HomeClient } from "@/components/HomeClient";
import { siteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await expireOverdueHolds();
  const db = await readDb();
  const packages = db.packages.filter((p) => p.is_active).sort((a, b) => a.sort_order - b.sort_order);
  const approvedReviews = db.reviews.filter((r) => r.status === "approved").slice(0, 6);
  const s = db.site_settings;
  const url = siteUrl();

  // Structured data so search engines show this as a local tour business with its trips
  const prices = packages.flatMap((p) => [p.base_price_weekday, p.base_price_weekend]).filter((n) => n > 0);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    name: "Truckventure Overland Bandung",
    url,
    image: `${url}/og.jpg`,
    logo: `${url}/brand/logo_e_outro.png`,
    telephone: s.wa_admin_number ? `+${s.wa_admin_number}` : undefined,
    address: { "@type": "PostalAddress", addressLocality: "Bandung", addressRegion: "Jawa Barat", addressCountry: "ID" },
    areaServed: "Bandung",
    priceRange: prices.length ? `Rp ${Math.min(...prices).toLocaleString("id-ID")} – Rp ${Math.max(...prices).toLocaleString("id-ID")}` : undefined,
    makesOffer: packages.map((p) => ({
      "@type": "Offer",
      priceCurrency: "IDR",
      price: p.base_price_weekday,
      url: `${url}/booking?pkg=${p.slug}`,
      itemOffered: { "@type": "TouristTrip", name: p.title_id, description: p.summary_id },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        // JSON only, with "<" escaped so text from the CMS cannot close the tag
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <HomeClient packages={packages} vehicles={db.vehicles} reviews={approvedReviews} />
    </>
  );
}
