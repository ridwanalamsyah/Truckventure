import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdminUser } from "@/lib/auth";
import { readLocalProof, readStoredProof, signedProofUrl } from "@/lib/persistence";

/** Staff only: a receipt from private storage. */
export async function GET(req: NextRequest) {
  const user = await getCurrentAdminUser();
  if (!user) return NextResponse.json({ error: "Sesi habis. Masuk lagi." }, { status: 401 });
  const ref = req.nextUrl.searchParams.get("ref") || "";
  const local = readLocalProof(ref);
  if (local) {
    const ext = ref.split(".").pop() || "";
    const types: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", heic: "image/heic", pdf: "application/pdf" };
    return new NextResponse(new Uint8Array(local), {
      headers: { "Content-Type": types[ext] || "application/octet-stream", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
    });
  }
  const stored = await readStoredProof(ref);
  if (stored) {
    return new NextResponse(stored.data, {
      headers: { "Content-Type": stored.mime, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
    });
  }
  const url = await signedProofUrl(ref);
  if (!url) return NextResponse.json({ error: "Bukti tidak ditemukan." }, { status: 404 });
  return NextResponse.redirect(url, 302);
}
