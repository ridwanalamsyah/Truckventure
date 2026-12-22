/**
 * Writes small WebP copies of the official car and logo files into public/media/opt.
 * Run it again after replacing one of the source files: node scripts/optimize-images.mjs
 * Same picture, same colours; only the size changes. The widths must match optimized()
 * calls in src (see src/lib/media.ts).
 */
import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const JOBS = {
  "media/hilux_official.png": [128, 256, 384, 640, 828],
  "media/jimny_official.png": [128, 256, 384, 640],
  "brand/logo_e_mark.png": [48, 96],
  "brand/logo_e_outro.png": [128, 256, 384],
};

await mkdir("public/media/opt", { recursive: true });
for (const [src, widths] of Object.entries(JOBS)) {
  const name = src.split("/").pop().replace(".png", "");
  for (const w of widths) {
    await sharp(`public/${src}`).resize(w).webp({ quality: 84, alphaQuality: 95 }).toFile(`public/media/opt/${name}-${w}.webp`);
  }
}
