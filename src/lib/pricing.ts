import type { Locale, Package, PriceUnit } from "./types";

/** Packages are priced per guest unless the admin marks them as a flat group price. */
export function priceUnitOf(pkg: Pick<Package, "price_unit">): PriceUnit {
  return pkg.price_unit === "group" ? "group" : "pax";
}

/** Package line total for a booking: unit price × guests, or the flat group price. */
export function packageTotal(pkg: Pick<Package, "price_unit">, unitPrice: number, pax: number): number {
  return priceUnitOf(pkg) === "group" ? unitPrice : unitPrice * Math.max(1, pax);
}

/** Lowest advertised price (used for "from" labels). */
export function fromPrice(pkg: Pick<Package, "base_price_weekday" | "base_price_weekend">): number {
  return Math.min(pkg.base_price_weekday, pkg.base_price_weekend);
}

export function unitSuffix(pkg: Pick<Package, "price_unit">, locale: Locale): string {
  if (priceUnitOf(pkg) === "group") return locale === "en" ? "/ group" : "/ rombongan";
  return locale === "en" ? "/ guest" : "/ orang";
}

/** Compact rupiah: Rp 400K, Rp 1,45 jt (IDR 400K, IDR 1.45M in English). */
export function shortIDR(n: number, locale: Locale): string {
  if (n >= 1_000_000) {
    const v = (n / 1_000_000).toLocaleString(locale === "en" ? "en-US" : "id-ID", { maximumFractionDigits: 2 });
    return locale === "en" ? `IDR ${v}M` : `Rp ${v} jt`;
  }
  return locale === "en" ? `IDR ${Math.round(n / 1000)}K` : `Rp ${Math.round(n / 1000)}K`;
}
