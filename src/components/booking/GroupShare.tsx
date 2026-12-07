"use client";

import React, { useEffect, useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { useLocale } from "../LocaleProvider";
import type { Booking } from "@/lib/types";

const COPY = {
  id: {
    title: "Data peserta",
    filled: (f: number, t: number) => `${f} dari ${t} orang sudah terdata`,
    hint: "Kirim link ini ke grup. Tiap orang isi nama & catatan kesehatannya sendiri, cukup sekali.",
    copy: "Salin link",
    copied: "Tersalin",
    wa: "Kirim ke grup WhatsApp",
    waText: (url: string) =>
      `Halo! Aku sudah booking trip Truckventure. Tolong isi data dirimu di sini ya (1 menit): ${url}`,
  },
  en: {
    title: "Guest list",
    filled: (f: number, t: number) => `${f} of ${t} guests added`,
    hint: "Send this link to your group. Everyone adds their own name and health notes, once.",
    copy: "Copy link",
    copied: "Copied",
    wa: "Send to WhatsApp group",
    waText: (url: string) => `Hi! I've booked a Truckventure trip. Please add your details here (1 minute): ${url}`,
  },
} as const;

/** "Who's coming" block for the booker: progress, names, and the shareable group link. */
export function GroupShare({ booking }: { booking: Pick<Booking, "group_token" | "pax_count" | "participants"> }) {
  const { locale } = useLocale();
  const c = COPY[locale];
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => setOrigin(window.location.origin), []);

  if (!booking.group_token) return null;
  const url = `${origin}/peserta/${booking.group_token}`;
  const people = booking.participants ?? [];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(c.copy, url);
    }
  };

  return (
    <section className="rounded-[var(--tv-radius)] bg-[var(--tv-surface)] p-5 ring-1 ring-[var(--tv-border)] sm:p-6">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="text-[17px] font-medium text-[var(--tv-ink)]">{c.title}</h3>
        <span className="tv-num text-[13px] text-[var(--tv-ink-muted)]">{c.filled(people.length, booking.pax_count)}</span>
      </div>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-[var(--tv-border)]" aria-hidden>
        <div
          className="h-full rounded-full bg-[var(--tv-olive)] transition-[width] duration-500"
          style={{ width: `${Math.min(100, (people.length / Math.max(1, booking.pax_count)) * 100)}%` }}
        />
      </div>
      {people.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2">
          {people.map((p) => (
            <li key={p.id} className="tv-chip">
              {p.name}
            </li>
          ))}
        </ul>
      )}
      {people.length < booking.pax_count && (
        <>
          <p className="tv-body mt-4 text-[14px]">{c.hint}</p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(c.waText(url))}`}
              target="_blank"
              rel="noreferrer"
              className="tv-btn tv-btn-primary tv-btn-sm"
            >
              <Share2 className="h-4 w-4" /> {c.wa}
            </a>
            <button type="button" onClick={copy} className="tv-btn tv-btn-secondary tv-btn-sm">
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? c.copied : c.copy}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
