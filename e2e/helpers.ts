import type { APIRequestContext } from "@playwright/test";
import { E2E_PINS } from "../playwright.config";

let n = 10;
/** A fresh client address per call, so per-IP rate limits never mix tests up. */
export function ip(): Record<string, string> {
  n += 1;
  return { "x-real-ip": `10.77.${Math.floor(n / 250)}.${n % 250}` };
}

export const STAFF = {
  owner: { email: "owner@truckventure.id", pin: E2E_PINS.owner },
  cs: { email: "cs@truckventure.id", pin: E2E_PINS.cs },
  crew: { email: "crew@truckventure.id", pin: E2E_PINS.crew },
} as const;

/** Logs in and returns the session cookie header. */
export async function login(request: APIRequestContext, who: keyof typeof STAFF): Promise<string> {
  const res = await request.post("/api/admin/auth", { data: STAFF[who], headers: ip() });
  if (res.status() !== 200) throw new Error(`login ${who} failed: ${res.status()} ${await res.text()}`);
  const cookie = res.headers()["set-cookie"] || "";
  return cookie.split(";")[0];
}

/** A date n days from today (WIB), as YYYY-MM-DD. */
export function daysFromNow(days: number): string {
  const d = new Date(Date.now() + 7 * 3600_000 + days * 86400_000);
  return d.toISOString().slice(0, 10);
}

export function bookingBody(over: Record<string, unknown> = {}) {
  return {
    package_id: "pkg-halfday",
    vehicle_id: "veh-hilux-01",
    trip_date: daysFromNow(40),
    pax_count: 2,
    addon_ids: [],
    customer_name: "Tamu Uji",
    customer_phone: "081234561234",
    emergency_contact: "Ibu Uji 081200000000",
    waiver_signature_url: "Tamu Uji",
    payment_scheme: "dp",
    ...over,
  };
}
