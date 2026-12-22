"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { Check, MapPin } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import { formatTripDate } from "@/lib/i18n";

type Summary = {
  booking_code: string;
  booker_first_name: string;
  trip_date: string;
  package_title_id: string;
  package_title_en: string;
  start_time: string | null;
  vehicle: string;
  meeting_point: string;
  meeting_point_maps_url: string;
  pax_count: number;
  participants: { id: string; first_name: string; is_child: boolean }[];
  seats_left: number;
  locked: boolean;
};

const COPY = {
  id: {
    title: (n: string) => `Trip bareng ${n}`,
    sub: "Isi data dirimu supaya kru tahu siapa saja yang ikut. Cukup sekali, tidak perlu akun.",
    seats: (f: number, t: number) => `${f} dari ${t} orang sudah mengisi`,
    name: "Nama lengkap",
    phone: "No. WhatsApp (opsional)",
    notes: "Alergi, obat rutin, atau mabuk perjalanan? (opsional)",
    child: "Ini untuk anak di bawah 12 tahun (saya pendamping dewasanya)",
    waiver:
      "Saya ikut atas kemauan sendiri, sehat untuk perjalanan offroad, dan mengikuti arahan kru selama trip.",
    submit: "Simpan data saya",
    another: "Isi untuk orang lain",
    done: "Tersimpan. Sampai ketemu di trip!",
    full: "Semua kursi sudah terisi. Kalau namamu belum ada, kabari yang memesan.",
    locked: "Pengisian data untuk trip ini sudah ditutup.",
    notFound: "Link ini tidak ditemukan atau sudah tidak berlaku.",
    meet: "Titik kumpul",
    start: "Mulai",
    whoIn: "Yang sudah mengisi",
    childTag: "anak",
    privacy: "Nomor WA dan catatan kesehatanmu hanya dilihat tim Truckventure.",
  },
  en: {
    title: (n: string) => `Trip with ${n}`,
    sub: "Add your details so the crew knows who's coming. One time, no account needed.",
    seats: (f: number, t: number) => `${f} of ${t} guests added`,
    name: "Full name",
    phone: "WhatsApp number (optional)",
    notes: "Allergies, medication or motion sickness? (optional)",
    child: "This is for a child under 12 (I'm their adult companion)",
    waiver: "I'm joining by choice, fit for an off-road trip, and will follow the crew's instructions.",
    submit: "Save my details",
    another: "Add someone else",
    done: "Saved. See you on the trip!",
    full: "Every seat is filled. If your name is missing, tell the person who booked.",
    locked: "Guest details for this trip are closed.",
    notFound: "This link wasn't found or is no longer valid.",
    meet: "Meeting point",
    start: "Starts",
    whoIn: "Already added",
    childTag: "child",
    privacy: "Your number and health notes are only seen by the Truckventure team.",
  },
} as const;

export default function ParticipantPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const { locale } = useLocale();
  const c = COPY[locale];

  const [data, setData] = useState<Summary | null>(null);
  const [missing, setMissing] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", notes: "", is_child: false, waiver: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch(`/api/participants?token=${encodeURIComponent(token)}`)
      .then(async (r) => (r.ok ? setData(await r.json()) : setMissing(true)))
      .catch(() => setMissing(true));
  }, [token]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/participants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, ...form }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(json.error || "Error");
    setData(json);
    setSaved(true);
    setForm({ name: "", phone: "", notes: "", is_child: false, waiver: false });
  }

  if (missing) {
    return (
      <div className="tv-container max-w-xl py-24">
        <p className="tv-body">{c.notFound}</p>
        <Link href="/" className="tv-link mt-6 inline-flex min-h-[44px] items-center">
          Truckventure
        </Link>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="tv-container max-w-xl py-16">
        <div className="tv-skeleton h-80" />
      </div>
    );
  }

  const filled = data.pax_count - data.seats_left;
  const canAdd = !data.locked && data.seats_left > 0;

  return (
    <div className="tv-container max-w-xl pb-24 pt-10 md:pt-16">
      <p className="tv-num text-[13px] text-[var(--tv-ink-muted)]">{data.booking_code}</p>
      <h1 className="mt-2 text-[32px] font-medium leading-[1.08] tracking-[-0.03em] text-[var(--tv-ink)] md:text-[40px]">
        {c.title(data.booker_first_name)}
      </h1>
      <p className="tv-body mt-3 text-[15px]">{c.sub}</p>

      <dl className="mt-8 divide-y divide-[var(--tv-border)] border-y border-[var(--tv-border)] text-[15px]">
        <Row k={locale === "en" ? "Trip" : "Paket"} v={locale === "en" ? data.package_title_en : data.package_title_id} />
        <Row
          k={locale === "en" ? "Date" : "Tanggal"}
          v={`${formatTripDate(data.trip_date, locale)}${data.start_time ? ` · ${c.start} ${data.start_time}` : ""}`}
        />
        <div className="flex items-start justify-between gap-6 py-3">
          <dt className="text-[var(--tv-ink-muted)]">{c.meet}</dt>
          <dd className="text-right">
            {data.meeting_point_maps_url ? (
            <a
              href={data.meeting_point_maps_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-[var(--tv-ink)] underline decoration-[var(--tv-border-strong)] underline-offset-4"
            >
              <MapPin className="h-4 w-4 shrink-0" /> {data.meeting_point}
            </a>
            ) : (
              <span className="inline-flex min-h-[44px] items-center">{data.meeting_point}</span>
            )}
          </dd>
        </div>
      </dl>

      <section className="mt-10">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-[17px] font-medium text-[var(--tv-ink)]">{c.whoIn}</h2>
          <span className="tv-num text-[13px] text-[var(--tv-ink-muted)]">{c.seats(filled, data.pax_count)}</span>
        </div>
        <ol className="mt-3 flex flex-wrap gap-2">
          {data.participants.map((p) => (
            <li key={p.id} className="tv-chip">
              {p.first_name}
              {p.is_child ? ` · ${c.childTag}` : ""}
            </li>
          ))}
          {Array.from({ length: data.seats_left }).map((_, i) => (
            <li
              key={`empty-${i}`}
              className="inline-flex h-[30px] w-14 rounded-full border border-dashed border-[var(--tv-border-strong)]"
              aria-hidden
            />
          ))}
        </ol>
      </section>

      {saved && (
        <p role="status" className="mt-8 flex items-center gap-2 text-[15px] text-[var(--tv-success)]">
          <Check className="h-4 w-4" /> {c.done}
        </p>
      )}

      {data.locked ? (
        <p className="tv-body mt-10">{c.locked}</p>
      ) : !canAdd ? (
        <p className="tv-body mt-10">{c.full}</p>
      ) : saved ? (
        <button type="button" onClick={() => setSaved(false)} className="tv-btn tv-btn-secondary mt-6">
          {c.another}
        </button>
      ) : (
        <form onSubmit={submit} className="mt-10 space-y-5">
          <label className="block">
            <span className="tv-label">{c.name}</span>
            <input
              required
              minLength={2}
              maxLength={80}
              autoComplete="name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="tv-input"
            />
          </label>
          <label className="block">
            <span className="tv-label">{c.phone}</span>
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="tv-input tv-num"
            />
          </label>
          <label className="block">
            <span className="tv-label">{c.notes}</span>
            <textarea
              rows={2}
              maxLength={300}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="tv-input min-h-[88px] py-3"
            />
          </label>
          <label className="flex min-h-[44px] items-start gap-3 text-[14px] leading-relaxed text-[var(--tv-ink)]">
            <input
              type="checkbox"
              checked={form.is_child}
              onChange={(e) => setForm({ ...form, is_child: e.target.checked })}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--tv-ink)]"
            />
            {c.child}
          </label>
          <label className="flex min-h-[44px] items-start gap-3 rounded-[var(--tv-radius)] bg-[var(--tv-surface-warm)] p-4 text-[14px] leading-relaxed text-[var(--tv-ink)]">
            <input
              type="checkbox"
              required
              checked={form.waiver}
              onChange={(e) => setForm({ ...form, waiver: e.target.checked })}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--tv-ink)]"
            />
            {c.waiver}
          </label>
          {error && (
            <p role="alert" className="text-[14px] text-[var(--tv-danger)]">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy} className="tv-btn tv-btn-primary tv-btn-block">
            {busy ? "…" : c.submit}
          </button>
          <p className="tv-meta">{c.privacy}</p>
        </form>
      )}
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-start justify-between gap-6 py-3">
      <dt className="text-[var(--tv-ink-muted)]">{k}</dt>
      <dd className="text-right text-[var(--tv-ink)]">{v}</dd>
    </div>
  );
}
