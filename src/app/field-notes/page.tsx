import React from "react";
import { readDb } from "@/lib/store";
import { FieldNotesListClient } from "@/components/FieldNotesClient";
import { pageMeta } from "@/lib/seo";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMeta(
  "/field-notes",
  "Catatan sebelum berangkat",
  "Barang yang perlu dibawa untuk camping, memilih Hilux atau Jimny, dan apa yang terjadi kalau hujan."
);

export default async function FieldNotesPage() {
  const db = await readDb();
  const notes = db.field_notes.filter((n) => n.is_published);
  return <FieldNotesListClient notes={notes} />;
}
