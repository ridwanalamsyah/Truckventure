import { tripVehicle } from "@/lib/fleet";
import { NextRequest, NextResponse } from "next/server";
import {
  addParticipantInState,
  cleanParticipantInput,
  expireOverdueHolds,
  mutateDb,
  readDb,
} from "@/lib/store";
import { clientIp, rateLimit, tooMany } from "@/lib/security";
import { clockTime } from "@/lib/dates";
import type { Booking, DatabaseState } from "@/lib/types";

/**
 * The shareable group link (/peserta/<token>): friends of the booker add their own name,
 * optional WhatsApp and health notes, and agree to the waiver. Only first names and the
 * seat count are shown back, never other guests' phone numbers or notes.
 */

function todayWib(): string {
  return new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function isLocked(b: Booking): boolean {
  return ["cancelled", "expired", "completed"].includes(b.status) || b.trip_date < todayWib();
}

function find(state: DatabaseState, token: string): Booking | undefined {
  if (!token || token.length < 12) return undefined;
  return state.bookings.find((b) => b.group_token === token);
}

function summary(state: DatabaseState, b: Booking) {
  const pkg = state.packages.find((p) => p.id === b.package_id);
  const veh = tripVehicle(b, state.vehicles);
  const list = b.participants ?? [];
  return {
    booking_code: b.booking_code,
    booker_first_name: b.customer_name.split(" ")[0],
    trip_date: b.trip_date,
    package_title_id: pkg?.title_id ?? "",
    package_title_en: pkg?.title_en ?? "",
    start_time: clockTime(pkg?.itinerary_json[0]?.time),
    vehicle: veh?.short_name ?? "",
    meeting_point: state.site_settings.meeting_point_name,
    meeting_point_maps_url: state.site_settings.meeting_point_maps_url,
    pax_count: b.pax_count,
    participants: list.map((p) => ({ id: p.id, first_name: p.name.split(" ")[0], is_child: !!p.is_child })),
    seats_left: Math.max(0, b.pax_count - list.length),
    locked: isLocked(b),
  };
}

export async function GET(req: NextRequest) {
  const limit = await rateLimit(`ppl-get:${clientIp(req)}`, 60, 10 * 60 * 1000);
  if (!limit.ok) return tooMany(limit.retryAfterSec);
  await expireOverdueHolds();
  const token = (req.nextUrl.searchParams.get("token") || "").trim();
  const db = await readDb();
  const b = find(db, token);
  if (!b) return NextResponse.json({ error: "Link tidak ditemukan atau sudah tidak berlaku." }, { status: 404 });
  return NextResponse.json(summary(db, b));
}

export async function POST(req: NextRequest) {
  const limit = await rateLimit(`ppl-add:${clientIp(req)}`, 15, 10 * 60 * 1000);
  if (!limit.ok) return tooMany(limit.retryAfterSec);

  const body = await req.json().catch(() => ({}));
  const token = String(body.token || "").trim();
  if (body.waiver !== true) {
    return NextResponse.json({ error: "Centang persetujuan keselamatan dulu." }, { status: 400 });
  }

  try {
    const input = cleanParticipantInput(body);
    const result = await mutateDb((state) => {
      const b = find(state, token);
      if (!b) throw new Error("Link tidak ditemukan atau sudah tidak berlaku.");
      if (isLocked(b)) throw new Error("Data peserta untuk trip ini sudah ditutup.");
      const dup = (b.participants ?? []).some((p) => p.name.toLowerCase() === input.name.toLowerCase());
      if (dup) throw new Error("Nama ini sudah ada di daftar.");
      addParticipantInState(b, input, "guest");
      return summary(state, b);
    });
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Gagal menyimpan." }, { status: 400 });
  }
}
