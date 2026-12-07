import { NextRequest, NextResponse } from "next/server";
import { canManageBookingsAndCms, getCurrentAdminUser } from "@/lib/auth";
import { isDateBlockedForVehicle, mutateDb, packageDays } from "@/lib/store";
import type { BookingStatus } from "@/lib/types";

const VALID_STATUSES: BookingStatus[] = [
  "pending_payment",
  "waiting_verification",
  "dp_confirmed",
  "paid",
  "completed",
  "cancelled",
  "expired",
];

export async function PATCH(req: NextRequest) {
  const user = await getCurrentAdminUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManageBookingsAndCms(user.role)) {
    return NextResponse.json({ error: "Forbidden: crew cannot modify bookings or payments." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const bookingId = String(body.booking_id || "");
    if (!bookingId) {
      return NextResponse.json({ error: "booking_id wajib diisi." }, { status: 400 });
    }

    const updated = await mutateDb(
      (state) => {
        const booking = state.bookings.find((b) => b.id === bookingId);
        if (!booking) throw new Error("Booking tidak ditemukan.");

        if (body.status && VALID_STATUSES.includes(body.status)) {
          booking.status = body.status;
          if (body.status === "dp_confirmed") {
            const dpAmount = Math.round((booking.total_amount * (state.site_settings.dp_percentage || 30)) / 100);
            booking.paid_amount = Math.max(booking.paid_amount, Number(body.paid_amount || dpAmount));
            booking.hold_expires_at = null;
          } else if (body.status === "paid" || body.status === "completed") {
            booking.paid_amount = booking.total_amount;
            booking.hold_expires_at = null;
          }
          // Mark latest payment as verified
          const latestPayment = state.payments.find((p) => p.booking_id === booking.id && !p.verified_at);
          if (latestPayment && (body.status === "dp_confirmed" || body.status === "paid")) {
            latestPayment.verified_by = user.id;
            latestPayment.verified_at = new Date().toISOString();
          }
        }

        if (body.crew_id !== undefined) {
          booking.crew_id = body.crew_id || null;
        }

        if (body.gdrive_doc_url !== undefined) {
          booking.gdrive_doc_url = String(body.gdrive_doc_url || "").trim() || null;
        }

        if (body.trip_date && /^\d{4}-\d{2}-\d{2}$/.test(body.trip_date) && body.trip_date !== booking.trip_date) {
          const pkg = state.packages.find((p) => p.id === booking.package_id);
          const check = isDateBlockedForVehicle(state, booking.vehicle_id, body.trip_date, new Date(), {
            days: packageDays(pkg),
            excludeBookingId: booking.id,
          });
          if (!check.available) {
            throw new Error("Tanggal reschedule sudah terisi atau diblokir untuk unit ini.");
          }
          booking.trip_date = body.trip_date;
          booking.reschedule_requested_date = null;
        }

        return booking;
      },
      {
        actor_id: user.id,
        actor_name: user.full_name,
        action: "UPDATE_BOOKING",
        entity_type: "booking",
        entity_id: bookingId,
        payload_json: body,
      }
    );

    return NextResponse.json({ booking: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memperbarui booking.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
