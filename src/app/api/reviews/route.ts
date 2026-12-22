import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { mutateDb, readDb } from "@/lib/store";
import { clientIp, rateLimit, readJsonBody, tooMany } from "@/lib/security";
import { storageMissing, storageMissingResponse } from "@/lib/persistence";

const ReviewSchema = z.object({
  booking_code: z.string().max(40).optional(),
  author_name: z.string().min(2).max(120),
  author_city: z.string().min(2).max(80).default("Bandung"),
  trip_title: z.string().max(120).optional(),
  rating: z.number().int().min(1).max(5),
  quote_id: z.string().min(10).max(600),
  quote_en: z.string().max(600).optional(),
});

export async function GET() {
  const db = await readDb();
  return NextResponse.json({
    reviews: db.reviews.filter((r) => r.status === "approved"),
  });
}

export async function POST(req: NextRequest) {
  if (storageMissing()) return storageMissingResponse();
  const limit = await rateLimit(`review:${clientIp(req)}`, 5, 60 * 60 * 1000);
  if (!limit.ok) return tooMany(limit.retryAfterSec);
  const read = await readJsonBody(req);
  if (!read.ok) return read.res;
  const body = read.body;
  const parsed = ReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Mohon isi nama, rating, dan cerita perjalanan minimal 10 karakter." }, { status: 400 });
  }

  const review = await mutateDb((state) => {
    const code = (parsed.data.booking_code ?? "").trim().toUpperCase();
    const matchedBooking = code
      ? state.bookings.find((b) => b.booking_code.toUpperCase() === code)
      : undefined;
    const matchedPkg = matchedBooking
      ? state.packages.find((p) => p.id === matchedBooking.package_id)
      : undefined;

    const item = {
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      booking_id: matchedBooking?.id ?? null,
      booking_code: code,
      author_name: parsed.data.author_name.trim(),
      author_city: parsed.data.author_city.trim(),
      trip_title: parsed.data.trip_title?.trim() || matchedPkg?.title_id || "Trip Truckventure",
      rating: parsed.data.rating,
      quote_id: parsed.data.quote_id.trim(),
      quote_en: parsed.data.quote_en?.trim() || parsed.data.quote_id.trim(),
      status: "pending" as const,
      created_at: new Date().toISOString(),
    };
    state.reviews.unshift(item);
    return item;
  });

  return NextResponse.json({ review }, { status: 201 });
}
