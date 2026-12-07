import React from "react";
import { readDb } from "@/lib/store";
import { FieldNotesListClient } from "@/components/FieldNotesClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Field Notes · TRUCKVENTURE Overland Bandung",
  description:
    "Catatan lapangan, panduan overland 4x4 pemula, tips camping 1.425 MDPL, dan rekomendasi rute dataran tinggi Bandung.",
};

export default async function FieldNotesPage() {
  const db = await readDb();
  const notes = db.field_notes.filter((n) => n.is_published);
  return <FieldNotesListClient notes={notes} />;
}
