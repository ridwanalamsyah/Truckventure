import { NextRequest, NextResponse } from "next/server";
import { expireOverdueHolds, mutateDb, readDb } from "@/lib/store";

function phoneMatchesLast4(phone: string, last4: string): boolean {
  const digits = phone.replace(/\D/g, "");
  return digits.endsWith(last4.replace(/\D/g, "")) && last4.replace(/\D/g, "").length === 4;
}

export async function GET(req: NextRequest) {
  await expireOverdueHolds();
  const code = (req.nextUrl.searchParams.get("code") || "").trim().toUpperCase();
  const last4 = (req.nextUrl.searchParams.get("last4") || "").trim();

  if (!code || last4.length !== 4) {
    return NextResponse.json({ error: "Masukkan Kode Booking dan 4 digit akhir No. WA." }, { status: 400 });
  }

  const db = readDb();
  const booking = db.bookings.find(
    (b) => b.booking_code.toUpperCase() === code && phoneMatchesLast4(b.customer_phone, last4)
  );

  if (!booking) {
    return NextResponse.json({ error: "Booking tidak ditemukan." }, { status: 404 });
  }

  const pkg = db.packages.find((p) => p.id === booking.package_id) ?? null;
  const vehicle = db.vehicles.find((v) => v.id === booking.vehicle_id) ?? null;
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
    settings: db.site_settings,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const code = String(body.booking_code || "").trim().toUpperCase();
    const last4 = String(body.last4 || "").trim();
    const requestedDate = String(body.requested_date || "").trim();
    const reason = String(body.reason || "").trim();

    if (!code || last4.length !== 4 || !/^\d{4}-\d{2}-\d{2}$/.test(requestedDate)) {
      return NextResponse.json({ error: "Data reschedule tidak lengkap." }, { status: 400 });
    }

    const updated = await mutateDb((state) => {
      const booking = state.bookings.find(
        (b) => b.booking_code.toUpperCase() === code && phoneMatchesLast4(b.customer_phone, last4)
      );
      if (!booking) throw new Error("Booking tidak ditemukan.");
      booking.reschedule_requested_date = requestedDate;
      booking.reschedule_reason = reason || "Permintaan tamu via Cek Booking";
      return booking;
    });

    return NextResponse.json({ booking: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal mengajukan reschedule.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
