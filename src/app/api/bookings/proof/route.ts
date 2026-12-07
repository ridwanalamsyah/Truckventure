import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { attachPaymentProof } from "@/lib/store";

const ALLOWED_EXT = new Set([".png", ".jpg", ".jpeg", ".webp", ".pdf"]);

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";
    let bookingCode = "";
    let amount = 0;
    let proofUrl = "";
    let notes = "";

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      bookingCode = String(form.get("booking_code") || "").trim();
      amount = Number(form.get("amount") || 0);
      notes = String(form.get("notes") || "").trim();
      const file = form.get("proof") as File | null;

      if (!bookingCode) {
        return NextResponse.json({ error: "Kode booking wajib diisi." }, { status: 400 });
      }
      if (!file || file.size === 0) {
        return NextResponse.json({ error: "File bukti transfer wajib diunggah." }, { status: 400 });
      }
      if (file.size > 5 * 1024 * 1024) {
        return NextResponse.json({ error: "Ukuran file maksimal 5MB." }, { status: 400 });
      }

      const ext = path.extname(file.name).toLowerCase() || ".jpg";
      const safeExt = ALLOWED_EXT.has(ext) ? ext : ".jpg";
      const buffer = Buffer.from(await file.arrayBuffer());

      if (process.env.VERCEL === "1") {
        const mime = file.type || "image/jpeg";
        proofUrl = `data:${mime};base64,${buffer.toString("base64")}`;
      } else {
        const fileName = `proof-${bookingCode.toLowerCase()}-${crypto.randomUUID().slice(0, 6)}${safeExt}`;
        const uploadDir = path.join(process.cwd(), "public", "uploads");
        if (!fs.existsSync(uploadDir)) {
          fs.mkdirSync(uploadDir, { recursive: true });
        }
        fs.writeFileSync(path.join(uploadDir, fileName), buffer);
        proofUrl = `/uploads/${fileName}`;
      }
    } else {
      const body = await req.json();
      bookingCode = String(body.booking_code || "").trim();
      amount = Number(body.amount || 0);
      proofUrl = String(body.proof_image_url || "").trim();
      notes = String(body.notes || "").trim();
    }

    if (!bookingCode || !proofUrl) {
      return NextResponse.json({ error: "Kode booking dan bukti transfer wajib ada." }, { status: 400 });
    }

    const booking = await attachPaymentProof({
      booking_code: bookingCode,
      amount: Math.max(0, Math.round(amount)),
      proof_image_url: proofUrl,
      notes,
    });

    return NextResponse.json({ booking });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal mengunggah bukti transfer.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
