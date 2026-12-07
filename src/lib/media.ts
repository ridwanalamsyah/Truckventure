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

/** Scenic stills supplied by the owner (Drive asset folder). Three sizes per photo. */
export interface ScenePhoto {
  key: "ridge" | "camp" | "curug" | "track" | "kopi";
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
  ridge: photo("ridge", "Punggungan & kebun teh", "Ridges & tea estates"),
  camp: photo("camp", "Camp di bawah pinus", "Camp under the pines"),
  curug: photo("curug", "Singgah di curug", "A stop at the falls"),
  track: photo("track", "Jalur tanah berkabut", "Misty dirt tracks"),
  kopi: photo("kopi", "Kopi seduh pagi", "Slow coffee at dawn"),
} as const;

export const HERO_SLIDES: ScenePhoto[] = [PHOTOS.ridge, PHOTOS.camp, PHOTOS.curug, PHOTOS.track];

/** Package slug → mood photo */
export function packagePhoto(slug: string): ScenePhoto {
  if (slug.includes("half")) return PHOTOS.track;
  if (slug.includes("curug") || slug.includes("full")) return PHOTOS.curug;
  if (slug.includes("camp") || slug.includes("2d1n")) return PHOTOS.camp;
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
