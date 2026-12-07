import { NextRequest, NextResponse } from "next/server";
import { expireOverdueHolds, readDb } from "@/lib/store";
import { generateIcsCalendarFeed } from "@/lib/ics";
import { safeEqual } from "@/lib/security";

export async function GET(req: NextRequest) {
  await expireOverdueHolds();
  const db = await readDb();

  const token = (req.nextUrl.searchParams.get("token") || "").trim();
  const expectedToken = db.site_settings.calendar_feed_token ?? "";

  if (!token || !expectedToken || !safeEqual(token, expectedToken)) {
    return NextResponse.json({ error: "Invalid calendar feed token." }, { status: 401 });
  }

  const crewId = req.nextUrl.searchParams.get("crew_id");
  const crewMember = crewId ? db.users_profiles.find((u) => u.id === crewId) : null;
  const filteredBookings = crewId
    ? db.bookings.filter((b) => b.crew_id === crewId)
    : db.bookings;

  const ics = generateIcsCalendarFeed({
    bookings: filteredBookings,
    packages: db.packages,
    vehicles: db.vehicles,
    settings: db.site_settings,
    calendarName: crewMember
      ? `TRUCKVENTURE · Jadwal ${crewMember.full_name}`
      : "TRUCKVENTURE · Semua Jadwal Armada",
  });

  return new NextResponse(ics, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="truckventure-schedule.ics"',
      "Cache-Control": "no-cache, no-store, must-revalidate",
    },
  });
}
