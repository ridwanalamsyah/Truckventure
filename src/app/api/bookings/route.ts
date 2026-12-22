import { NextRequest, NextResponse } from "next/server";
import { clientIp, rateLimit, tooMany } from "@/lib/security";
import { z } from "zod";
import { BookingConflictError, createBookingAtomic, readDb, publicSettings } from "@/lib/store";
import { storageMissing, storageMissingResponse } from "@/lib/persistence";

const CreateBookingSchema = z.object({
  package_id: z.string().min(1),
  vehicle_id: z.string().min(1),
  trip_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  pax_count: z.number().int().min(1).max(6),
  addon_ids: z.array(z.string().max(60)).max(20).default([]),
  customer_name: z.string().min(2).max(120),
  customer_phone: z.string().max(30).refine((v) => /^\+?[\d\s().-]+$/.test(v) && v.replace(/\D/g, "").length >= 9),
  customer_email: z.string().email().optional().or(z.literal("")),
  dietary_notes: z.string().max(400).optional(),
  emergency_contact: z.string().min(5).max(160),
  // A drawn signature is a PNG data URL; the cap keeps one form from bloating the database
  waiver_signature_url: z.string().min(2).max(300_000),
  payment_scheme: z.enum(["dp", "full"]),
  promo_code: z.string().max(40).optional(),
  referral_code: z.string().max(40).optional(),
  voucher_code: z.string().max(40).optional(),
});

const FIELD_ERRORS: Record<string, string> = {
  customer_name: "Isi nama lengkap Anda.",
  customer_phone: "Nomor WhatsApp belum benar. Contoh: 081234567890.",
  customer_email: "Alamat email belum benar.",
  emergency_contact: "Isi nama dan nomor kontak darurat.",
};

export async function POST(req: NextRequest) {
  if (storageMissing()) return storageMissingResponse();
  // Every booking holds a vehicle for 2 hours, so cap how many holds one address can open
  const limit = await rateLimit(`book:${clientIp(req)}`, 6, 30 * 60 * 1000);
  if (!limit.ok) return tooMany(limit.retryAfterSec);
  try {
    const body = await req.json();
    const parsed = CreateBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: FIELD_ERRORS[String(parsed.error.issues[0]?.path[0])] ?? "Data booking belum lengkap atau tidak valid.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { booking, due_now } = await createBookingAtomic(parsed.data);
    const db = await readDb();

    return NextResponse.json(
      {
        booking,
        due_now,
        settings: publicSettings(db.site_settings),
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof BookingConflictError) {
      return NextResponse.json({ error: err.message, code: "DOUBLE_BOOKING" }, { status: 409 });
    }
    const message = err instanceof Error ? err.message : "Gagal membuat booking.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
