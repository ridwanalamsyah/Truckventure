import { NextRequest, NextResponse } from "next/server";
import { canManageBookingsAndCms, getCurrentAdminUser } from "@/lib/auth";
import {
  BookingConflictError,
  addParticipantInState,
  cleanParticipantInput,
  createBookingAtomic,
  isDateBlockedForVehicle,
  mutateDb,
  packageDays,
} from "@/lib/store";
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
  if (!user) return NextResponse.json({ error: "Sesi habis. Masuk lagi." }, { status: 401 });
  if (!canManageBookingsAndCms(user.role)) {
    return NextResponse.json({ error: "Akun kru tidak bisa mengubah booking atau pembayaran." }, { status: 403 });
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
          booking.proof_rejected_reason = null;
          if (body.status === "dp_confirmed") {
            const dpAmount = Math.round((booking.total_amount * (state.site_settings.dp_percentage || 30)) / 100);
            booking.paid_amount = Math.max(booking.paid_amount, Number(body.paid_amount || dpAmount));
            booking.hold_expires_at = null;
          } else if (body.status === "paid" || body.status === "completed") {
            booking.paid_amount = booking.total_amount;
            booking.hold_expires_at = null;
          }
          // Mark latest payment as verified
          const latestPayment = state.payments.find((p) => p.booking_id === booking.id && !p.verified_at && !p.rejected_at);
          if (latestPayment && (body.status === "dp_confirmed" || body.status === "paid")) {
            latestPayment.verified_by = user.id;
            latestPayment.verified_at = new Date().toISOString();
          }
        }

        if (body.reject_proof !== undefined) {
          const reason = String(body.reject_proof || "").trim().slice(0, 200);
          if (reason.length < 3) throw new Error("Tulis alasannya supaya tamu tahu apa yang harus diperbaiki.");
          if (booking.status !== "waiting_verification") throw new Error("Tidak ada bukti yang menunggu dicek.");
          for (const p of state.payments) {
            if (p.booking_id === booking.id && !p.verified_at && !p.rejected_at) p.rejected_at = new Date().toISOString();
          }
          booking.proof_rejected_reason = reason;
          if (booking.paid_amount > 0) {
            // The deposit stands; only the receipt for the balance was refused
            booking.status = "dp_confirmed";
          } else {
            // The guest gets a full day to send a new receipt, the date stays theirs meanwhile
            booking.status = "pending_payment";
            booking.hold_expires_at = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
          }
        }

        if (body.reject_reschedule) {
          booking.reschedule_requested_date = null;
          booking.reschedule_reason = null;
        }

        if (body.crew_id !== undefined) {
          booking.crew_id = body.crew_id || null;
        }

        if (body.add_participant) {
          addParticipantInState(booking, cleanParticipantInput(body.add_participant), "staff");
        }
        if (body.remove_participant_id) {
          booking.participants = (booking.participants ?? []).filter((p) => p.id !== body.remove_participant_id);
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
            throw new Error("Mobil ini sudah terisi di tanggal itu.");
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

/**
 * Staff enter a booking that came in over WhatsApp or in person. Same availability and
 * pricing rules as the website (no double booking), then the payment state staff choose.
 */
export async function POST(req: NextRequest) {
  const user = await getCurrentAdminUser();
  if (!user) return NextResponse.json({ error: "Sesi habis. Masuk lagi." }, { status: 401 });
  if (!canManageBookingsAndCms(user.role)) {
    return NextResponse.json({ error: "Akun ini tidak punya akses ke bagian ini." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const name = String(body.customer_name || "").trim();
    const phone = String(body.customer_phone || "").trim();
    if (name.length < 2 || phone.replace(/\D/g, "").length < 9) {
      return NextResponse.json({ error: "Nama dan nomor WA tamu wajib diisi." }, { status: 400 });
    }
    const payment = String(body.payment || "unpaid") as "unpaid" | "dp" | "paid";

    const { booking } = await createBookingAtomic({
      package_id: String(body.package_id || ""),
      vehicle_id: String(body.vehicle_id || ""),
      trip_date: String(body.trip_date || ""),
      pax_count: Math.max(1, Math.min(6, Number(body.pax_count) || 1)),
      addon_ids: Array.isArray(body.addon_ids) ? body.addon_ids.map(String) : [],
      customer_name: name,
      customer_phone: phone,
      dietary_notes: String(body.notes || ""),
      emergency_contact: String(body.emergency_contact || "").trim() || "-",
      // Waiver is collected per person via the group link
      waiver_signature_url: `Dicatat oleh ${user.full_name}`,
      payment_scheme: payment === "paid" ? "full" : "dp",
      promo_code: body.promo_code ? String(body.promo_code) : undefined,
      source: "manual",
    });

    const updated = await mutateDb(
      (state) => {
        const b = state.bookings.find((x) => x.id === booking.id)!;
        if (payment === "dp") {
          const dpPct = state.site_settings.dp_percentage || 30;
          b.status = "dp_confirmed";
          b.paid_amount = Math.round((b.total_amount * dpPct) / 100);
          b.hold_expires_at = null;
        } else if (payment === "paid") {
          b.status = "paid";
          b.paid_amount = b.total_amount;
          b.hold_expires_at = null;
        }
        return b;
      },
      {
        actor_id: user.id,
        actor_name: user.full_name,
        action: "CREATE_MANUAL_BOOKING",
        entity_type: "booking",
        entity_id: booking.id,
        payload_json: { booking_code: booking.booking_code, payment },
      }
    );

    return NextResponse.json({ booking: updated }, { status: 201 });
  } catch (err) {
    const status = err instanceof BookingConflictError ? 409 : 400;
    return NextResponse.json({ error: err instanceof Error ? err.message : "Gagal membuat booking." }, { status });
  }
}
