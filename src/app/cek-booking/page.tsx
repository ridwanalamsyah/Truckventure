"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CalendarClock,
  Download,
  ExternalLink,
  FolderOpen,
  MapPin,
  Search,
  Upload,
  UserCheck,
} from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import { formatIDR } from "@/lib/i18n";
import type { Booking, BookingAddonItem, Package, SiteSettings, Vehicle } from "@/lib/types";

interface LookupPayload {
  booking: Booking;
  package: Package | null;
  vehicle: Vehicle | null;
  crew: { full_name: string; phone: string } | null;
  addons: BookingAddonItem[];
  settings: SiteSettings;
}

function CekBookingContent() {
  const { locale, t } = useLocale();
  const searchParams = useSearchParams();

  const [code, setCode] = useState(searchParams.get("code") || "TV-2026-041");
  const [last4, setLast4] = useState(searchParams.get("last4") || "4455");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState<LookupPayload | null>(null);

  const [reschedDate, setReschedDate] = useState("");
  const [reschedReason, setReschedReason] = useState("");
  const [reschedSent, setReschedSent] = useState(false);

  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofUploading, setProofUploading] = useState(false);

  async function runLookup(targetCode: string, targetLast4: string) {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `/api/bookings/lookup?code=${encodeURIComponent(targetCode)}&last4=${encodeURIComponent(targetLast4)}`
      );
      const json = await res.json();
      if (!res.ok) {
        setData(null);
        setError(t.checkBooking.notFound);
      } else {
        setData(json);
      }
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (searchParams.get("code") && searchParams.get("last4")) {
      runLookup(searchParams.get("code")!, searchParams.get("last4")!);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await runLookup(code, last4);
  }

  async function handleReschedule(e: React.FormEvent) {
    e.preventDefault();
    if (!data || !reschedDate) return;
    const res = await fetch("/api/bookings/lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        booking_code: data.booking.booking_code,
        last4,
        requested_date: reschedDate,
        reason: reschedReason,
      }),
    });
    if (res.ok) {
      setReschedSent(true);
      await runLookup(data.booking.booking_code, last4);
    }
  }

  async function handleProofUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!data || !proofFile) return;
    setProofUploading(true);
    const fd = new FormData();
    fd.append("booking_code", data.booking.booking_code);
    fd.append("amount", String(data.booking.total_amount));
    fd.append("proof", proofFile);
    const res = await fetch("/api/bookings/proof", { method: "POST", body: fd });
    setProofUploading(false);
    if (res.ok) {
      await runLookup(data.booking.booking_code, last4);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 md:py-16">
      <p className="font-code text-[11px] uppercase tracking-[0.2em] text-[var(--tv-olive)]">
        SELF-SERVICE E-TICKET PORTAL
      </p>
      <h1 className="mt-2 font-editorial text-4xl text-[var(--tv-ink)] sm:text-5xl">
        {t.checkBooking.title}
      </h1>
      <p className="mt-2 text-sm text-[var(--tv-ink-muted)]">{t.checkBooking.subtitle}</p>

      <form
        onSubmit={handleSubmit}
        className="mt-8 grid gap-3 rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-surface)] p-5 sm:grid-cols-12"
      >
        <label className="sm:col-span-5">
          <span className="block font-code text-[11px] uppercase text-[var(--tv-olive)]">
            {t.checkBooking.codeLabel}
          </span>
          <input
            required
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="TV-2026-041"
            className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2.5 font-code text-sm uppercase"
          />
        </label>
        <label className="sm:col-span-4">
          <span className="block font-code text-[11px] uppercase text-[var(--tv-olive)]">
            {t.checkBooking.phoneLast4Label}
          </span>
          <input
            required
            type="text"
            maxLength={4}
            value={last4}
            onChange={(e) => setLast4(e.target.value.replace(/\D/g, "").slice(0, 4))}
            placeholder="4455"
            className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2.5 font-code text-sm"
          />
        </label>
        <div className="flex items-end sm:col-span-3">
          <button
            type="submit"
            disabled={loading}
            className="btn-tactile flex w-full items-center justify-center gap-2 rounded-sm bg-[var(--tv-ink)] px-4 py-2.5 text-sm font-medium text-white hover:bg-[var(--tv-terracotta)]"
          >
            <Search className="h-4 w-4" />
            <span>{loading ? "..." : t.checkBooking.searchBtn}</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="mt-6 rounded-sm border border-[var(--tv-danger)] bg-[var(--tv-danger)]/5 px-4 py-3 text-sm text-[var(--tv-danger)]">
          {error}
        </div>
      )}

      {data && (
        <div className="mt-8 space-y-6">
          <div className="rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-surface)] p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--tv-border)] pb-5">
              <div>
                <p className="font-code text-xs text-[var(--tv-olive)]">
                  {data.booking.booking_code} · {data.booking.trip_date}
                </p>
                <h2 className="mt-1 font-editorial text-3xl text-[var(--tv-ink)]">
                  {data.package
                    ? locale === "en"
                      ? data.package.title_en
                      : data.package.title_id
                    : data.booking.package_id}
                </h2>
                <p className="mt-1 text-sm text-[var(--tv-ink-muted)]">
                  {data.booking.customer_name} · {data.booking.pax_count} pax ·{" "}
                  {data.vehicle?.name}
                </p>
              </div>
              <span className="rounded-sm bg-[var(--tv-ink)] px-3 py-1.5 font-code text-xs uppercase tracking-wider text-[var(--tv-canvas)]">
                {t.statusLabels[data.booking.status]}
              </span>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <div className="rounded-sm bg-[var(--tv-canvas)] p-4">
                <span className="font-code text-[10px] uppercase text-[var(--tv-olive)]">
                  Total / Dibayar
                </span>
                <p className="mt-1 font-code text-sm font-semibold text-[var(--tv-ink)]">
                  {formatIDR(data.booking.total_amount)}
                </p>
                <p className="font-code text-xs text-[var(--tv-olive)]">
                  Verified: {formatIDR(data.booking.paid_amount)}
                </p>
              </div>
              <div className="rounded-sm bg-[var(--tv-canvas)] p-4">
                <span className="flex items-center gap-1 font-code text-[10px] uppercase text-[var(--tv-olive)]">
                  <UserCheck className="h-3.5 w-3.5" /> {t.checkBooking.assignedCrew}
                </span>
                <p className="mt-1 text-sm font-medium text-[var(--tv-ink)]">
                  {data.crew ? data.crew.full_name : t.checkBooking.notAssignedYet}
                </p>
              </div>
              <div className="rounded-sm bg-[var(--tv-canvas)] p-4">
                <span className="flex items-center gap-1 font-code text-[10px] uppercase text-[var(--tv-olive)]">
                  <MapPin className="h-3.5 w-3.5" /> {t.checkBooking.meetingPoint}
                </span>
                <a
                  href={data.settings.meeting_point_maps_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[var(--tv-terracotta)] underline"
                >
                  {data.settings.meeting_point_name}
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>

            {/* Action buttons: PDF Download + Google Drive */}
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={`/api/bookings/${encodeURIComponent(data.booking.booking_code)}/pdf?last4=${encodeURIComponent(last4)}&lang=${locale}`}
                className="btn-tactile inline-flex items-center gap-2 rounded-sm bg-[var(--tv-ink)] px-5 py-3 text-xs font-medium text-[var(--tv-canvas)] hover:bg-[var(--tv-terracotta)]"
              >
                <Download className="h-4 w-4" />
                <span>{t.checkBooking.downloadPdf}</span>
              </a>

              {data.booking.gdrive_doc_url && (
                <a
                  href={data.booking.gdrive_doc_url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-tactile inline-flex items-center gap-2 rounded-sm border border-[var(--tv-olive)] bg-[var(--tv-surface-warm)] px-5 py-3 text-xs font-medium text-[var(--tv-ink)] hover:bg-[var(--tv-olive)] hover:text-white"
                >
                  <FolderOpen className="h-4 w-4" />
                  <span>{t.checkBooking.gdriveDocs}</span>
                </a>
              )}
            </div>
          </div>

          {/* Upload proof + Bank Transfer details if still pending_payment */}
          {data.booking.status === "pending_payment" && (
            <form
              onSubmit={handleProofUpload}
              className="rounded-sm border border-[var(--tv-terracotta)] bg-[var(--tv-surface)] p-5 space-y-3"
            >
              <h3 className="font-editorial text-2xl text-[var(--tv-ink)]">
                {t.checkBooking.uploadProofAgain}
              </h3>
              <div className="rounded-sm bg-[var(--tv-canvas)] p-3 text-xs text-[var(--tv-ink)]">
                <p>
                  Transfer Manual: <strong>{data.settings.bank_name}</strong>{" "}
                  <span className="font-code font-semibold">{data.settings.bank_account_number}</span>{" "}
                  a.n. <strong>{data.settings.bank_account_holder}</strong>
                </p>
                <p className="mt-1 text-[var(--tv-ink-muted)]">{data.settings.qris_note}</p>
              </div>
              <input
                type="file"
                required
                accept="image/*,.pdf"
                onChange={(e) => setProofFile(e.target.files?.[0] ?? null)}
                className="block w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={proofUploading || !proofFile}
                className="inline-flex items-center gap-2 rounded-sm bg-[var(--tv-terracotta)] px-4 py-2 text-xs font-medium text-white"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{proofUploading ? "..." : t.checkBooking.uploadProofAgain}</span>
              </button>
            </form>
          )}

          {/* Checklist + Reschedule */}
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-5">
              <h3 className="font-editorial text-2xl text-[var(--tv-ink)]">
                {t.faq.checklistTitle}
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-[var(--tv-ink-muted)]">
                {t.faq.checklist.map((item, idx) => (
                  <li key={idx}>• {item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-5">
              <h3 className="flex items-center gap-2 font-editorial text-2xl text-[var(--tv-ink)]">
                <CalendarClock className="h-5 w-5 text-[var(--tv-terracotta)]" />
                {t.checkBooking.rescheduleTitle}
              </h3>
              {reschedSent || data.booking.reschedule_requested_date ? (
                <p className="mt-3 text-sm text-[var(--tv-olive)]">
                  {t.checkBooking.rescheduleSent} ({data.booking.reschedule_requested_date})
                </p>
              ) : (
                <form onSubmit={handleReschedule} className="mt-3 space-y-3">
                  <input
                    required
                    type="date"
                    value={reschedDate}
                    min={new Date().toISOString().slice(0, 10)}
                    onChange={(e) => setReschedDate(e.target.value)}
                    className="w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 font-code text-xs"
                  />
                  <input
                    type="text"
                    placeholder={t.checkBooking.rescheduleReason}
                    value={reschedReason}
                    onChange={(e) => setReschedReason(e.target.value)}
                    className="w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-sm border border-[var(--tv-ink)] px-4 py-2 text-xs font-medium text-[var(--tv-ink)] hover:bg-[var(--tv-ink)] hover:text-white"
                  >
                    {t.checkBooking.rescheduleBtn}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CekBookingPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center font-code text-xs">Loading...</div>}>
      <CekBookingContent />
    </Suspense>
  );
}
