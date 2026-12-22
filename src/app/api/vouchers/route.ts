import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { evaluateGiftVoucher, mutateDb, readDb, publicSettings } from "@/lib/store";
import { clientIp, rateLimit, randomCode, readJsonBody, tooMany } from "@/lib/security";
import { storageMissing, storageMissingResponse } from "@/lib/persistence";

const CreateVoucherSchema = z.object({
  buyer_name: z.string().min(2).max(120),
  buyer_phone: z.string().min(8).max(30),
  recipient_name: z.string().min(2).max(120),
  recipient_email: z.string().email().optional().or(z.literal("")),
  message: z.string().max(400).optional(),
  value_amount: z.number().int().min(100000).max(20000000),
});

export async function GET(req: NextRequest) {
  // Codes are random, but keep guessing slow anyway
  const limit = await rateLimit(`voucher-check:${clientIp(req)}`, 20, 10 * 60 * 1000);
  if (!limit.ok) return tooMany(limit.retryAfterSec);
  const code = req.nextUrl.searchParams.get("code");
  if (!code) {
    return NextResponse.json({ error: "Masukkan kode voucher." }, { status: 400 });
  }
  const db = await readDb();
  const result = evaluateGiftVoucher(db, code);
  if (!result.valid || !result.voucher) {
    return NextResponse.json({ valid: false, error: result.error }, { status: 404 });
  }
  return NextResponse.json({
    valid: true,
    code: result.voucher.code,
    value_amount: result.voucher.value_amount,
    expires_at: result.voucher.expires_at,
  });
}

export async function POST(req: NextRequest) {
  if (storageMissing()) return storageMissingResponse();
  const limit = await rateLimit(`voucher-new:${clientIp(req)}`, 5, 30 * 60 * 1000);
  if (!limit.ok) return tooMany(limit.retryAfterSec);
  const read = await readJsonBody(req);
  if (!read.ok) return read.res;
  const body = read.body;
  const parsed = CreateVoucherSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Data Gift Voucher belum lengkap." }, { status: 400 });
  }

  const now = new Date();
  const expires = new Date(now);
  expires.setFullYear(expires.getFullYear() + 1);
  const code = `GIFT-${randomCode(4)}-${randomCode(4)}`;

  const voucher = await mutateDb((state) => {
    const item = {
      id: `vch-${crypto.randomUUID().slice(0, 8)}`,
      code,
      buyer_name: parsed.data.buyer_name.trim(),
      buyer_phone: parsed.data.buyer_phone.trim(),
      recipient_name: parsed.data.recipient_name.trim(),
      recipient_email: (parsed.data.recipient_email ?? "").trim(),
      message: (parsed.data.message ?? "").trim(),
      value_amount: parsed.data.value_amount,
      status: "pending_payment" as const,
      redeemed_booking_id: null,
      redeemed_at: null,
      expires_at: expires.toISOString().slice(0, 10),
      created_at: now.toISOString(),
    };
    state.gift_vouchers.unshift(item);
    return item;
  });

  const db = await readDb();
  return NextResponse.json({ voucher, settings: publicSettings(db.site_settings) }, { status: 201 });
}
