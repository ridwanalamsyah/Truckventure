import { convoyOf } from "@/lib/fleet";
import { NextRequest, NextResponse } from "next/server";
import { expireOverdueHolds, isDateBlockedForBooking, packageDays, readDb } from "@/lib/store";
import { isWeekendOrHighSeason } from "@/lib/i18n";

export async function GET(req: NextRequest) {
  await expireOverdueHolds();
  const db = await readDb();
  const date = req.nextUrl.searchParams.get("date");
  const month = req.nextUrl.searchParams.get("month");
  // Optional package (id or slug): a 2-day camp needs the vehicle free on both days
  const pkgKey = req.nextUrl.searchParams.get("package");
  const pkg = pkgKey ? db.packages.find((p) => p.id === pkgKey || p.slug === pkgKey) : null;
  const days = packageDays(pkg);
  const now = new Date();
  // A convoy trip is free only when every car is, so it is offered as one entry
  const convoy = Boolean(pkg?.all_vehicles) && db.vehicles.length > 0;
  const options = convoy ? [convoyOf(db.vehicles)] : db.vehicles;
  const checkOn = (id: string, ds: string) =>
    isDateBlockedForBooking(db, { vehicle_id: id, all_vehicles: convoy }, ds, now, { days });

  // Month overview for the booking calendar: free-vehicle count per day.
  if (month) {
    if (!/^\d{4}-\d{2}$/.test(month)) {
      return NextResponse.json({ error: "Format bulan harus YYYY-MM." }, { status: 400 });
    }
    const [y, m] = month.split("-").map(Number);
    const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const dayMap: Record<string, { free: number; max_capacity: number; is_weekend: boolean }> = {};
    for (let d = 1; d <= daysInMonth; d++) {
      const ds = `${month}-${String(d).padStart(2, "0")}`;
      const free = options.filter((v) => checkOn(v.id, ds).available);
      dayMap[ds] = {
        free: free.length,
        max_capacity: free.reduce((mx, v) => Math.max(mx, v.capacity), 0),
        is_weekend: isWeekendOrHighSeason(ds),
      };
    }
    return NextResponse.json({ month, trip_days: days, total_vehicles: options.length, days: dayMap });
  }

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "Format tanggal harus YYYY-MM-DD." }, { status: 400 });
  }

  const vehicles = options.map((v) => {
    const check = checkOn(v.id, date);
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
    trip_days: days,
    is_weekend: isWeekendOrHighSeason(date),
    any_available: anyAvailable,
    vehicles,
  });
}
