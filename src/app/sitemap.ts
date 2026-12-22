import type { MetadataRoute } from "next";
import { readDb } from "@/lib/store";

// Built on request, not at deploy time: the build must not depend on the database
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, changeFrequency: "weekly", priority: 1.0 },
    { url: `${siteUrl}/paket`, changeFrequency: "weekly", priority: 0.95 },
    { url: `${siteUrl}/armada`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/faq`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/booking`, changeFrequency: "daily", priority: 0.9 },
    { url: `${siteUrl}/cek-booking`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/corporate`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/voucher`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/field-notes`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/syarat-ketentuan`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${siteUrl}/links`, changeFrequency: "monthly", priority: 0.5 },
  ];

  const notes = await readDb()
    .then((db) => db.field_notes)
    .catch(() => []);
  const blogRoutes: MetadataRoute.Sitemap = notes
    .filter((n) => n.is_published)
    .map((n) => ({
      url: `${siteUrl}/field-notes/${n.slug}`,
      lastModified: new Date(n.published_at),
      changeFrequency: "monthly",
      priority: 0.75,
    }));

  return [...staticRoutes, ...blogRoutes];
}
