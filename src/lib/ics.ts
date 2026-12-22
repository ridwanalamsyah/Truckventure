import { tripVehicle } from "@/lib/fleet";
import { getDict } from "./i18n";
import { packageDays } from "./dates";
import type { Booking, Package, SiteSettings, Vehicle } from "./types";

function escapeIcsText(input: string): string {
  return input
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function toIcsDate(dateStr: string): string {
  return dateStr.replace(/-/g, "");
}

function addDaysIcs(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10).replace(/-/g, "");
}

function toIcsTimestamp(iso: string): string {
  return iso.replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

export function generateIcsCalendarFeed(params: {
  bookings: Booking[];
  packages: Package[];
  vehicles: Vehicle[];
  settings: SiteSettings;
  calendarName?: string;
}): string {
  const { bookings, packages, vehicles, settings, calendarName } = params;
  const activeBookings = bookings.filter((b) =>
    ["dp_confirmed", "paid", "completed", "waiting_verification"].includes(b.status)
  );

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TRUCKVENTURE//Overland Bandung Schedule//ID",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(calendarName || "TRUCKVENTURE · Overland Bandung")}`,
    "X-WR-TIMEZONE:Asia/Jakarta",
  ];

  const dtstamp = toIcsTimestamp(new Date().toISOString());

  for (const b of activeBookings) {
    const pkg = packages.find((p) => p.id === b.package_id);
    const veh = tripVehicle(b, vehicles);
    const dtStart = toIcsDate(b.trip_date);
    const dtEnd = addDaysIcs(b.trip_date, packageDays(pkg));

    const summary = `[${veh?.short_name || "4x4"}] ${b.booking_code} — ${b.customer_name} (${b.pax_count} orang)`;
    const description = [
      `Paket: ${pkg?.title_id || b.package_id}`,
      `Mobil: ${veh?.name || b.vehicle_id}${veh?.plate_number ? ` (${veh.plate_number})` : ""}`,
      `Status: ${getDict("id").statusLabels[b.status]}`,
      `WA Tamu: ${b.customer_phone}`,
      `Kontak Darurat: ${b.emergency_contact}`,
      b.dietary_notes ? `Catatan Makanan: ${b.dietary_notes}` : "",
      settings.meeting_point_maps_url ? `Maps: ${settings.meeting_point_maps_url}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    lines.push(
      "BEGIN:VEVENT",
      `UID:${b.booking_code.toLowerCase()}@truckventure.id`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${dtStart}`,
      `DTEND;VALUE=DATE:${dtEnd}`,
      `SUMMARY:${escapeIcsText(summary)}`,
      `LOCATION:${escapeIcsText(settings.meeting_point_name)}`,
      `DESCRIPTION:${escapeIcsText(description)}`,
      "STATUS:CONFIRMED",
      "END:VEVENT"
    );
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
