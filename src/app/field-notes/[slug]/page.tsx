import React from "react";
import { notFound } from "next/navigation";
import { readDb } from "@/lib/store";
import { FieldNoteDetailClient } from "@/components/FieldNotesClient";

export const dynamic = "force-dynamic";

export default async function FieldNoteDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const db = await readDb();
  const note = db.field_notes.find((n) => n.slug === slug && n.is_published);
  if (!note) notFound();

  return <FieldNoteDetailClient note={note} />;
}
