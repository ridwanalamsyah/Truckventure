import { NextRequest, NextResponse } from "next/server";
import { canAccessCrewOps, getCurrentAdminUser } from "@/lib/auth";
import { mutateDb } from "@/lib/store";

export async function PATCH(req: NextRequest) {
  const user = await getCurrentAdminUser();
  if (!user) return NextResponse.json({ error: "Sesi habis. Masuk lagi." }, { status: 401 });
  if (!canAccessCrewOps(user.role)) {
    return NextResponse.json({ error: "Akun ini tidak punya akses ke bagian ini." }, { status: 403 });
  }

  const body = await req.json();
  const bookingId = String(body.booking_id || "");
  const itemKey = String(body.item_key || "");
  const checked = Boolean(body.checked);

  if (!bookingId || !itemKey) {
    return NextResponse.json({ error: "booking_id dan item_key wajib diisi." }, { status: 400 });
  }

  const checklist = await mutateDb(
    (state) => {
      const target = state.trip_checklists.find((c) => c.booking_id === bookingId);
      if (!target) throw new Error("Checklist tidak ditemukan.");
      const item = target.items_json.find((i) => i.key === itemKey);
      if (!item) throw new Error("Item checklist tidak ditemukan.");
      item.checked = checked;
      const allDone = target.items_json.every((i) => i.checked);
      target.completed_by = user.id;
      target.completed_at = allDone ? new Date().toISOString() : null;
      return target;
    },
    {
      actor_id: user.id,
      actor_name: user.full_name,
      action: "UPDATE_PRETRIP_CHECKLIST",
      entity_type: "trip_checklist",
      entity_id: bookingId,
      payload_json: { itemKey, checked },
    }
  );

  return NextResponse.json({ checklist });
}
