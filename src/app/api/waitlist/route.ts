import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { appendWaitlist } from "@/lib/store";
import { clientIp, rateLimit, readJsonBody, tooMany } from "@/lib/security";
import { storageMissing, storageMissingResponse } from "@/lib/persistence";

const WaitlistSchema = z.object({
  desired_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  package_id: z.string().nullable().optional(),
  customer_name: z.string().min(2).max(120),
  customer_phone: z.string().min(8).max(30),
  notes: z.string().max(300).optional(),
});

export async function POST(req: NextRequest) {
  if (storageMissing()) return storageMissingResponse();
  const limit = await rateLimit(`waitlist:${clientIp(req)}`, 5, 60 * 60 * 1000);
  if (!limit.ok) return tooMany(limit.retryAfterSec);
  const read = await readJsonBody(req);
  if (!read.ok) return read.res;
  const body = read.body;
  const parsed = WaitlistSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Data waiting list belum lengkap." }, { status: 400 });
  }
  const lead = await appendWaitlist({
    desired_date: parsed.data.desired_date,
    package_id: parsed.data.package_id ?? null,
    customer_name: parsed.data.customer_name,
    customer_phone: parsed.data.customer_phone,
    notes: parsed.data.notes ?? "",
  });
  return NextResponse.json({ lead }, { status: 201 });
}
