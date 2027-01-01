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


export interface HeroMedia {
  video: string; // e.g. "/media/hero-loop.mp4"
  poster: string; // e.g. "/media/hero-poster.jpg"
  alt_id: string;
  alt_en: string;
}

export const HERO_MEDIA: HeroMedia | null = null;

/**
 * The one hero photo: a real frame from Truckventure's own camp footage (Reel cover in the
 * owner's Drive), cropped clear of the baked-in caption.
 */
export interface ScenePhoto {
  lg: string;
  sm: string;
  portrait: string;
}

export const HERO_PHOTO: ScenePhoto = {
  lg: "/media/photos/ridge-lg.jpg",
  sm: "/media/photos/ridge-sm.jpg",
  portrait: "/media/photos/ridge-portrait.jpg",
};

export const FLEET_IMAGES = {
  hilux: "/media/hilux_official.png",
  jimny: "/media/jimny_official.png",
  jimny_jangkrik: "/media/jimny_jangkrik_official.png",
} as const;

export function fleetImageFor(vehicleId: string): string {
  if (vehicleId.includes("jangkrik")) return FLEET_IMAGES.jimny_jangkrik;
  if (vehicleId.includes("jimny")) return FLEET_IMAGES.jimny;
  return FLEET_IMAGES.hilux;
}

/** Pixel size of each local image, so pages can reserve space before it loads. */
const SIZES: Record<string, [number, number]> = {
  "/media/hilux_official.png": [840, 360],
  "/media/jimny_official.png": [690, 370],
  "/media/jimny_jangkrik_official.png": [840, 440],
  "/brand/logo_e_mark.png": [448, 421],
  "/brand/logo_e_outro.png": [600, 562],
};

/**
 * Same picture, smaller bytes: WebP copies made by scripts/optimize-images.mjs. They are plain
 * files, so they work the same on every host and need no image service.
 */
export function optimized(src: string, widths: number[]): { src: string; srcSet: string; width?: number; height?: number } {
  const name = src.split("/").pop()!.replace(".png", "");
  const [width, height] = SIZES[src] ?? [];
  // jimny_official.png is 690px wide, so it has no larger copy
  const sizes = widths.filter((w) => !width || w <= width);
  const url = (w: number) => `/media/opt/${name}-${w}.webp`;
  return {
    src: url(sizes[sizes.length - 1]),
    srcSet: sizes.map((w) => `${url(w)} ${w}w`).join(", "),
    width,
    height,
  };
}

/** Frames from the owner's own trip photos, cropped clear of captions and people. */
const TRIP_PHOTOS = {
  "kebun-teh": [1080, 510],
  sungai: [1080, 784],
  curug: [1080, 766],
  senja: [1080, 790],
  "pangalengan-waraas": [1080, 675],
  "pangalengan-danau": [1080, 675],
} as const;
export type TripPhoto = keyof typeof TRIP_PHOTOS;

export function tripPhoto(name: TripPhoto) {
  const [width, height] = TRIP_PHOTOS[name];
  const url = (w: number) => `/media/photos/${name}-${w}.webp`;
  return { src: url(800), srcSet: [480, 800, 1080].map((w) => `${url(w)} ${w}w`).join(", "), width, height };
}

export function packagePhoto(packageId: string): TripPhoto {
  if (packageId === "pkg-waraas-jimny") return "pangalengan-waraas";
  if (packageId === "pkg-cibugel") return "kebun-teh";
  if (packageId === "pkg-halfday") return "sungai";
  if (packageId === "pkg-fullday") return "curug";
  if (packageId === "pkg-2d1n") return "pangalengan-danau";
  return "sungai";
}
