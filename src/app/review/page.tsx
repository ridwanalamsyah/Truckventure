"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Send, Star } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";

function ReviewFormContent() {
  const { locale } = useLocale();
  const searchParams = useSearchParams();

  const [bookingCode, setBookingCode] = useState(searchParams.get("code") || "");
  const [authorName, setAuthorName] = useState("");
  const [authorCity, setAuthorCity] = useState("Bandung");
  const [rating, setRating] = useState(5);
  const [quote, setQuote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          booking_code: bookingCode,
          author_name: authorName,
          author_city: authorCity,
          rating,
          quote_id: quote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mengirim ulasan.");
      } else {
        setDone(true);
      }
    } catch {
      setError("Koneksi bermasalah.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 md:py-16">
      <p className="font-code text-[11px] uppercase tracking-[0.2em] text-[var(--tv-terracotta)]">
        ALUMNI FIELD REVIEW · H+1
      </p>
      <h1 className="mt-2 font-editorial text-4xl text-[var(--tv-ink)] sm:text-5xl">
        {locale === "en" ? "How was your overland trip?" : "Bagaimana pengalaman trip kemarin?"}
      </h1>
      <p className="mt-2 text-sm text-[var(--tv-ink-muted)]">
        {locale === "en"
          ? "Your honest story helps future guests and keeps our local Bandung crew sharp."
          : "Cerita singkat Anda sangat berarti untuk kru lokal kami dan membantu calon tamu lain memilih rute."}
      </p>

      {done ? (
        <div className="mt-8 rounded-sm border border-[var(--tv-olive)] bg-[var(--tv-surface)] p-8">
          <div className="flex items-center gap-2 text-[var(--tv-olive)]">
            <CheckCircle2 className="h-5 w-5" />
            <h2 className="font-editorial text-3xl text-[var(--tv-ink)]">
              {locale === "en" ? "Thank you for sharing!" : "Terima kasih atas ulasannya!"}
            </h2>
          </div>
          <p className="mt-2 text-sm text-[var(--tv-ink-muted)]">
            {locale === "en"
              ? "Your review is queued for quick moderation and will appear on our homepage soon."
              : "Ulasan Anda sudah diterima dan akan segera tampil di halaman utama setelah moderasi singkat admin."}
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="mt-8 space-y-5 rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-6 sm:p-8"
        >
          <div>
            <span className="block text-xs font-medium text-[var(--tv-ink)]">Rating Trip</span>
            <div className="mt-2 flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className={`rounded-sm border p-2 transition-colors ${
                    n <= rating
                      ? "border-[var(--tv-terracotta)] bg-[var(--tv-terracotta)]/10 text-[var(--tv-terracotta)]"
                      : "border-[var(--tv-border)] text-[var(--tv-border-strong)]"
                  }`}
                  aria-label={`${n} stars`}
                >
                  <Star className={`h-5 w-5 ${n <= rating ? "fill-current" : ""}`} />
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium">
                {locale === "en" ? "Your Name" : "Nama Anda"} *
              </span>
              <input
                required
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Mis. Dimas & Keluarga"
                className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium">
                {locale === "en" ? "City" : "Kota Asal"}
              </span>
              <input
                value={authorCity}
                onChange={(e) => setAuthorCity(e.target.value)}
                className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 text-sm"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-medium">
              {locale === "en" ? "Booking Code (optional)" : "Kode Booking (opsional)"}
            </span>
            <input
              value={bookingCode}
              onChange={(e) => setBookingCode(e.target.value.toUpperCase())}
              placeholder="TV-2026-041"
              className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 font-code text-sm uppercase"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium">
              {locale === "en" ? "Your Story" : "Cerita Perjalanan Anda"} *
            </span>
            <textarea
              required
              rows={4}
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              placeholder="Ceritakan bagian paling berkesan dari armada, kru, jalur, atau suasana camp..."
              className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 text-sm"
            />
          </label>

          {error && <p className="text-xs text-[var(--tv-danger)]">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="btn-tactile inline-flex items-center gap-2 rounded-sm bg-[var(--tv-ink)] px-6 py-3 text-sm font-medium text-white hover:bg-[var(--tv-terracotta)]"
          >
            <Send className="h-4 w-4" />
            <span>{submitting ? "..." : locale === "en" ? "Submit Review" : "Kirim Ulasan"}</span>
          </button>
        </form>
      )}
    </div>
  );
}

export default function ReviewPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center font-code text-xs">Loading...</div>}>
      <ReviewFormContent />
    </Suspense>
  );
}
