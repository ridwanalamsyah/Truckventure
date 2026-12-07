import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { attachPaymentProof, readDb } from "@/lib/store";
import { uploadProof } from "@/lib/persistence";
import { clientIp, phoneMatchesLast4, randomToken, rateLimit, sniffProofType, tooMany } from "@/lib/security";

const MAX_BYTES = 5 * 1024 * 1024;

/**
 * Guest uploads a manual-transfer receipt. Needs the booking code plus the last 4 digits of
 * the WhatsApp number used to book, and the file must really be an image or PDF.
 */
export async function POST(req: NextRequest) {
  const limit = rateLimit(`proof:${clientIp(req)}`, 10, 10 * 60 * 1000);
  if (!limit.ok) return tooMany(limit.retryAfterSec);

  try {
    const contentType = req.headers.get("content-type") || "";
    if (!contentType.includes("multipart/form-data")) {
      return NextResponse.json({ error: "Unggah bukti transfer sebagai file." }, { status: 415 });
    }

    const form = await req.formData();
    const bookingCode = String(form.get("booking_code") || "").trim().toUpperCase();
    const last4 = String(form.get("last4") || "").trim();
    const amount = Number(form.get("amount") || 0);
    const notes = String(form.get("notes") || "").trim().slice(0, 500);
    const file = form.get("proof") as File | null;

    if (!bookingCode) {
      return NextResponse.json({ error: "Kode booking wajib diisi." }, { status: 400 });
    }
    if (!file || file.size === 0) {
      return NextResponse.json({ error: "File bukti transfer wajib diunggah." }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "Ukuran file maksimal 5MB." }, { status: 400 });
    }

    // Check ownership before anything is written
    const booking = (await readDb()).bookings.find((b) => b.booking_code.toUpperCase() === bookingCode);
    if (!booking || !phoneMatchesLast4(booking.customer_phone, last4)) {
      return NextResponse.json({ error: "Kode booking atau 4 digit nomor WA tidak cocok." }, { status: 403 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const kind = sniffProofType(buffer);
    if (!kind) {
      return NextResponse.json({ error: "Format file harus JPG, PNG, WEBP, HEIC, atau PDF." }, { status: 400 });
    }

    const fileName = `proof-${randomToken(12)}${kind.ext}`;
    // Supabase Storage (private bucket) when configured
    let proofUrl = await uploadProof(fileName, buffer, kind.mime);
    if (!proofUrl && process.env.VERCEL === "1") {
      // Serverless disk is not kept between requests: store the receipt inline with the payment
      proofUrl = `data:${kind.mime};base64,${buffer.toString("base64")}`;
    } else if (!proofUrl) {
      const uploadDir = path.join(process.cwd(), "public", "uploads");
      fs.mkdirSync(uploadDir, { recursive: true });
      fs.writeFileSync(path.join(uploadDir, fileName), buffer);
      proofUrl = `/uploads/${fileName}`;
    }

    const updated = await attachPaymentProof({
      booking_code: bookingCode,
      last4,
      amount: Math.max(0, Math.round(amount)),
      proof_image_url: proofUrl,
      notes,
    });

    return NextResponse.json({ booking: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal mengunggah bukti transfer.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
