"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useLocale } from "./LocaleProvider";
import { formatTripDate, localizeElevation } from "@/lib/i18n";
import type { FieldNote } from "@/lib/types";

export function FieldNotesListClient({ notes }: { notes: FieldNote[] }) {
  const { locale } = useLocale();
  const en = locale === "en";

  return (
    <div className="tv-container tv-page">
      <div className="max-w-[44rem]">
        <p className="tv-eyebrow">{en ? "Field Notes" : "Jurnal lapangan"}</p>
        <h1 className="tv-h1 mt-5 text-[var(--tv-ink)]">
          {en ? "Routes, gear and quiet tips from the Bandung highlands." : "Rute, perlengkapan, dan tips santai dari dataran tinggi Bandung."}
        </h1>
      </div>

      <ul className="mt-14 border-b border-[var(--tv-border)] md:mt-20">
        {notes.map((note) => (
          <li key={note.id} className="border-t border-[var(--tv-border)]">
            <Link
              href={`/field-notes/${note.slug}`}
              className="group grid gap-3 py-8 md:grid-cols-12 md:gap-8 md:py-10"
            >
              <div className="tv-meta md:col-span-3">
                <p>{localizeElevation(note.location_label, locale)}</p>
                <p className="tv-num mt-0.5">
                  {note.published_at ? formatTripDate(note.published_at.slice(0, 10), locale, { short: true }) : ""}
                  {note.published_at ? " · " : ""}
                  {note.read_minutes} {en ? "min read" : "menit baca"}
                </p>
              </div>
              <div className="md:col-span-8">
                <h2 className="tv-h3 text-[var(--tv-ink)] transition-colors group-hover:text-[var(--tv-ink-muted)] md:text-[24px] md:leading-tight">
                  {en ? note.title_en : note.title_id}
                </h2>
                <p className="tv-body mt-3 text-[15px] leading-relaxed">{en ? note.excerpt_en : note.excerpt_id}</p>
              </div>
              <div className="hidden md:col-span-1 md:flex md:justify-end md:pt-1">
                <ArrowRight className="h-4 w-4 text-[var(--tv-ink-faint)] transition-transform group-hover:translate-x-1 group-hover:text-[var(--tv-ink)]" />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FieldNoteDetailClient({ note }: { note: FieldNote }) {
  const { locale } = useLocale();
  const en = locale === "en";
  const title = en ? note.title_en : note.title_id;
  const body = en ? note.body_en : note.body_id;
  const paragraphs = body.split(/\n\n+/).filter(Boolean);

  return (
    <article className="tv-page">
      <div className="tv-container-narrow">
        <Link
          href="/field-notes"
          className="-ml-1 inline-flex min-h-[44px] items-center gap-2 px-1 text-[14px] text-[var(--tv-ink-muted)] hover:text-[var(--tv-ink)]"
        >
          <ArrowLeft className="h-4 w-4" />
          {en ? "All field notes" : "Semua jurnal"}
        </Link>

        <header className="mt-8">
          <p className="tv-meta">
            {localizeElevation(note.location_label, locale)} · {note.read_minutes} {en ? "min read" : "menit baca"}
          </p>
          <h1 className="tv-h1 mt-4 text-[var(--tv-ink)]">{title}</h1>
          <p className="tv-lead mt-6">{en ? note.excerpt_en : note.excerpt_id}</p>
        </header>

        <div className="mt-12 border-t border-[var(--tv-border)] pt-12">
          {paragraphs.map((para, i) => (
            <p
              key={i}
              className={`max-w-[64ch] text-[17px] leading-[1.75] text-[var(--tv-ink)] [text-wrap:pretty] md:text-[18px] ${
                i > 0 ? "mt-6" : ""
              }`}
            >
              {para}
            </p>
          ))}
        </div>

        <aside className="mt-20 border-t border-[var(--tv-ink)] pt-8">
          <p className="tv-h3 text-[var(--tv-ink)]">
            {en ? "Want to drive this route with us?" : "Mau coba jalur ini bareng Truckventure?"}
          </p>
          <p className="tv-body mt-2 text-[15px]">
            {en
              ? "Private 4x4 trips from IDR 400K per guest, with live Hilux & Jimny availability."
              : "Trip 4x4 privat mulai Rp 400K per orang, ketersediaan Hilux & Jimny real-time."}
          </p>
          <Link href="/booking" className="tv-btn tv-btn-primary mt-6">
            {en ? "Check dates" : "Cek jadwal"}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </aside>
      </div>
    </article>
  );
}
