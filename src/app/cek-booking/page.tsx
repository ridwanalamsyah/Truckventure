"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, Check, Download, FolderOpen, Plus } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import { ProofUpload } from "@/components/booking/ProofUpload";
import { CopyButton } from "@/components/booking/CopyButton";
import { GroupShare } from "@/components/booking/GroupShare";
import { DatePicker, localDateStr } from "@/components/booking/DatePicker";
import { addDaysStr, todayWib } from "@/lib/dates";
import { formatIDR, formatTripDate, localizeDuration } from "@/lib/i18n";
import { statusTone } from "@/lib/status";
import { fleetImageFor, optimized } from "@/lib/media";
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
  const c = t.checkBooking;
  const searchParams = useSearchParams();

  const [code, setCode] = useState(searchParams.get("code") || "");
  const [last4, setLast4] = useState(searchParams.get("last4") || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState<LookupPayload | null>(null);

  const [reschedOpen, setReschedOpen] = useState(false);
  const [reschedDate, setReschedDate] = useState("");
  const [reschedReason, setReschedReason] = useState("");
  const [reschedSent, setReschedSent] = useState(false);
  const [reschedError, setReschedError] = useState("");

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
        setError(c.notFound);
      } else {
        setData(json);
      }
    } catch {
      setError(c.networkError);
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

  async function handleReschedule(e: React.FormEvent) {
    e.preventDefault();
    if (!data || !reschedDate) return;
    setReschedError("");
    try {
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
      const json = await res.json().catch(() => null);
      if (!res.ok) return setReschedError(json?.error || c.networkError);
      setReschedSent(true);
      await runLookup(data.booking.booking_code, last4);
    } catch {
      setReschedError(c.networkError);
    }
  }

  const bk = data?.booking;
  const remaining = bk ? Math.max(0, bk.total_amount - bk.paid_amount) : 0;
  // What to transfer now: the deposit (or full amount) on a new booking, the balance after the deposit
  const dueNow = !bk || !data
    ? 0
    : bk.status === "pending_payment" && bk.payment_scheme === "dp"
      ? Math.round((bk.total_amount * (data.settings.dp_percentage || 30)) / 100)
      : remaining;
  const paying = bk?.status === "pending_payment" || (bk?.status === "dp_confirmed" && remaining > 0);
  const active = !!bk && !["cancelled", "expired", "completed"].includes(bk.status);
  const canReschedule = active && bk.trip_date >= addDaysStr(todayWib(), 3);

  return (
    <div className="tv-container-narrow tv-page">
      <h1 className="tv-h1 text-[var(--tv-ink)]">{c.title}</h1>
      <p className="tv-lead mt-3">{c.subtitle}</p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runLookup(code, last4);
        }}
        className="mt-10 grid gap-5 sm:grid-cols-[1fr_10rem_auto] sm:items-end"
      >
        <label>
          <span className="tv-label">{c.codeLabel}</span>
          <input
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="TV-7K3Q9P"
            autoCapitalize="characters"
            className="tv-input tv-num uppercase"
          />
        </label>
        <label>
          <span className="tv-label">{c.phoneLast4Label}</span>
          <input
            required
            inputMode="numeric"
            maxLength={4}
            value={last4}
            onChange={(e) => setLast4(e.target.value.replace(/\D/g, "").slice(0, 4))}
            placeholder="4455"
            className="tv-input tv-num tracking-[0.2em]"
          />
        </label>
        <button type="submit" disabled={loading} className="tv-btn tv-btn-primary">
          {loading ? "…" : c.searchBtn}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-6 border-l-2 border-[var(--tv-danger)] pl-4 text-[14px] text-[var(--tv-danger)]">
          {error}
        </p>
      )}

      {data && bk && (
        <div className="tv-fade-up mt-14">
          {/* ── Ticket ─────────────────────────────────────── */}
          <article className="overflow-hidden rounded-[var(--tv-radius)] bg-[var(--tv-surface)] ring-1 ring-[var(--tv-border)]">
            <header className="flex items-start justify-between gap-4 px-6 pt-6 sm:px-8 sm:pt-8">
              <div>
                <p className="tv-meta">
                  {c.ticketLabel} · <span className="tv-num">{bk.booking_code}</span>
                </p>
                <h2 className="tv-h2 mt-2 text-[var(--tv-ink)]">
                  {data.package ? (locale === "en" ? data.package.title_en : data.package.title_id) : bk.package_id}
                </h2>
              </div>
              <span className="tv-chip mt-1 shrink-0" data-tone={statusTone(bk.status)}>
                {t.statusLabels[bk.status]}
              </span>
            </header>

            {data.vehicle && (
              <div className="mx-6 mt-6 flex aspect-[21/8] items-end justify-center rounded-[var(--tv-radius-sm)] bg-[var(--tv-canvas)] px-8 pb-3 sm:mx-8">
                <img
                  {...optimized(fleetImageFor(data.vehicle.id), [384, 640])}
                  sizes="320px"
                  alt={data.vehicle.name}
                  className="max-h-full w-auto object-contain mix-blend-multiply"
                />
              </div>
            )}

            <dl className="grid grid-cols-2 gap-x-6 gap-y-6 px-6 py-8 sm:grid-cols-3 sm:px-8">
              <TicketField label={c.date} value={formatTripDate(bk.trip_date, locale)} />
              <TicketField
                label={c.guests}
                value={`${bk.pax_count} ${t.booking.person}${
                  data.package ? ` · ${localizeDuration(data.package.duration_label, locale)}` : ""
                }`}
              />
              <TicketField label={c.vehicle} value={data.vehicle ? `${data.vehicle.short_name} · ${data.vehicle.plate_number}` : "—"} />
              <TicketField label={c.leadGuest} value={bk.customer_name} />
              <TicketField label={c.assignedCrew} value={data.crew ? data.crew.full_name : c.notAssignedYet} />
              <div>
                <dt className="text-[13px] text-[var(--tv-ink-muted)]">{c.meetingPoint}</dt>
                <dd className="mt-1">
                  <a
                    href={data.settings.meeting_point_maps_url}
                    target="_blank"
                    rel="noreferrer"
                    className="tv-link inline-flex items-center gap-1 text-[15px]"
                  >
                    {data.settings.meeting_point_name.split("·")[0].trim()}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </dd>
              </div>
            </dl>

            {/* Perforation */}
            <div className="relative" aria-hidden>
              <div className="mx-6 border-t border-dashed border-[var(--tv-border-strong)] sm:mx-8" />
              <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-[var(--tv-canvas)] ring-1 ring-[var(--tv-border)]" />
              <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-[var(--tv-canvas)] ring-1 ring-[var(--tv-border)]" />
            </div>

            <dl className="tv-dl px-6 py-3 sm:px-8">
              <div>
                <dt>{c.total}</dt>
                <dd>{formatIDR(bk.total_amount)}</dd>
              </div>
              <div>
                <dt>{c.paid}</dt>
                <dd>{formatIDR(bk.paid_amount)}</dd>
              </div>
              <div>
                <dt>{c.remaining}</dt>
                <dd className={remaining > 0 ? "font-medium" : ""}>{formatIDR(remaining)}</dd>
              </div>
            </dl>

            <div className="flex flex-col gap-3 border-t border-[var(--tv-border)] px-6 py-6 sm:flex-row sm:px-8">
              <a
                href={`/api/bookings/${encodeURIComponent(bk.booking_code)}/pdf?last4=${encodeURIComponent(last4)}&lang=${locale}`}
                className="tv-btn tv-btn-primary"
              >
                <Download className="h-4 w-4" />
                {c.downloadPdf}
              </a>
              {bk.gdrive_doc_url && (
                <a href={bk.gdrive_doc_url} target="_blank" rel="noreferrer" className="tv-btn tv-btn-secondary">
                  <FolderOpen className="h-4 w-4" />
                  {c.gdriveDocs}
                </a>
              )}
            </div>
          </article>

          {!["cancelled", "expired"].includes(bk.status) && (
            <div className="mt-8">
              <GroupShare booking={bk} />
            </div>
          )}

          {/* ── Deposit, full payment or balance ─────────────── */}
          {paying && (
            <section className="mt-14">
              <h3 className="tv-h3 text-[var(--tv-ink)]">{bk.status === "dp_confirmed" ? c.payBalance : t.booking.transferTitle}</h3>
              {bk.status === "dp_confirmed" && <p className="tv-meta mt-1">{c.payBalanceNote}</p>}
              <dl className="tv-dl mt-5 border-y border-[var(--tv-border)]">
                <div>
                  <dt>{t.booking.dueNow}</dt>
                  <dd className="flex items-center gap-1">
                    <span className="tv-num text-[20px] font-medium">{formatIDR(dueNow)}</span>
                    <CopyButton value={String(dueNow)} message={t.booking.copiedAmount} label={t.booking.copy} />
                  </dd>
                </div>
                <div>
                  <dt>{t.booking.bank}</dt>
                  <dd>{data.settings.bank_name}</dd>
                </div>
                <div>
                  <dt>{t.booking.accountNumber}</dt>
                  <dd className="flex items-center gap-1">
                    <span className="tv-num text-[17px] font-medium">{data.settings.bank_account_number}</span>
                    <CopyButton
                      value={data.settings.bank_account_number.replace(/\D/g, "")}
                      message={t.booking.copied}
                      label={t.booking.copy}
                    />
                  </dd>
                </div>
                <div>
                  <dt>{t.booking.accountHolder}</dt>
                  <dd>{data.settings.bank_account_holder}</dd>
                </div>
              </dl>
              <div className="mt-6">
                <ProofUpload
                  bookingCode={bk.booking_code}
                  last4={last4}
                  amount={dueNow}
                  submitLabel={c.uploadProofAgain}
                  onUploaded={() => runLookup(bk.booking_code, last4)}
                />
              </div>
            </section>
          )}

          {/* ── Checklist + Reschedule ────────────────────── */}
          <div className="mt-14 grid gap-14 md:grid-cols-2 md:gap-10">
            <section>
              <h3 className="tv-h3 text-[var(--tv-ink)]">{t.faq.checklistTitle}</h3>
              <p className="tv-meta mt-1">{c.checklistNote}</p>
              <ul className="mt-5 space-y-3">
                {t.faq.checklist.map((item, i) => (
                  <li key={i} className="flex gap-3 text-[14px] leading-relaxed text-[var(--tv-ink-muted)]">
                    <span className="mt-[5px] h-3.5 w-3.5 shrink-0 rounded-[4px] border border-[var(--tv-border-strong)]" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>

            {active && (
            <section>
              <h3 className="tv-h3 text-[var(--tv-ink)]">{c.rescheduleTitle}</h3>
              <p className="tv-meta mt-1">{canReschedule ? c.rescheduleRule : c.rescheduleClosed}</p>
              {reschedSent || bk.reschedule_requested_date ? (
                <p className="mt-4 flex gap-2 text-[14px] leading-relaxed text-[var(--tv-success)]">
                  <Check className="mt-1 h-4 w-4 shrink-0" />
                  <span>
                    {c.rescheduleSent}
                    {bk.reschedule_requested_date && (
                      <span className="mt-1 block text-[var(--tv-ink)]">
                        {formatTripDate(bk.reschedule_requested_date, locale)}
                      </span>
                    )}
                  </span>
                </p>
              ) : !canReschedule ? null : !reschedOpen ? (
                <button
                  type="button"
                  onClick={() => setReschedOpen(true)}
                  className="mt-3 inline-flex min-h-[44px] items-center gap-2 text-[15px] font-medium text-[var(--tv-ink)]"
                >
                  <Plus className="h-4 w-4" /> {c.rescheduleDate}
                </button>
              ) : (
                <form onSubmit={handleReschedule} className="mt-5 space-y-5">
                  <div className="rounded-[var(--tv-radius)] border border-[var(--tv-border)] bg-[var(--tv-surface)] px-2 py-4 sm:px-4">
                    <DatePicker
                      value={reschedDate}
                      onChange={setReschedDate}
                      minDate={localDateStr(new Date(Date.now() + 86400000))}
                      paxCount={bk.pax_count}
                      packageId={bk.package_id}
                    />
                  </div>
                  {reschedDate && (
                    <p className="text-[14px] text-[var(--tv-ink)]">{formatTripDate(reschedDate, locale)}</p>
                  )}
                  <label className="block">
                    <span className="tv-label">{c.rescheduleReason}</span>
                    <input value={reschedReason} onChange={(e) => setReschedReason(e.target.value)} className="tv-input" />
                  </label>
                  <button type="submit" disabled={!reschedDate} className="tv-btn tv-btn-secondary">
                    {c.rescheduleBtn}
                  </button>
                  {reschedError && (
                    <p role="alert" className="text-[14px] text-[var(--tv-danger)]">
                      {reschedError}
                    </p>
                  )}
                </form>
              )}
            </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function TicketField({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[13px] text-[var(--tv-ink-muted)]">{label}</dt>
      <dd
        className="mt-1 break-words text-[15px] leading-snug text-[var(--tv-ink)]"
      >
        {value}
      </dd>
    </div>
  );
}

export default function CekBookingPage() {
  return (
    <Suspense fallback={<div className="tv-container-narrow tv-page"><div className="tv-skeleton h-64" /></div>}>
      <CekBookingContent />
    </Suspense>
  );
}
