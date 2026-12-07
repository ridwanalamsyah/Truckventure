import type { Package } from "./types";

/** Adds n days to a YYYY-MM-DD date string (calendar arithmetic, no time zones involved). */
export function addDaysStr(ds: string, n: number): string {
  const [y, m, d] = ds.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** How many calendar days a package keeps the vehicle out (a 2D1N camp: 2). */
export function packageDays(pkg: Pick<Package, "duration_days" | "slug"> | undefined | null): number {
  if (!pkg) return 1;
  if (pkg.duration_days && pkg.duration_days > 0) return Math.min(14, Math.round(pkg.duration_days));
  return /2d1n|2-hari|overnight/i.test(pkg.slug) ? 2 : 1;
}
