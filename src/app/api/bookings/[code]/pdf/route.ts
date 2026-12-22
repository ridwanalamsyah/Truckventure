import { tripVehicle } from "@/lib/fleet";
import { NextRequest, NextResponse } from "next/server";
import { expireOverdueHolds, readDb } from "@/lib/store";
import { renderEticketPdfBuffer } from "@/lib/eticket-pdf";
import { getCurrentAdminUser } from "@/lib/auth";
import { clientIp, phoneMatchesLast4, rateLimit, tooMany } from "@/lib/security";
import type { Locale } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  // Staff skip the limit; everyone else is limited before we say whether a code exists
  const staff = await getCurrentAdminUser();
  if (!staff) {
    const limit = await rateLimit(`pdf:${clientIp(req)}`, 20, 10 * 60 * 1000);
    if (!limit.ok) return tooMany(limit.retryAfterSec);
  }
  await expireOverdueHolds();
  const { code } = await context.params;
  const last4 = (req.nextUrl.searchParams.get("last4") || "").trim();
  const langParam = req.nextUrl.searchParams.get("lang");
  const locale: Locale = langParam === "en" ? "en" : "id";

  const db = await readDb();
  const booking = db.bookings.find((b) => b.booking_code.toUpperCase() === code.toUpperCase());

  // Guests prove ownership with the last 4 digits of their WhatsApp number; signed-in staff don't need to.
  // Unknown code and wrong digits get the same answer, so the response says nothing about which codes exist.
  if (!booking || (!staff && !phoneMatchesLast4(booking.customer_phone, last4))) {
    return NextResponse.json({ error: "Booking tidak ditemukan atau nomor WA tidak cocok." }, { status: 404 });
  }

  const pkg = db.packages.find((p) => p.id === booking.package_id);
  const vehicle = tripVehicle(booking, db.vehicles);
  if (!pkg || !vehicle) {
    return NextResponse.json({ error: "Data paket/armada tidak lengkap." }, { status: 500 });
  }

  const addons = db.booking_addons.filter((a) => a.booking_id === booking.id);
  const crew = booking.crew_id ? db.users_profiles.find((u) => u.id === booking.crew_id) : null;

  const pdfBuffer = await renderEticketPdfBuffer({
    booking,
    pkg,
    vehicle,
    addons,
    crewName: crew?.full_name ?? null,
    settings: db.site_settings,
    locale,
  });

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="TRUCKVENTURE-${booking.booking_code}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
