"use client";

import React, { useState } from "react";
import { Check } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";

export default function CorporatePage() {
  const { locale, t } = useLocale();
  const en = locale === "en";
  const c = t.corporate;
  const [form, setForm] = useState({
    company_name: "",
    contact_name: "",
    phone: "",
    email: "",
    estimated_pax: 12,
    preferred_date: "",
    notes: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: k === "estimated_pax" ? Number(e.target.value) : e.target.value });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/corporate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, estimated_pax: Number(form.estimated_pax) }),
      });
      const data = await res.json();
      if (!res.ok) setError(en ? "Please complete the required fields." : data.error || "Gagal mengirim permintaan.");
      else setSubmitted(true);
    } catch {
      setError(en ? "Connection problem. Please try again." : "Koneksi bermasalah. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  const units = Math.max(1, Math.ceil(Number(form.estimated_pax || 0) / 6));
  const points = en
    ? [
        ["Multi-vehicle convoy", "Hilux and Jimny running together, one lead crew per vehicle."],
        ["Company invoicing", "Formal invoice and tax details for finance teams."],
        ["Tailored itinerary", "Team activity, drone reel, hotel pick-up — tell us what you need."],
      ]
    : [
        ["Konvoi multi-unit", "Hilux dan Jimny jalan bareng, satu kru utama tiap unit."],
        ["Invoice perusahaan", "Invoice resmi dan data pajak untuk tim finance."],
        ["Itinerary khusus", "Aktivitas tim, drone reel, jemput hotel — cukup ceritakan kebutuhannya."],
      ];

  return (
    <div className="tv-container tv-page">
      <div className="grid gap-14 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5">
          <p className="tv-eyebrow">Corporate</p>
          <h1 className="tv-h1 mt-5 text-[var(--tv-ink)]">{c.title}</h1>
          <p className="tv-lead mt-5">{c.subtitle}</p>
          <ul className="mt-12 border-b border-[var(--tv-border)]">
            {points.map(([title, desc]) => (
              <li key={title} className="border-t border-[var(--tv-border)] py-5">
                <p className="text-[15px] font-medium text-[var(--tv-ink)]">{title}</p>
                <p className="mt-1 text-[14px] leading-relaxed text-[var(--tv-ink-muted)]">{desc}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-7">
          {submitted ? (
            <div className="tv-fade-up border-t border-[var(--tv-ink)] pt-8">
              <p className="inline-flex items-center gap-2 text-[15px] text-[var(--tv-success)]">
                <Check className="h-4 w-4" /> {c.successTitle}
              </p>
              <p className="tv-body mt-3 text-[15px]">{c.successDesc}</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="grid gap-5 sm:grid-cols-2">
              <label>
                <span className="tv-label">{c.companyName} *</span>
                <input required className="tv-input" value={form.company_name} onChange={set("company_name")} autoComplete="organization" />
              </label>
              <label>
                <span className="tv-label">{c.contactName} *</span>
                <input required className="tv-input" value={form.contact_name} onChange={set("contact_name")} autoComplete="name" />
              </label>
              <label>
                <span className="tv-label">{c.phone} *</span>
                <input required type="tel" inputMode="tel" placeholder="0812…" className="tv-input" value={form.phone} onChange={set("phone")} autoComplete="tel" />
              </label>
              <label>
                <span className="tv-label">{c.email}</span>
                <input type="email" className="tv-input" value={form.email} onChange={set("email")} autoComplete="email" />
              </label>
              <label>
                <span className="tv-label">{c.estimatedPax} *</span>
                <input required type="number" min={2} max={200} inputMode="numeric" className="tv-input tv-num" value={form.estimated_pax} onChange={set("estimated_pax")} />
                <span className="tv-meta mt-2 block">
                  {en ? `≈ ${units} vehicle${units > 1 ? "s" : ""}` : `≈ ${units} unit kendaraan`}
                </span>
              </label>
              <label>
                <span className="tv-label">{c.preferredDate}</span>
                <input type="date" className="tv-input tv-num" value={form.preferred_date} onChange={set("preferred_date")} />
              </label>
              <label className="sm:col-span-2">
                <span className="tv-label">{c.notes}</span>
                <textarea rows={5} className="tv-input" value={form.notes} onChange={set("notes")} />
              </label>

              {error && (
                <p role="alert" className="border-l-2 border-[var(--tv-danger)] pl-4 text-[14px] text-[var(--tv-danger)] sm:col-span-2">
                  {error}
                </p>
              )}

              <div className="sm:col-span-2">
                <button type="submit" disabled={submitting} className="tv-btn tv-btn-primary w-full sm:w-auto">
                  {submitting ? "…" : c.submitBtn}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
