import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdminUser } from "@/lib/auth";
import { signedProofUrl } from "@/lib/persistence";

/** Staff only: redirects to a 5-minute signed link for a receipt in private storage. */
export async function GET(req: NextRequest) {
  const user = await getCurrentAdminUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const ref = req.nextUrl.searchParams.get("ref") || "";
  const url = await signedProofUrl(ref);
  if (!url) return NextResponse.json({ error: "Bukti tidak ditemukan." }, { status: 404 });
  return NextResponse.redirect(url, 302);
}
