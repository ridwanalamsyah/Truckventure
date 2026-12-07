"use client";

import React, { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";

export default function CorporatePage() {
  const { t } = useLocale();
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/corporate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          estimated_pax: Number(form.estimated_pax),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mengirim permintaan.");
      } else {
        setSubmitted(true);
      }
    } catch {
      setError("Koneksi bermasalah. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 md:py-20">
      <p className="font-code text-[11px] uppercase tracking-[0.2em] text-[var(--tv-terracotta)]">
        CORPORATE &amp; COMMUNITY EXPEDITION
      </p>
      <h1 className="mt-2 font-editorial text-4xl text-[var(--tv-ink)] sm:text-5xl">
        {t.corporate.title}
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--tv-ink-muted)]">
        {t.corporate.subtitle}
      </p>

      {submitted ? (
        <div className="mt-10 rounded-sm border border-[var(--tv-olive)] bg-[var(--tv-surface)] p-8">
          <div className="flex items-center gap-3 text-[var(--tv-olive)]">
            <CheckCircle2 className="h-6 w-6" />
            <h2 className="font-editorial text-3xl text-[var(--tv-ink)]">
              {t.corporate.successTitle}
            </h2>
          </div>
          <p className="mt-3 text-sm text-[var(--tv-ink-muted)]">{t.corporate.successDesc}</p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="mt-10 space-y-5 rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-6 sm:p-8"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-[var(--tv-ink)]">
                {t.corporate.companyName} *
              </span>
              <input
                required
                type="text"
                value={form.company_name}
                onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                className="mt-1.5 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[var(--tv-ink)]">
                {t.corporate.contactName} *
              </span>
              <input
                required
                type="text"
                value={form.contact_name}
                onChange={(e) => setForm({ ...form, contact_name: e.target.value })}
                className="mt-1.5 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3.5 py-2.5 text-sm"
              />
            </label>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-[var(--tv-ink)]">{t.corporate.phone} *</span>
              <input
                required
                type="tel"
                placeholder="0812..."
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="mt-1.5 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[var(--tv-ink)]">{t.corporate.email}</span>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1.5 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3.5 py-2.5 text-sm"
              />
            </label>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-[var(--tv-ink)]">
                {t.corporate.estimatedPax} *
              </span>
              <input
                required
                type="number"
                min={2}
                max={200}
                value={form.estimated_pax}
                onChange={(e) => setForm({ ...form, estimated_pax: Number(e.target.value) })}
                className="mt-1.5 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3.5 py-2.5 font-code text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[var(--tv-ink)]">
                {t.corporate.preferredDate}
              </span>
              <input
                type="date"
                value={form.preferred_date}
                onChange={(e) => setForm({ ...form, preferred_date: e.target.value })}
                className="mt-1.5 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3.5 py-2.5 font-code text-sm"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-[var(--tv-ink)]">{t.corporate.notes}</span>
            <textarea
              rows={4}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="mt-1.5 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3.5 py-2.5 text-sm"
            />
          </label>

          {error && <p className="text-sm text-[var(--tv-danger)]">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="btn-tactile inline-flex items-center gap-2 rounded-sm bg-[var(--tv-ink)] px-6 py-3 text-sm font-medium text-[var(--tv-canvas)] hover:bg-[var(--tv-terracotta)] disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            <span>{submitting ? "..." : t.corporate.submitBtn}</span>
          </button>
        </form>
      )}
    </div>
  );
}
