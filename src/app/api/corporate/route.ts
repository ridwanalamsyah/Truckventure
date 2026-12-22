import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { appendCorporateInquiry } from "@/lib/store";
import { clientIp, rateLimit, readJsonBody, tooMany } from "@/lib/security";
import { storageMissing, storageMissingResponse } from "@/lib/persistence";

const CorporateSchema = z.object({
  company_name: z.string().min(2).max(160),
  contact_name: z.string().min(2).max(120),
  phone: z.string().min(8).max(30),
  email: z.string().email().optional().or(z.literal("")),
  estimated_pax: z.number().int().min(1).max(200),
  preferred_date: z.string().max(20).optional(),
  notes: z.string().max(1000).optional(),
});

export async function POST(req: NextRequest) {
  if (storageMissing()) return storageMissingResponse();
  const limit = await rateLimit(`corp:${clientIp(req)}`, 5, 60 * 60 * 1000);
  if (!limit.ok) return tooMany(limit.retryAfterSec);
  const read = await readJsonBody(req);
  if (!read.ok) return read.res;
  const body = read.body;
  const parsed = CorporateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Mohon lengkapi data perusahaan dan kontak PIC." }, { status: 400 });
  }
  const inquiry = await appendCorporateInquiry({
    company_name: parsed.data.company_name,
    contact_name: parsed.data.contact_name,
    phone: parsed.data.phone,
    email: parsed.data.email ?? "",
    estimated_pax: parsed.data.estimated_pax,
    preferred_date: parsed.data.preferred_date ?? "",
    notes: parsed.data.notes ?? "",
  });
  return NextResponse.json({ inquiry }, { status: 201 });
}
