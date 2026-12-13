import type { Metadata } from "next";

export const SITE_NAME = "Truckventure Overland Bandung";
export const OG_IMAGE = { url: "/og.jpg", width: 1200, height: 630, alt: "Truckventure — private 4x4 overland, Bandung" };

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

/**
 * Title, description, canonical and share preview for one page. Next replaces `openGraph`
 * as a whole in child pages, so the share image is set here every time.
 */
export function pageMeta(path: string, title: string, description: string, opts: { type?: "website" | "article" } = {}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: opts.type ?? "website",
      siteName: SITE_NAME,
      locale: "id_ID",
      url: path,
      title: `${title} · ${SITE_NAME}`,
      description,
      images: [OG_IMAGE],
    },
    twitter: { card: "summary_large_image", title: `${title} · ${SITE_NAME}`, description, images: [OG_IMAGE.url] },
  };
}
