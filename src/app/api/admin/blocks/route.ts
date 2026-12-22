import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { canManageBookingsAndCms, getCurrentAdminUser } from "@/lib/auth";
import { mutateDb } from "@/lib/store";

export async function POST(req: NextRequest) {
  const user = await getCurrentAdminUser();
  if (!user) return NextResponse.json({ error: "Sesi habis. Masuk lagi." }, { status: 401 });
  if (!canManageBookingsAndCms(user.role)) {
    return NextResponse.json({ error: "Akun ini tidak punya akses ke bagian ini." }, { status: 403 });
  }

  const body = await req.json();
  const vehicleId = String(body.vehicle_id || "");
  const startDate = String(body.start_date || "");
  const endDate = String(body.end_date || startDate);
  const reason = ["service", "offline_charter", "other"].includes(body.reason) ? body.reason : "other";
  const notes = String(body.notes || "").trim();

  if (!vehicleId || !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
    return NextResponse.json({ error: "Armada dan tanggal blokir wajib diisi." }, { status: 400 });
  }

  const block = await mutateDb(
    (state) => {
      const item = {
        id: `blk-${crypto.randomUUID().slice(0, 8)}`,
        vehicle_id: vehicleId,
        start_date: startDate,
        end_date: endDate >= startDate ? endDate : startDate,
        reason: reason as "service" | "offline_charter" | "other",
        notes,
        created_at: new Date().toISOString(),
      };
      state.vehicle_blocks.unshift(item);
      return item;
    },
    {
      actor_id: user.id,
      actor_name: user.full_name,
      action: "CREATE_VEHICLE_BLOCK",
      entity_type: "vehicle_block",
      entity_id: vehicleId,
      payload_json: { startDate, endDate, reason },
    }
  );

  return NextResponse.json({ block }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentAdminUser();
  if (!user) return NextResponse.json({ error: "Sesi habis. Masuk lagi." }, { status: 401 });
  if (!canManageBookingsAndCms(user.role)) {
    return NextResponse.json({ error: "Akun ini tidak punya akses ke bagian ini." }, { status: 403 });
  }

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id wajib diisi." }, { status: 400 });

  await mutateDb(
    (state) => {
      state.vehicle_blocks = state.vehicle_blocks.filter((b) => b.id !== id);
    },
    {
      actor_id: user.id,
      actor_name: user.full_name,
      action: "DELETE_VEHICLE_BLOCK",
      entity_type: "vehicle_block",
      entity_id: id,
      payload_json: {},
    }
  );

  return NextResponse.json({ ok: true });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentAdminUser();
  if (!user) return NextResponse.json({ error: "Sesi habis. Masuk lagi." }, { status: 401 });
  if (!canManageBookingsAndCms(user.role)) {
    return NextResponse.json({ error: "Akun ini tidak punya akses ke bagian ini." }, { status: 403 });
  }

  const body = await req.json();
  const vehicleId = String(body.vehicle_id || "");

  try {
  const vehicle = await mutateDb(
    (state) => {
      const v = state.vehicles.find((item) => item.id === vehicleId);
      if (!v) throw new Error("Armada tidak ditemukan.");
      if (body.last_km !== undefined) v.last_km = Number(body.last_km);
      if (body.next_service_date) v.next_service_date = String(body.next_service_date);
      if (body.plate_number !== undefined) v.plate_number = String(body.plate_number).trim().toUpperCase().slice(0, 12);
      if (body.capacity !== undefined) {
        const seats = Math.round(Number(body.capacity));
        if (!(seats >= 1 && seats <= 6)) throw new Error("Jumlah tamu harus 1 sampai 6.");
        v.capacity = seats;
        // A trip can never offer more seats than the biggest car has
        const most = Math.max(...state.vehicles.map((x) => x.capacity));
        for (const p of state.packages) p.max_pax = most;
      }
      if (body.status && ["available", "maintenance", "inactive"].includes(body.status)) {
        v.status = body.status;
      }
      return v;
    },
    {
      actor_id: user.id,
      actor_name: user.full_name,
      action: "UPDATE_VEHICLE_MAINTENANCE",
      entity_type: "vehicle",
      entity_id: vehicleId,
      payload_json: body,
    }
  );

  return NextResponse.json({ vehicle });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Gagal menyimpan." }, { status: 400 });
  }
}
