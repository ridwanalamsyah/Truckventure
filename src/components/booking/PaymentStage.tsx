"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Copy, MessageCircle } from "lucide-react";
import { useLocale } from "../LocaleProvider";
import { ProofUpload } from "./ProofUpload";
import { GroupShare } from "./GroupShare";
import { copyText, useToast } from "../ui/Toast";
import { formatIDR, formatTripDate, localizeDuration } from "@/lib/i18n";
import { buildCustomerConfirmToAdminWa } from "@/lib/whatsapp";
import type { Booking, Package, SiteSettings, Vehicle } from "@/lib/types";

function useCountdown(target: string | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!target) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [target]);
  if (!target) return null;
  const ms = Math.max(0, new Date(target).getTime() - now);
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  return { ms, label: `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`, ratio: ms / 7_200_000 };
}

export function PaymentStage({
  booking: initialBooking,
  pkg,
  vehicle,
  dueNow,
  settings,
}: {
  booking: Booking;
  pkg: Package;
  vehicle: Vehicle;
  dueNow: number;
  settings: SiteSettings;
}) {
  const { locale, t } = useLocale();
  const toast = useToast();
  const [booking, setBooking] = useState(initialBooking);
  const [uploaded, setUploaded] = useState(false);
  const countdown = useCountdown(uploaded ? null : booking.hold_expires_at);

  const waLink = buildCustomerConfirmToAdminWa({ booking, pkg, vehicle, dueNow, settings });
  const last4 = booking.customer_phone.replace(/\D/g, "").slice(-4);
  const title = locale === "en" ? pkg.title_en : pkg.title_id;

  const copy = async (value: string, msg: string) => {
    if (await copyText(value)) toast.show(msg);
  };

  return (
    <div className="tv-container-narrow tv-page">
      <p className="tv-eyebrow">{t.booking.paymentStageTitle}</p>
      <h1 className="tv-h1 mt-5 text-[var(--tv-ink)]">
        <span className="tv-num">{booking.booking_code}</span>
      </h1>
      <p className="tv-lead mt-4">{t.booking.paymentStageLead}</p>

      {/* Hold countdown */}
      {countdown && (
        <div className="mt-10">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-[14px] text-[var(--tv-ink-muted)]">{t.booking.holdRemaining}</span>
            <span
              className={`tv-num text-[22px] font-medium tracking-[-0.01em] ${
                countdown.ms < 15 * 60_000 ? "text-[var(--tv-terracotta)]" : "text-[var(--tv-ink)]"
              }`}
            >
              {countdown.ms > 0 ? countdown.label : "0:00:00"}
            </span>
          </div>
          <div className="mt-3 h-px w-full bg-[var(--tv-border)]">
            <div
              className="h-px bg-[var(--tv-ink)] transition-[width] duration-1000 ease-linear"
              style={{ width: `${Math.min(100, countdown.ratio * 100)}%` }}
            />
          </div>
          {countdown.ms === 0 && <p className="mt-3 text-[14px] text-[var(--tv-danger)]">{t.booking.holdExpired}</p>}
        </div>
      )}

      {/* Transfer instructions */}
      <section className="mt-12">
        <h2 className="tv-h3 text-[var(--tv-ink)]">{t.booking.transferTitle}</h2>
        <dl className="tv-dl mt-5 border-y border-[var(--tv-border)]">
          <div>
            <dt>{t.booking.dueNow}</dt>
            <dd className="flex items-center gap-1">
              <span className="text-[20px] font-medium text-[var(--tv-ink)]">{formatIDR(dueNow)}</span>
              <CopyBtn onClick={() => copy(String(dueNow), t.booking.copiedAmount)} label={t.booking.copy} />
            </dd>
          </div>
          <div>
            <dt>{t.booking.bank}</dt>
            <dd>{settings.bank_name}</dd>
          </div>
          <div>
            <dt>{t.booking.accountNumber}</dt>
            <dd className="flex items-center gap-1">
              <span className="tv-num text-[17px] font-medium tracking-[0.02em]">{settings.bank_account_number}</span>
              <CopyBtn
                onClick={() => copy(settings.bank_account_number.replace(/\s/g, ""), t.booking.copied)}
                label={t.booking.copy}
              />
            </dd>
          </div>
          <div>
            <dt>{t.booking.accountHolder}</dt>
            <dd>{settings.bank_account_holder}</dd>
          </div>
        </dl>
        {settings.qris_note && <p className="tv-meta mt-4">{settings.qris_note}</p>}
      </section>

      {/* Upload */}
      <section className="mt-12">
        <h2 className="tv-h3 text-[var(--tv-ink)]">{t.booking.uploadProofTitle}</h2>
        <div className="mt-5">
          <ProofUpload
            bookingCode={booking.booking_code}
            last4={booking.customer_phone.replace(/\D/g, "").slice(-4)}
            amount={dueNow}
            submitLabel={t.booking.uploadProofBtn}
            onUploaded={(data) => {
              const next = (data as { booking?: Booking }).booking;
              if (next) setBooking(next);
              setUploaded(true);
            }}
          />
        </div>
      </section>

      {/* Who's coming: share the group link while the booker still has the group chat open */}
      {booking.pax_count > 1 && (
        <div className="mt-12">
          <GroupShare booking={booking} />
        </div>
      )}

      {/* Trip recap */}
      <section className="mt-12 rounded-[var(--tv-radius)] bg-[var(--tv-surface-warm)] px-5 py-2">
        <dl className="tv-dl">
          <div>
            <dt>{title}</dt>
            <dd>{localizeDuration(pkg.duration_label, locale)}</dd>
          </div>
          <div>
            <dt>{t.checkBooking.date}</dt>
            <dd>{formatTripDate(booking.trip_date, locale)}</dd>
          </div>
          <div>
            <dt>{t.checkBooking.vehicle}</dt>
            <dd>
              {vehicle.short_name} · {booking.pax_count} {t.booking.person}
            </dd>
          </div>
          <div>
            <dt>{t.booking.total}</dt>
            <dd>{formatIDR(booking.total_amount)}</dd>
          </div>
        </dl>
      </section>

      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <a href={waLink} target="_blank" rel="noreferrer" className="tv-btn tv-btn-secondary sm:flex-1">
          <MessageCircle className="h-4 w-4" />
          {t.booking.waConfirmBtn}
        </a>
        <Link
          href={`/cek-booking?code=${encodeURIComponent(booking.booking_code)}&last4=${encodeURIComponent(last4)}`}
          className="tv-btn tv-btn-ghost sm:flex-1"
        >
          {t.booking.checkStatusBtn}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {toast.node}
    </div>
  );
}

function CopyBtn({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="-mr-3 inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--tv-ink-muted)] transition-colors hover:bg-[var(--tv-surface-warm)] hover:text-[var(--tv-ink)]"
    >
      <Copy className="h-4 w-4" />
    </button>
  );
}
