import { NextRequest, NextResponse } from "next/server";
import { expireOverdueHolds, readDb } from "@/lib/store";
import { renderEticketPdfBuffer } from "@/lib/eticket-pdf";
import type { Locale } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  await expireOverdueHolds();
  const { code } = await context.params;
  const last4 = (req.nextUrl.searchParams.get("last4") || "").trim();
  const langParam = req.nextUrl.searchParams.get("lang");
  const locale: Locale = langParam === "en" ? "en" : "id";

  const db = readDb();
  const booking = db.bookings.find((b) => b.booking_code.toUpperCase() === code.toUpperCase());

  if (!booking) {
    return NextResponse.json({ error: "Booking tidak ditemukan." }, { status: 404 });
  }

  // Require matching last 4 digits for public download (unless skipped by internal preview)
  const digits = booking.customer_phone.replace(/\D/g, "");
  if (last4 && !digits.endsWith(last4.replace(/\D/g, ""))) {
    return NextResponse.json({ error: "Verifikasi nomor WA tidak cocok." }, { status: 403 });
  }

  const pkg = db.packages.find((p) => p.id === booking.package_id);
  const vehicle = db.vehicles.find((v) => v.id === booking.vehicle_id);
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
