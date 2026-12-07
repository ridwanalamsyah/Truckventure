"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, Star } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";

function ReviewFormContent() {
  const { locale } = useLocale();
  const en = locale === "en";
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
      if (!res.ok) setError(en ? "Please complete your name and story." : data.error || "Gagal mengirim ulasan.");
      else setDone(true);
    } catch {
      setError(en ? "Connection problem. Please try again." : "Koneksi bermasalah. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  const ratingWords = en
    ? ["", "Not great", "Okay", "Good", "Great", "Unforgettable"]
    : ["", "Kurang", "Biasa", "Baik", "Seru banget", "Tak terlupakan"];

  return (
    <div className="tv-container-narrow tv-page">
      <p className="tv-eyebrow">{en ? "Guest review" : "Ulasan tamu"}</p>
      <h1 className="tv-h1 mt-5 text-[var(--tv-ink)]">
        {en ? "How was the trip?" : "Gimana trip kemarin?"}
      </h1>
      <p className="tv-lead mt-5">
        {en
          ? "A few honest lines help future guests choose a route, and keep our local crew sharp."
          : "Beberapa kalimat jujur dari Anda membantu calon tamu memilih rute, dan bikin kru lokal kami makin rapi."}
      </p>

      {done ? (
        <div className="tv-fade-up mt-14 border-t border-[var(--tv-ink)] pt-8">
          <p className="inline-flex items-center gap-2 text-[15px] text-[var(--tv-success)]">
            <Check className="h-4 w-4" />
            {en ? "Thank you for sharing" : "Terima kasih sudah berbagi"}
          </p>
          <p className="tv-body mt-3 text-[15px]">
            {en
              ? "Your review will appear on our homepage after a quick check by our team."
              : "Ulasan Anda akan tampil di halaman utama setelah dicek singkat oleh tim kami."}
          </p>
          <Link href="/" className="tv-btn tv-btn-secondary mt-8">
            {en ? "Back to home" : "Kembali ke beranda"}
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-14 space-y-10">
          <fieldset>
            <legend className="tv-label">{en ? "Your rating" : "Rating trip"}</legend>
            <div className="mt-3 flex items-center gap-4">
              <div className="flex" role="radiogroup">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={rating === n}
                    onClick={() => setRating(n)}
                    aria-label={`${n} / 5`}
                    className="inline-flex h-11 w-11 items-center justify-center"
                  >
                    <Star
                      className={`h-6 w-6 transition-colors ${
                        n <= rating ? "fill-[var(--tv-sand)] text-[var(--tv-sand)]" : "text-[var(--tv-border-strong)]"
                      }`}
                      strokeWidth={1.25}
                    />
                  </button>
                ))}
              </div>
              <span className="text-[14px] text-[var(--tv-ink-muted)]">{ratingWords[rating]}</span>
            </div>
          </fieldset>

          <div className="grid gap-5 sm:grid-cols-2">
            <label>
              <span className="tv-label">{en ? "Your name" : "Nama Anda"} *</span>
              <input
                required
                className="tv-input"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder={en ? "e.g. Dimas & family" : "mis. Dimas & keluarga"}
              />
            </label>
            <label>
              <span className="tv-label">{en ? "City" : "Kota asal"}</span>
              <input className="tv-input" value={authorCity} onChange={(e) => setAuthorCity(e.target.value)} />
            </label>
            <label className="sm:col-span-2">
              <span className="tv-label">{en ? "Your story" : "Cerita perjalanan"} *</span>
              <textarea
                required
                rows={5}
                className="tv-input"
                value={quote}
                onChange={(e) => setQuote(e.target.value)}
                placeholder={
                  en
                    ? "What stayed with you — the vehicle, the crew, the route, the camp?"
                    : "Bagian mana yang paling berkesan — armada, kru, jalur, atau suasana camp?"
                }
              />
            </label>
            <label className="sm:col-span-2">
              <span className="tv-label">{en ? "Booking code (optional)" : "Kode booking (opsional)"}</span>
              <input
                className="tv-input tv-num uppercase sm:max-w-[16rem]"
                value={bookingCode}
                onChange={(e) => setBookingCode(e.target.value.toUpperCase())}
                placeholder="TV-2026-041"
              />
            </label>
          </div>

          {error && <p role="alert" className="border-l-2 border-[var(--tv-danger)] pl-4 text-[14px] text-[var(--tv-danger)]">{error}</p>}

          <button type="submit" disabled={submitting} className="tv-btn tv-btn-primary w-full sm:w-auto">
            {submitting ? "…" : en ? "Send review" : "Kirim ulasan"}
          </button>
        </form>
      )}
    </div>
  );
}

export default function ReviewPage() {
  return (
    <Suspense fallback={<div className="tv-container-narrow tv-page"><div className="tv-skeleton h-64" /></div>}>
      <ReviewFormContent />
    </Suspense>
  );
}
