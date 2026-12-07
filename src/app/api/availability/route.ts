import { NextRequest, NextResponse } from "next/server";
import { expireOverdueHolds, isDateBlockedForVehicle, readDb } from "@/lib/store";
import { isWeekendOrHighSeason } from "@/lib/i18n";

export async function GET(req: NextRequest) {
  await expireOverdueHolds();
  const db = readDb();
  const date = req.nextUrl.searchParams.get("date");
  const month = req.nextUrl.searchParams.get("month");

  // Month overview for the booking calendar: free-vehicle count per day.
  if (month) {
    if (!/^\d{4}-\d{2}$/.test(month)) {
      return NextResponse.json({ error: "Format bulan harus YYYY-MM." }, { status: 400 });
    }
    const [y, m] = month.split("-").map(Number);
    const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const days: Record<string, { free: number; max_capacity: number; is_weekend: boolean }> = {};
    for (let d = 1; d <= daysInMonth; d++) {
      const ds = `${month}-${String(d).padStart(2, "0")}`;
      const free = db.vehicles.filter((v) => isDateBlockedForVehicle(db, v.id, ds).available);
      days[ds] = {
        free: free.length,
        max_capacity: free.reduce((mx, v) => Math.max(mx, v.capacity), 0),
        is_weekend: isWeekendOrHighSeason(ds),
      };
    }
    return NextResponse.json({ month, total_vehicles: db.vehicles.length, days });
  }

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
