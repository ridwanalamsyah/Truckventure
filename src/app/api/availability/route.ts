import { NextRequest, NextResponse } from "next/server";
import { expireOverdueHolds, isDateBlockedForVehicle, readDb } from "@/lib/store";
import { isWeekendOrHighSeason } from "@/lib/i18n";

export async function GET(req: NextRequest) {
  await expireOverdueHolds();
  const db = readDb();
  const date = req.nextUrl.searchParams.get("date");

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "Format tanggal harus YYYY-MM-DD." }, { status: 400 });
  }

  const vehicles = db.vehicles.map((v) => {
    const check = isDateBlockedForVehicle(db, v.id, date);
    return {
      id: v.id,
      name: v.name,
      short_name: v.short_name,
      plate_number: v.plate_number,
      capacity: v.capacity,
      image_url: v.image_url,
      tagline_id: v.tagline_id,
      tagline_en: v.tagline_en,
      available: check.available,
      reason: check.reason ?? null,
    };
  });

  const anyAvailable = vehicles.some((v) => v.available);

  return NextResponse.json({
    date,
    is_weekend: isWeekendOrHighSeason(date),
    any_available: anyAvailable,
    vehicles,
  });
}
