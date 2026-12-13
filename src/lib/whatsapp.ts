import { formatIDR } from "./i18n";
import { clockTime } from "./dates";
import type { Booking, Package, SiteSettings, Vehicle } from "./types";

function normalizeWaPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("62")) return digits;
  return `62${digits}`;
}

export function buildWaLink(phone: string, text: string): string {
  return `https://wa.me/${normalizeWaPhone(phone)}?text=${encodeURIComponent(text)}`;
}

export function buildCustomerConfirmToAdminWa(params: {
  booking: Booking;
  pkg: Package;
  vehicle: Vehicle;
  dueNow: number;
  settings: SiteSettings;
}): string {
  const { booking, pkg, vehicle, dueNow, settings } = params;
  const msg = [
    `Halo Admin Truckventure, saya sudah booking & upload bukti transfer:`,
    `• Kode Booking: ${booking.booking_code}`,
    `• Nama: ${booking.customer_name}`,
    `• Paket: ${pkg.title_id} (${booking.pax_count} orang)`,
    `• Armada: ${vehicle.name}`,
    `• Tanggal: ${booking.trip_date}`,
    `• Skema: ${booking.payment_scheme === "dp" ? `DP ${settings.dp_percentage || 30}%` : "Lunas"} (${formatIDR(dueNow)})`,
    ``,
    `Mohon bantu verifikasi ya. Terima kasih!`,
  ].join("\n");
  return buildWaLink(settings.wa_admin_number, msg);
}

export type AdminWaTemplateType = "confirm_payment" | "balance_h2" | "briefing_h1" | "thankyou_h1";

export function buildAdminWaTemplate(params: {
  type: AdminWaTemplateType;
  booking: Booking;
  pkg: Package;
  vehicle: Vehicle;
  crewName?: string;
  settings: SiteSettings;
  /** Public site origin for links (the admin passes window.location.origin) */
  siteUrl?: string;
}): string {
  const { type, booking, pkg, vehicle, crewName, settings } = params;
  const site = params.siteUrl || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const remaining = Math.max(0, booking.total_amount - booking.paid_amount);

  if (type === "confirm_payment") {
    const label = booking.status === "paid" ? "LUNAS" : "DP TERVERIFIKASI";
    const text = [
      `Halo Kak ${booking.customer_name}! Pembayaran ${label} untuk trip *TRUCKVENTURE · Overland Bandung* sudah kami terima.`,
      ``,
      `Kode Booking: ${booking.booking_code}`,
      `Paket: ${pkg.title_id} (${booking.pax_count} pax)`,
      `Armada: ${vehicle.name}`,
      `Tanggal: ${booking.trip_date}`,
      ``,
      `E-Ticket & Invoice PDF bisa diunduh kapan saja di halaman Cek Booking. Sampai jumpa di dataran tinggi Bandung!`,
    ].join("\n");
    return buildWaLink(booking.customer_phone, text);
  }

  if (type === "balance_h2") {
    const text = [
      `Halo Kak ${booking.customer_name}, pengingat santai H-2 untuk trip *${pkg.title_id}* tanggal *${booking.trip_date}* (${booking.booking_code}).`,
      remaining > 0
        ? `Sisa pelunasan sebesar *${formatIDR(remaining)}* bisa ditransfer ke ${settings.bank_name} ${settings.bank_account_number} a.n. ${settings.bank_account_holder}.`
        : `Pembayaran sudah LUNAS, tinggal bersiap berangkat!`,
      ``,
      `Kalau ada info alergi makanan atau perubahan titik jemput, kabari kami di sini ya.`,
    ].join("\n");
    return buildWaLink(booking.customer_phone, text);
  }

  if (type === "briefing_h1") {
    // Trip Pack: everything the group needs for tomorrow in one message
    const start = clockTime(pkg.itinerary_json[0]?.time);
    const people = booking.participants ?? [];
    const missing = booking.pax_count - people.length;
    const text = [
      `Halo Kak ${booking.customer_name}! Besok kita jalan. Ini Trip Pack untuk *${booking.booking_code}*:`,
      ``,
      `*${pkg.title_id}* · ${booking.trip_date}${start ? ` · kumpul ${start} WIB` : ""}`,
      `• Titik kumpul: ${settings.meeting_point_name}`,
      `• Maps: ${settings.meeting_point_maps_url}`,
      `• Armada: ${vehicle.name} (${vehicle.plate_number})`,
      `• Driver/guide: ${crewName || "Kru Truckventure"}`,
      `• Peserta: ${people.length}/${booking.pax_count} terdata${people.length ? ` (${people.map((p) => p.name.split(" ")[0]).join(", ")})` : ""}`,
      missing > 0 && booking.group_token
        ? `  Masih ${missing} orang belum isi data, mohon isi malam ini: ${site}/peserta/${booking.group_token}`
        : null,
      remaining > 0
        ? `• Sisa pelunasan: *${formatIDR(remaining)}* (${settings.bank_name} ${settings.bank_account_number} a.n. ${settings.bank_account_holder})`
        : `• Pembayaran: lunas`,
      ``,
      `Bawa: jaket hangat, baju ganti, sepatu/sandal gunung, obat pribadi, dan powerbank.`,
      `E-ticket: ${site}/cek-booking?code=${encodeURIComponent(booking.booking_code)}`,
      ``,
      `Istirahat yang cukup, sampai ketemu besok!`,
    ]
      .filter((l) => l !== null)
      .join("\n");
    return buildWaLink(booking.customer_phone, text);
  }

  const reviewUrl = `${site}/review?code=${encodeURIComponent(booking.booking_code)}`;
  const text = [
    `Terima kasih banyak Kak ${booking.customer_name} sudah overland bareng *TRUCKVENTURE · Overland Bandung* (${booking.booking_code})!`,
    booking.gdrive_doc_url
      ? `Link Google Drive dokumentasi foto/video trip: ${booking.gdrive_doc_url}`
      : `Dokumentasi foto/video sedang kami siapkan dan segera kami kirim link Google Drive-nya.`,
    ``,
    `Kalau berkenan, boleh bantu tulis ulasan singkat untuk perjalanan kemarin lewat link ini ya: ${reviewUrl}`,
    `Sampai jumpa di jalur berikutnya — Beyond the Paved!`,
  ].join("\n");
  return buildWaLink(booking.customer_phone, text);
}
