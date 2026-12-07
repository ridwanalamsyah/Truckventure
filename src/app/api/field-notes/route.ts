import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/store";

export async function GET(req: NextRequest) {
  const db = await readDb();
  const slug = req.nextUrl.searchParams.get("slug");
  const published = db.field_notes.filter((n) => n.is_published);

  if (slug) {
    const note = published.find((n) => n.slug === slug);
    if (!note) return NextResponse.json({ error: "Artikel tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ note });
  }

  return NextResponse.json({ notes: published });
}
