"use client";

import { tripVehicle } from "@/lib/fleet";
import React, { useMemo, useState } from "react";
import { ChevronDown, Eye, FileDown, MessageCircle, Phone, Search, X } from "lucide-react";
import { formatIDR, formatTripDate, getDict } from "@/lib/i18n";
import { statusTone } from "@/lib/status";
import { buildAdminWaTemplate } from "@/lib/whatsapp";
import type { Booking, BookingStatus } from "@/lib/types";
import type { AdminActions, OverviewData } from "./useAdmin";
import { Empty, Field, PanelHeader, Segmented, inputCls, smallBtn } from "./ui";
import { ManualBookingForm } from "./ManualBookingForm";
import { ParticipantsEditor } from "./ParticipantsEditor";

type Filter = "all" | "verify" | "pending" | "confirmed" | "reschedule" | "closed";

const FILTERS: { value: Filter; label: string; match: (b: Booking) => boolean }[] = [
  { value: "all", label: "Semua", match: () => true },
  { value: "verify", label: "Cek bukti", match: (b) => b.status === "waiting_verification" },
  { value: "pending", label: "Menunggu bayar", match: (b) => b.status === "pending_payment" },
  { value: "confirmed", label: "Terkonfirmasi", match: (b) => b.status === "dp_confirmed" || b.status === "paid" },
  { value: "reschedule", label: "Ganti tanggal", match: (b) => Boolean(b.reschedule_requested_date) },
  {
    value: "closed",
    label: "Selesai / batal",
    match: (b) => (["completed", "cancelled", "expired"] as BookingStatus[]).includes(b.status),
  },
];

const WA_TEMPLATES = [
  ["confirm_payment", "Konfirmasi bayar"],
  ["balance_h2", "Pelunasan H-2"],
  ["briefing_h1", "Info H-1"],
  ["thankyou_h1", "Terima kasih H+1"],
] as const;

export function BookingsTab({ data, actions }: { data: OverviewData; actions: AdminActions }) {
  const t = getDict("id");
  const [filter, setFilter] = useState<Filter>(() =>
    data.bookings.some((b) => b.status === "waiting_verification") ? "verify" : "all"
  );
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [proofUrl, setProofUrl] = useState<string | null>(null);

  const list = useMemo(() => {
    const f = FILTERS.find((x) => x.value === filter)!;
    const q = query.trim().toLowerCase();
    return data.bookings
      .filter(f.match)
      .filter(
        (b) =>
          !q ||
          b.booking_code.toLowerCase().includes(q) ||
          b.customer_name.toLowerCase().includes(q) ||
          b.customer_phone.includes(q)
      )
      .sort((a, b) => a.trip_date.localeCompare(b.trip_date));
  }, [data.bookings, filter, query]);

  return (
    <div>
      <PanelHeader title="Booking" sub="Cocokkan bukti dengan mutasi rekening, lalu tandai DP atau lunas." />
      <div className="mt-5">
        <ManualBookingForm data={data} actions={actions} />
      </div>

      <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <Segmented
          value={filter}
          onChange={setFilter}
          options={FILTERS.map((f) => ({ value: f.value, label: f.label, count: data.bookings.filter(f.match).length }))}
        />
        <label className="relative block md:w-64">
          <span className="sr-only">Cari booking</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 mt-1 h-4 w-4 -translate-y-1/2 text-[var(--tv-ink-faint)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Kode, nama, no. WA"
            className={`${inputCls} mt-2 pl-10 md:mt-0`}
          />
        </label>
      </div>

      <ul className="mt-6 overflow-hidden rounded-[var(--tv-radius)] bg-[var(--tv-surface)] ring-1 ring-[var(--tv-border)]">
        {list.length === 0 && <Empty>Tidak ada booking di filter ini.</Empty>}
        {list.map((b, i) => {
          const pkg = data.packages.find((p) => p.id === b.package_id);
          const veh = tripVehicle(b, data.vehicles);
          const crew = data.crew_members?.find((c) => c.id === b.crew_id);
          const proof = data.payments?.find((p) => p.booking_id === b.id && p.proof_image_url);
          const open = openId === b.id;

          return (
            <li key={b.id} className={i > 0 ? "border-t border-[var(--tv-border)]" : ""}>
              <button
                type="button"
                onClick={() => setOpenId(open ? null : b.id)}
                aria-expanded={open}
                className="grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-4 text-left transition-colors hover:bg-[var(--tv-canvas)] md:grid-cols-[7.5rem_1fr_10rem_9rem_auto] md:px-5"
              >
                <span className="tv-num order-2 text-[13px] text-[var(--tv-ink-muted)] md:order-none">
                  {formatTripDate(b.trip_date, "id", { short: true })}
                </span>
                <span className="order-1 col-span-2 min-w-0 md:order-none md:col-span-1">
                  <span className="block truncate text-[15px] font-medium text-[var(--tv-ink)]">{b.customer_name}</span>
                  <span className="tv-num block truncate text-[13px] text-[var(--tv-ink-muted)]">
                    {b.booking_code} · {pkg?.title_id} · {veh?.short_name} · {b.participants?.length ?? 0}/{b.pax_count} orang
                  </span>
                </span>
                <span className="tv-num order-3 hidden text-right text-[14px] text-[var(--tv-ink)] md:order-none md:block">
                  {formatIDR(b.total_amount)}
                </span>
                <span className="order-3 justify-self-end md:order-none md:justify-self-start">
                  <span className="tv-chip" data-tone={statusTone(b.status)}>
                    {t.statusLabels[b.status]}
                  </span>
                </span>
                <ChevronDown
                  className={`hidden h-4 w-4 text-[var(--tv-ink-faint)] transition-transform md:block ${open ? "rotate-180" : ""}`}
                />
              </button>

              {open && (
                <div className="space-y-6 border-t border-[var(--tv-border)] bg-[var(--tv-canvas)] px-4 py-5 md:px-5">
                  {b.reschedule_requested_date && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--tv-radius-sm)] bg-[var(--tv-surface)] px-4 py-3 ring-1 ring-[rgba(200,122,75,0.35)]">
                      <p className="text-[14px] text-[var(--tv-ink)]">
                        Minta ganti tanggal ke <strong className="font-medium">{formatTripDate(b.reschedule_requested_date, "id")}</strong>
                        {b.reschedule_reason ? ` · ${b.reschedule_reason}` : ""}
                      </p>
                      <button
                        type="button"
                        onClick={() => actions.updateBooking({ booking_id: b.id, trip_date: b.reschedule_requested_date })}
                        className={`${smallBtn} bg-[var(--tv-ink)] text-[var(--tv-canvas)]`}
                      >
                        Setujui
                      </button>
                      <button
                        type="button"
                        onClick={() => actions.updateBooking({ booking_id: b.id, reject_reschedule: true })}
                        className={`${smallBtn} text-[var(--tv-ink-muted)] ring-1 ring-inset ring-[var(--tv-border-strong)]`}
                      >
                        Tolak
                      </button>
                    </div>
                  )}

                  {b.proof_rejected_reason && (
                    <p className="text-[14px] text-[var(--tv-danger)]">Bukti ditolak: {b.proof_rejected_reason}</p>
                  )}

                  <dl className="grid grid-cols-2 gap-4 text-[14px] md:grid-cols-4">
                    <Info label="Total" value={formatIDR(b.total_amount)} />
                    <Info label="Sudah diterima" value={formatIDR(b.paid_amount)} />
                    <Info label="Skema" value={b.payment_scheme === "dp" ? `DP ${data.settings?.dp_percentage ?? 50}%` : "Lunas"} />
                    <Info label="WhatsApp" value={b.customer_phone} />
                    {b.promo_code && <Info label="Promo" value={b.promo_code} />}
                    {b.referral_code && <Info label="Referral" value={b.referral_code} />}
                    {b.voucher_code && <Info label="Voucher" value={b.voucher_code} />}
                    {b.dietary_notes && <Info label="Catatan makan" value={b.dietary_notes} />}
                    <Info label="Darurat" value={b.emergency_contact} />
                    {b.source === "manual" && <Info label="Sumber" value="Booking manual" />}
                  </dl>

                  <ParticipantsEditor booking={b} actions={actions} />

                  <div className="flex flex-wrap gap-2">
                    {proof?.proof_image_url && (
                      <button
                        type="button"
                        onClick={() => setProofUrl(proof.proof_image_url)}
                        className={`${smallBtn} bg-[var(--tv-surface)] text-[var(--tv-ink)] ring-1 ring-inset ring-[var(--tv-border-strong)]`}
                      >
                        <Eye className="h-4 w-4" /> Lihat bukti
                      </button>
                    )}
                    <a
                      href={`/api/bookings/${encodeURIComponent(b.booking_code)}/pdf?lang=id`}
                      className={`${smallBtn} bg-[var(--tv-surface)] text-[var(--tv-ink)] ring-1 ring-inset ring-[var(--tv-border-strong)]`}
                    >
                      <FileDown className="h-4 w-4" /> Kuitansi PDF
                    </a>
                    <button
                      type="button"
                      onClick={() => actions.updateBooking({ booking_id: b.id, status: "dp_confirmed" })}
                      className={`${smallBtn} bg-[var(--tv-olive)] text-white`}
                    >
                      DP diterima
                    </button>
                    <button
                      type="button"
                      onClick={() => actions.updateBooking({ booking_id: b.id, status: "paid" })}
                      className={`${smallBtn} bg-[var(--tv-ink)] text-[var(--tv-canvas)]`}
                    >
                      Tandai lunas
                    </button>
                    {b.status === "waiting_verification" && (
                      <button
                        type="button"
                        onClick={() => {
                          const reason = prompt("Kenapa buktinya ditolak? Tamu akan membaca ini.", "Nominal atau tanggal tidak terbaca.");
                          if (reason?.trim()) actions.updateBooking({ booking_id: b.id, reject_proof: reason });
                        }}
                        className={`${smallBtn} text-[var(--tv-ink)] ring-1 ring-inset ring-[var(--tv-border-strong)]`}
                      >
                        Tolak bukti
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Batalkan booking ${b.booking_code}?`)) {
                          actions.updateBooking({ booking_id: b.id, status: "cancelled" });
                        }
                      }}
                      className={`${smallBtn} text-[var(--tv-danger)] ring-1 ring-inset ring-[rgba(155,58,43,0.3)]`}
                    >
                      Batalkan
                    </button>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <Field label="Driver">
                      <select
                        value={b.crew_id || ""}
                        onChange={(e) => actions.updateBooking({ booking_id: b.id, crew_id: e.target.value || null })}
                        className={inputCls}
                      >
                        <option value="">Belum ditugaskan</option>
                        {data.crew_members?.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.full_name}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Link Google Drive dokumentasi">
                      <input
                        type="url"
                        defaultValue={b.gdrive_doc_url || ""}
                        placeholder="https://drive.google.com/…"
                        onBlur={(e) => {
                          if (e.target.value !== (b.gdrive_doc_url || "")) {
                            actions.updateBooking({ booking_id: b.id, gdrive_doc_url: e.target.value });
                          }
                        }}
                        className={inputCls}
                      />
                    </Field>
                  </div>

                  {pkg && veh && data.settings && (
                    <div>
                      <p className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--tv-ink-muted)]">
                        <MessageCircle className="h-3.5 w-3.5" /> Kirim pesan WhatsApp
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {(b.proof_rejected_reason ? [["proof_rejected", "Minta bukti baru"] as const, ...WA_TEMPLATES] : WA_TEMPLATES).map(([type, label]) => (
                          <a
                            key={type}
                            href={buildAdminWaTemplate({
                              type,
                              booking: b,
                              pkg,
                              vehicle: veh,
                              crewName: crew?.full_name,
                              settings: data.settings!,
                              siteUrl: typeof window !== "undefined" ? window.location.origin : undefined,
                            })}
                            target="_blank"
                            rel="noreferrer"
                            className={`${smallBtn} bg-[var(--tv-surface)] text-[var(--tv-ink)] ring-1 ring-inset ring-[var(--tv-border)] hover:ring-[var(--tv-ink)]`}
                          >
                            {label}
                          </a>
                        ))}
                        <a
                          href={`tel:${b.customer_phone}`}
                          className={`${smallBtn} text-[var(--tv-ink-muted)] hover:text-[var(--tv-ink)]`}
                        >
                          <Phone className="h-3.5 w-3.5" /> Telepon
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {proofUrl && <ProofModal url={proofUrl} onClose={() => setProofUrl(null)} />}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12px] text-[var(--tv-ink-muted)]">{label}</dt>
      <dd className="tv-num mt-0.5 break-words text-[var(--tv-ink)]">{value}</dd>
    </div>
  );
}

export function ProofModal({ url: stored, onClose }: { url: string; onClose: () => void }) {
  const isPdf = stored.startsWith("data:application/pdf") || stored.toLowerCase().endsWith(".pdf");
  // Receipts in private storage open through a short-lived signed link
  const url = stored.startsWith("storage:") || stored.startsWith("local:") ? `/api/admin/proof?ref=${encodeURIComponent(stored)}` : stored;
  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-[rgba(22,26,24,0.55)] p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Bukti transfer"
    >
      <div
        className="tv-fade-up flex max-h-[92svh] w-full max-w-xl flex-col overflow-hidden rounded-t-[16px] bg-[var(--tv-surface)] sm:rounded-[var(--tv-radius)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--tv-border)] px-5 py-2">
          <span className="text-[15px] font-medium text-[var(--tv-ink)]">Bukti transfer</span>
          <div className="flex items-center gap-1">
            <a href={url} target="_blank" rel="noreferrer" className={`${smallBtn} text-[var(--tv-ink-muted)] hover:text-[var(--tv-ink)]`}>
              Buka penuh
            </a>
            <button type="button" onClick={onClose} aria-label="Tutup" className="inline-flex h-11 w-11 items-center justify-center">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="overflow-auto bg-[var(--tv-canvas)] p-4">
          {isPdf ? (
            <iframe src={url} title="Bukti transfer" className="h-[70svh] w-full rounded-[var(--tv-radius-sm)]" />
          ) : (
            <img src={url} alt="Bukti transfer" className="mx-auto max-h-[75svh] w-auto rounded-[var(--tv-radius-sm)] object-contain" />
          )}
        </div>
      </div>
    </div>
  );
}
