import { tripVehicle } from "@/lib/fleet";
import { NextRequest, NextResponse } from "next/server";
import { clientIp, phoneMatchesLast4, rateLimit, tooMany } from "@/lib/security";
import { addDaysStr, packageDays, todayWib } from "@/lib/dates";
import { expireOverdueHolds, isDateBlockedForBooking, mutateDb, readDb, publicSettings } from "@/lib/store";

const LOOKUP_LIMIT = 10;
const LOOKUP_WINDOW_MS = 10 * 60 * 1000;

export async function GET(req: NextRequest) {
  const limit = await rateLimit(`lookup:${clientIp(req)}`, LOOKUP_LIMIT, LOOKUP_WINDOW_MS);
  if (!limit.ok) return tooMany(limit.retryAfterSec);
  await expireOverdueHolds();
  const code = (req.nextUrl.searchParams.get("code") || "").trim().toUpperCase();
  const last4 = (req.nextUrl.searchParams.get("last4") || "").trim();

  if (!code || last4.length !== 4) {
    return NextResponse.json({ error: "Masukkan Kode Booking dan 4 digit akhir No. WA." }, { status: 400 });
  }

  const db = await readDb();
  const booking = db.bookings.find(
    (b) => b.booking_code.toUpperCase() === code && phoneMatchesLast4(b.customer_phone, last4)
  );

  if (!booking) {
    return NextResponse.json({ error: "Booking tidak ditemukan." }, { status: 404 });
  }

  const pkg = db.packages.find((p) => p.id === booking.package_id) ?? null;
  const vehicle = tripVehicle(booking, db.vehicles) ?? null;
  const crew = booking.crew_id ? db.users_profiles.find((u) => u.id === booking.crew_id) ?? null : null;
  const addons = db.booking_addons.filter((a) => a.booking_id === booking.id);
  const payments = db.payments.filter((p) => p.booking_id === booking.id);

  return NextResponse.json({
    booking,
    package: pkg,
    vehicle,
    crew: crew ? { full_name: crew.full_name, phone: crew.phone } : null,
    addons,
    payments,
    settings: publicSettings(db.site_settings),
  });
}

export async function POST(req: NextRequest) {
  const limit = await rateLimit(`lookup:${clientIp(req)}`, LOOKUP_LIMIT, LOOKUP_WINDOW_MS);
  if (!limit.ok) return tooMany(limit.retryAfterSec);
  try {
    const body = await req.json();
    const code = String(body.booking_code || "").trim().toUpperCase();
    const last4 = String(body.last4 || "").trim();
    const requestedDate = String(body.requested_date || "").trim();
    const reason = String(body.reason || "").trim().slice(0, 300);

    if (!code || last4.length !== 4 || !/^\d{4}-\d{2}-\d{2}$/.test(requestedDate)) {
      return NextResponse.json({ error: "Isi tanggal barunya dulu." }, { status: 400 });
    }

    const today = todayWib();
    const lastFreeDay = addDaysStr(today, 3);

    const updated = await mutateDb((state) => {
      const booking = state.bookings.find(
        (b) => b.booking_code.toUpperCase() === code && phoneMatchesLast4(b.customer_phone, last4)
      );
      if (!booking) throw new Error("Booking tidak ditemukan.");
      if (["cancelled", "expired", "completed"].includes(booking.status)) {
        throw new Error("Booking ini sudah tidak aktif.");
      }
      if (booking.trip_date < lastFreeDay) {
        throw new Error("Ganti tanggal hanya bisa sampai H-3. Hubungi kami lewat WhatsApp.");
      }
      if (requestedDate <= today || requestedDate === booking.trip_date) {
        throw new Error("Pilih tanggal lain yang akan datang.");
      }
      const pkg = state.packages.find((p) => p.id === booking.package_id);
      const free = isDateBlockedForBooking(state, booking, requestedDate, new Date(), {
        days: packageDays(pkg),
        excludeBookingId: booking.id,
      });
      if (!free.available) throw new Error("Mobil Anda sudah terisi di tanggal itu. Pilih tanggal lain.");
      booking.reschedule_requested_date = requestedDate;
      booking.reschedule_reason = reason || "Permintaan tamu via Cek Booking";
      return booking;
    });

    return NextResponse.json({ booking: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Permintaan gagal dikirim.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
