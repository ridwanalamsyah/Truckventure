import React from "react";
import { notFound } from "next/navigation";
import { readDb } from "@/lib/store";
import { FieldNoteDetailClient } from "@/components/FieldNotesClient";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const note = (await readDb()).field_notes.find((n) => n.slug === slug && n.is_published);
  if (!note) return { title: "Tidak ditemukan", robots: { index: false } };
  return pageMeta(`/field-notes/${note.slug}`, note.title_id, note.excerpt_id.slice(0, 160), { type: "article" });
}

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
