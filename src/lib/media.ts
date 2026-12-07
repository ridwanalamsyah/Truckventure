/**
 * Curated media manifest.
 *
 * Only list files that physically exist in /public. Sections that depend on field
 * footage or photos render automatically once entries are added here, and stay
 * hidden (no fake stock imagery) while the list is empty.
 *
 * Recommended source clips: truckventure-remotion/public/real_batch*, real_reel1.
 * Export hero loop as H.264 MP4, 1280px wide, 6–10 s, muted, < 3 MB, plus a JPG poster.
 */

export const PUBLIC_WA_NUMBER = "6281220001100";

export interface HeroMedia {
  video: string; // e.g. "/media/hero-loop.mp4"
  poster: string; // e.g. "/media/hero-poster.jpg"
  alt_id: string;
  alt_en: string;
}

export interface GalleryPhoto {
  src: string; // e.g. "/media/gallery-01.jpg"
  w: number;
  h: number;
  caption_id: string;
  caption_en: string;
}

export const HERO_MEDIA: HeroMedia | null = null;

/**
 * Real frames from Truckventure's own trip footage (Reel covers in the owner's Drive),
 * cropped clear of the baked-in captions. No stock or generated imagery.
 */
export interface ScenePhoto {
  key: "ridge" | "dusk" | "trail" | "pov";
  lg: string;
  sm: string;
  portrait: string;
  caption_id: string;
  caption_en: string;
}

const photo = (key: ScenePhoto["key"], caption_id: string, caption_en: string): ScenePhoto => ({
  key,
  lg: `/media/photos/${key}-lg.jpg`,
  sm: `/media/photos/${key}-sm.jpg`,
  portrait: `/media/photos/${key}-portrait.jpg`,
  caption_id,
  caption_en,
});

export const PHOTOS = {
  ridge: photo("ridge", "Sunset dari camp, 1.425 MDPL", "Sunset from camp, 1,425 MASL"),
  dusk: photo("dusk", "Lepas magrib di punggungan", "Dusk over the ridges"),
  trail: photo("trail", "Jalur tanah di hutan Bandung Utara", "Dirt track through the north Bandung forest"),
  pov: photo("pov", "Hilux kami di tanjakan batu", "Our Hilux on a rocky climb"),
} as const;

/** Hero shows the place, not the cars. */
export const HERO_SLIDES: ScenePhoto[] = [PHOTOS.ridge, PHOTOS.dusk];

/** Package slug → frame from that kind of trip */
export function packagePhoto(slug: string): ScenePhoto {
  if (slug.includes("half")) return PHOTOS.trail;
  if (slug.includes("curug") || slug.includes("full")) return PHOTOS.pov;
  if (slug.includes("camp") || slug.includes("2d1n")) return PHOTOS.dusk;
  return PHOTOS.ridge;
}

export const GALLERY: GalleryPhoto[] = [];

export const FLEET_IMAGES = {
  hilux: "/media/hilux_official.png",
  jimny: "/media/jimny_official.png",
} as const;

export function fleetImageFor(vehicleId: string): string {
  return vehicleId.includes("jimny") ? FLEET_IMAGES.jimny : FLEET_IMAGES.hilux;
}
