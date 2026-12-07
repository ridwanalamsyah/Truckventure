"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Clock, MapPin } from "lucide-react";
import { useLocale } from "./LocaleProvider";
import type { FieldNote } from "@/lib/types";

export function FieldNotesListClient({ notes }: { notes: FieldNote[] }) {
  const { locale } = useLocale();

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 md:py-16">
      <p className="font-code text-[11px] uppercase tracking-[0.2em] text-[var(--tv-olive)]">
        FIELD NOTES · EDITORIAL JOURNAL
      </p>
      <h1 className="mt-2 font-editorial text-4xl text-[var(--tv-ink)] sm:text-5xl">
        {locale === "en"
          ? "Highland routes, gear notes & Bandung trail guides."
          : "Catatan lapangan, panduan jalur & tips camping Bandung."}
      </h1>

      <div className="mt-10 divide-y divide-[var(--tv-border)] border-y border-[var(--tv-border)]">
        {notes.map((note) => (
          <article key={note.id} className="grid gap-4 py-8 md:grid-cols-12">
            <div className="font-code text-xs text-[var(--tv-olive)] md:col-span-3">
              <p className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[var(--tv-terracotta)]" />
                {note.location_label}
              </p>
              <p className="mt-1 inline-flex items-center gap-1 text-[11px]">
                <Clock className="h-3 w-3" /> {note.read_minutes}{" "}
                {locale === "en" ? "min read" : "menit baca"}
              </p>
            </div>
            <div className="md:col-span-9">
              <Link href={`/field-notes/${note.slug}`} className="group block">
                <h2 className="font-editorial text-3xl text-[var(--tv-ink)] group-hover:text-[var(--tv-terracotta)]">
                  {locale === "en" ? note.title_en : note.title_id}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--tv-ink-muted)]">
                  {locale === "en" ? note.excerpt_en : note.excerpt_id}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 font-code text-xs text-[var(--tv-terracotta)]">
                  {locale === "en" ? "Read Field Note" : "Baca Selengkapnya"}{" "}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function FieldNoteDetailClient({ note }: { note: FieldNote }) {
  const { locale } = useLocale();
  const title = locale === "en" ? note.title_en : note.title_id;
  const body = locale === "en" ? note.body_en : note.body_id;

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 md:py-16">
      <Link
        href="/field-notes"
        className="inline-flex items-center gap-1.5 font-code text-xs text-[var(--tv-olive)] hover:text-[var(--tv-ink)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />{" "}
        {locale === "en" ? "All Field Notes" : "Semua Field Notes"}
      </Link>

      <p className="mt-6 font-code text-xs uppercase tracking-wider text-[var(--tv-terracotta)]">
        {note.location_label} · {note.read_minutes} {locale === "en" ? "min read" : "menit baca"}
      </p>
      <h1 className="mt-2 font-editorial text-4xl leading-tight text-[var(--tv-ink)] sm:text-5xl">
        {title}
      </h1>

      <div className="mt-8 space-y-5 border-t border-[var(--tv-border)] pt-8 text-base leading-relaxed text-[var(--tv-ink)]">
        {body.split(/\n\n+/).map((para, idx) => (
          <p key={idx}>{para}</p>
        ))}
      </div>

      <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-surface-warm)] p-6 sm:flex-row sm:items-center">
        <div>
          <p className="font-editorial text-2xl text-[var(--tv-ink)]">
            {locale === "en" ? "Ready to try this route?" : "Siap coba jalur ini bareng Truckventure?"}
          </p>
          <p className="text-xs text-[var(--tv-ink-muted)]">
            {locale === "en"
              ? "Private 4x4 starting from IDR 400K · Live unit calendar."
              : "Private 4x4 mulai Rp 400K · Cek ketersediaan Hilux & Jimny real-time."}
          </p>
        </div>
        <Link
          href="/booking"
          className="btn-tactile inline-flex items-center gap-2 rounded-sm bg-[var(--tv-ink)] px-5 py-3 text-xs font-medium text-white hover:bg-[var(--tv-terracotta)]"
        >
          <span>{locale === "en" ? "Check Dates" : "Cek Jadwal"}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
