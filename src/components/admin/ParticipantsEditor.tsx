"use client";

import React, { useEffect, useState } from "react";
import { Check, Copy, Plus, X } from "lucide-react";
import type { Booking } from "@/lib/types";
import type { AdminActions } from "./useAdmin";
import { inputCls, smallBtn } from "./ui";

/**
 * Who's on this trip: names, child flag and health notes, with the group link to chase
 * missing guests. Staff can add someone who sent their details over WhatsApp.
 */
export function ParticipantsEditor({
  booking,
  actions,
  editable = true,
}: {
  booking: Booking;
  actions: AdminActions;
  editable?: boolean;
}) {
  const people = booking.participants ?? [];
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", notes: "", is_child: false });
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => setOrigin(window.location.origin), []);

  const link = booking.group_token ? `${origin}/peserta/${booking.group_token}` : "";
  const full = people.length >= booking.pax_count;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await actions.updateBooking({ booking_id: booking.id, add_participant: form });
    if (ok) {
      setForm({ name: "", phone: "", notes: "", is_child: false });
      setAdding(false);
    }
  };

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[14px] font-medium text-[var(--tv-ink)]">Peserta</p>
        <span className="tv-chip tv-num" data-tone={full ? "ok" : "warn"}>
          {people.length}/{booking.pax_count}
        </span>
      </div>

      <ol className="mt-2 divide-y divide-[var(--tv-border)] rounded-[var(--tv-radius-sm)] bg-[var(--tv-surface)] ring-1 ring-[var(--tv-border)]">
        {people.map((p, i) => (
          <li key={p.id} className="flex items-start gap-3 px-3 py-2.5">
            <span className="tv-num w-5 shrink-0 pt-0.5 text-[12px] text-[var(--tv-ink-faint)]">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] text-[var(--tv-ink)]">
                {p.name}
                {p.is_child && <span className="ml-2 text-[12px] text-[var(--tv-ink-muted)]">anak</span>}
              </p>
              {(p.phone || p.notes) && (
                <p className="mt-0.5 text-[12px] leading-relaxed text-[var(--tv-ink-muted)]">
                  {p.phone && <span className="tv-num">{p.phone}</span>}
                  {p.phone && p.notes ? " · " : ""}
                  {p.notes && <span className="text-[var(--tv-terracotta-ink)]">{p.notes}</span>}
                </p>
              )}
            </div>
            {editable && p.added_by !== "booker" && (
              <button
                type="button"
                aria-label={`Hapus ${p.name}`}
                onClick={() => confirm(`Hapus ${p.name} dari daftar?`) && actions.updateBooking({ booking_id: booking.id, remove_participant_id: p.id })}
                className="-my-2 -mr-2 inline-flex h-11 w-11 shrink-0 items-center justify-center text-[var(--tv-ink-faint)] hover:text-[var(--tv-danger)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </li>
        ))}
        {Array.from({ length: Math.max(0, booking.pax_count - people.length) }).map((_, i) => (
          <li key={`e${i}`} className="flex items-center gap-3 px-3 py-2.5 text-[13px] text-[var(--tv-ink-faint)]">
            <span className="tv-num w-5 shrink-0 text-[12px]">{people.length + i + 1}</span>
            belum diisi
          </li>
        ))}
      </ol>

      {!full && (
        <div className="mt-3 flex flex-wrap gap-2">
          {link && (
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                } catch {
                  window.prompt("Link isi data peserta", link);
                }
              }}
              className={`${smallBtn} bg-[var(--tv-surface)] text-[var(--tv-ink)] ring-1 ring-inset ring-[var(--tv-border)]`}
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Tersalin" : "Salin link isi data"}
            </button>
          )}
          {editable && !adding && (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className={`${smallBtn} text-[var(--tv-ink-muted)] hover:text-[var(--tv-ink)]`}
            >
              <Plus className="h-4 w-4" /> Tambah manual
            </button>
          )}
        </div>
      )}

      {adding && (
        <form onSubmit={save} className="mt-3 grid gap-3 rounded-[var(--tv-radius-sm)] bg-[var(--tv-surface)] p-3 ring-1 ring-[var(--tv-border)] sm:grid-cols-2">
          <input
            required
            minLength={2}
            placeholder="Nama"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className={inputCls}
          />
          <input
            type="tel"
            placeholder="No. WA (opsional)"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className={`${inputCls} tv-num`}
          />
          <input
            placeholder="Catatan kesehatan / alergi (opsional)"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className={`${inputCls} sm:col-span-2`}
          />
          <label className="flex min-h-[44px] items-center gap-2 text-[14px] text-[var(--tv-ink)]">
            <input
              type="checkbox"
              checked={form.is_child}
              onChange={(e) => setForm({ ...form, is_child: e.target.checked })}
              className="h-5 w-5 accent-[var(--tv-ink)]"
            />
            Anak di bawah 12
          </label>
          <div className="flex gap-2 sm:justify-end">
            <button type="button" onClick={() => setAdding(false)} className={`${smallBtn} text-[var(--tv-ink-muted)]`}>
              Batal
            </button>
            <button type="submit" className={`${smallBtn} bg-[var(--tv-ink)] text-[var(--tv-canvas)]`}>
              Simpan
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
