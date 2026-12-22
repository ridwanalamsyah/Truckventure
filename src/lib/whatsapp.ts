import { formatIDR, formatTripDate } from "./i18n";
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
    `Halo Truckventure, saya sudah booking:`,
    `• Kode: ${booking.booking_code}`,
    `• Nama: ${booking.customer_name}`,
    `• Paket: ${pkg.title_id} (${booking.pax_count} orang)`,
    `• Mobil: ${vehicle.name}`,
    `• Tanggal: ${formatTripDate(booking.trip_date, "id")}`,
    `• Transfer: ${formatIDR(dueNow)} (${booking.payment_scheme === "dp" ? `DP ${settings.dp_percentage || 50}%` : "lunas"})`,
    ``,
    `Mohon dicek ya, terima kasih.`,
  ].join("\n");
  return buildWaLink(settings.wa_admin_number, msg);
}

export type AdminWaTemplateType = "confirm_payment" | "proof_rejected" | "balance_h2" | "briefing_h1" | "thankyou_h1";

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

  const date = formatTripDate(booking.trip_date, "id");
  const last4 = booking.customer_phone.replace(/\D/g, "").slice(-4);
  const statusUrl = `${site}/cek-booking?code=${encodeURIComponent(booking.booking_code)}&last4=${last4}`;
  const account = settings.bank_account_number
    ? `${settings.bank_name} ${settings.bank_account_number} a.n. ${settings.bank_account_holder}`
    : "";
  const link = (lines: (string | null)[]) => buildWaLink(booking.customer_phone, lines.filter((l) => l !== null).join("\n"));

  if (type === "confirm_payment") {
    return link([
      `Halo Kak ${booking.customer_name}, transfernya sudah kami terima. Jadwal Anda aman.`,
      ``,
      `${booking.booking_code} · ${pkg.title_id}`,
      `${date}, ${booking.pax_count} orang, ${vehicle.name}`,
      `Sudah diterima: ${formatIDR(booking.paid_amount)}`,
      remaining > 0 ? `Sisa: ${formatIDR(remaining)}, dilunasi paling lambat H-2` : `Status: lunas`,
      ``,
      `E-ticket: ${statusUrl}`,
    ]);
  }

  if (type === "proof_rejected") {
    return link([
      `Halo Kak ${booking.customer_name}, bukti transfer untuk ${booking.booking_code} belum bisa kami terima.`,
      booking.proof_rejected_reason ? `Alasannya: ${booking.proof_rejected_reason}` : null,
      ``,
      `Mohon unggah bukti yang baru di sini: ${statusUrl}`,
    ]);
  }

  if (type === "balance_h2") {
    return link([
      `Halo Kak ${booking.customer_name}, trip ${pkg.title_id} berangkat ${date} (${booking.booking_code}).`,
      ``,
      remaining > 0
        ? `Sisa pembayarannya *${formatIDR(remaining)}*${account ? `, transfer ke ${account}` : ""}. Buktinya diunggah di sini: ${statusUrl}`
        : `Pembayarannya sudah lunas.`,
      ``,
      `Kalau ada alergi makanan atau perubahan peserta, balas pesan ini ya.`,
    ]);
  }

  if (type === "briefing_h1") {
    // Trip Pack: everything the group needs for tomorrow in one message
    const start = clockTime(pkg.itinerary_json[0]?.time);
    const people = booking.participants ?? [];
    const missing = booking.pax_count - people.length;
    return link([
      `Halo Kak ${booking.customer_name}, besok kita berangkat.`,
      ``,
      `*${pkg.title_id}* (${booking.booking_code})`,
      `${date}${start ? `, kumpul jam ${start} WIB` : ""}`,
      `Titik kumpul: ${settings.meeting_point_name}`,
      settings.meeting_point_maps_url ? settings.meeting_point_maps_url : null,
      `Mobil: ${vehicle.name}${vehicle.plate_number ? ` (${vehicle.plate_number})` : ""}`,
      crewName ? `Driver: ${crewName}` : null,
      remaining > 0 ? `Sisa pembayaran: *${formatIDR(remaining)}*${account ? ` ke ${account}` : ""}` : `Pembayaran: lunas`,
      missing > 0 && booking.group_token ? `` : null,
      missing > 0 && booking.group_token
        ? `Masih ${missing} orang belum isi data peserta. Mohon diisi malam ini: ${site}/peserta/${booking.group_token}`
        : null,
      ``,
      `Bawa jaket hangat, baju ganti, sepatu atau sandal, obat pribadi, dan powerbank.`,
    ]);
  }

  return link([
    `Halo Kak ${booking.customer_name}, terima kasih sudah ikut trip bersama Truckventure.`,
    booking.gdrive_doc_url ? `Foto dan videonya ada di sini: ${booking.gdrive_doc_url}` : `Foto dan videonya sedang kami siapkan, linknya menyusul.`,
    ``,
    `Kalau ada waktu, boleh tulis ulasan singkat: ${site}/review?code=${encodeURIComponent(booking.booking_code)}`,
  ]);
}
