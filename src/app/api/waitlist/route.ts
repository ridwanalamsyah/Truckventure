import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { appendWaitlist } from "@/lib/store";

const WaitlistSchema = z.object({
  desired_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  package_id: z.string().nullable().optional(),
  customer_name: z.string().min(2).max(120),
  customer_phone: z.string().min(8).max(30),
  notes: z.string().max(300).optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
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
