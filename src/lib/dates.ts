import type { Package } from "./types";

/** Adds n days to a YYYY-MM-DD date string (calendar arithmetic, no time zones involved). */
export function addDaysStr(ds: string, n: number): string {
  const [y, m, d] = ds.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** Today's date in Bandung (WIB, UTC+7) as YYYY-MM-DD. */
export function todayWib(now: Date = new Date()): string {
  return new Date(now.getTime() + 7 * 3600_000).toISOString().slice(0, 10);
}

/** How many calendar days a package keeps the vehicle out (a 2D1N camp: 2). */
export function packageDays(pkg: Pick<Package, "duration_days" | "slug"> | undefined | null): number {
  if (!pkg) return 1;
  if (pkg.duration_days && pkg.duration_days > 0) return Math.min(14, Math.round(pkg.duration_days));
  return /2d1n|2-hari|overnight/i.test(pkg.slug) ? 2 : 1;
}

/** "Hari 1 · 10:00" → "10:00": the clock time of an itinerary step, if it has one. */
export function clockTime(label: string | undefined | null): string | null {
  const m = label?.match(/(\d{1,2})[:.](\d{2})/);
  return m ? `${m[1].padStart(2, "0")}:${m[2]}` : null;
}
