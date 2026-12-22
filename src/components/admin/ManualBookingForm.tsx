"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { formatIDR } from "@/lib/i18n";
import { localDateStr } from "../booking/DatePicker";
import type { AdminActions, OverviewData } from "./useAdmin";
import { Field, inputCls, smallBtn } from "./ui";

const EMPTY = {
  package_id: "",
  vehicle_id: "",
  trip_date: "",
  pax_count: 2,
  customer_name: "",
  customer_phone: "",
  emergency_contact: "",
  notes: "",
  payment: "unpaid" as "unpaid" | "dp" | "paid",
};

/** For bookings that come in over WhatsApp or in person. Same availability rules as the website. */
export function ManualBookingForm({ data, actions }: { data: OverviewData; actions: AdminActions }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    ...EMPTY,
    package_id: data.packages.find((p) => p.is_active)?.id ?? "",
    vehicle_id: data.vehicles[0]?.id ?? "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: k === "pax_count" ? Number(e.target.value) : e.target.value });

  const pkg = data.packages.find((p) => p.id === form.package_id);
  const vehicle = data.vehicles.find((v) => v.id === form.vehicle_id);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`${smallBtn} bg-[var(--tv-ink)] text-[var(--tv-canvas)]`}
      >
        <Plus className="h-4 w-4" /> Booking manual
      </button>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const err = await actions.createManualBooking(form);
    setBusy(false);
    if (err) setError(err);
    else {
      setForm({ ...form, ...EMPTY, package_id: form.package_id, vehicle_id: form.vehicle_id });
      setOpen(false);
    }
  };

  return (
    <form onSubmit={submit} className="tv-panel mt-6 grid gap-4 p-5 md:grid-cols-3 md:p-6">
      <div className="md:col-span-3">
        <h3 className="text-[16px] font-medium text-[var(--tv-ink)]">Booking manual</h3>
        <p className="tv-meta mt-1">Untuk pesanan lewat WhatsApp atau datang langsung. Jadwal tetap dicek supaya tidak bentrok.</p>
      </div>

      <Field label="Paket">
        <select value={form.package_id} onChange={set("package_id")} className={inputCls}>
          {data.packages
            .filter((p) => p.is_active)
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.title_id}
              </option>
            ))}
        </select>
      </Field>
      <Field label="Armada">
        <select value={form.vehicle_id} onChange={set("vehicle_id")} disabled={pkg?.all_vehicles} className={inputCls}>
          {pkg?.all_vehicles && <option value={form.vehicle_id}>Semua mobil · maks {pkg.max_pax}</option>}
          {!pkg?.all_vehicles && data.vehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.short_name} · maks {v.capacity}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Tanggal">
        <input type="date" required min={localDateStr(new Date())} value={form.trip_date} onChange={set("trip_date")} className={inputCls} />
      </Field>

      <Field label="Nama pemesan">
        <input required minLength={2} value={form.customer_name} onChange={set("customer_name")} className={inputCls} />
      </Field>
      <Field label="No. WhatsApp">
        <input required type="tel" value={form.customer_phone} onChange={set("customer_phone")} className={`${inputCls} tv-num`} />
      </Field>
      <Field label="Jumlah orang">
        <input
          type="number"
          min={1}
          max={pkg?.all_vehicles ? pkg.max_pax : vehicle?.capacity ?? 6}
          value={form.pax_count}
          onChange={set("pax_count")}
          className={`${inputCls} tv-num`}
        />
      </Field>

      <Field label="Kontak darurat (opsional)">
        <input value={form.emergency_contact} onChange={set("emergency_contact")} placeholder="Nama · no. HP" className={inputCls} />
      </Field>
      <Field label="Catatan (opsional)" className="md:col-span-2">
        <input value={form.notes} onChange={set("notes")} placeholder="Alergi, titik jemput, dll." className={inputCls} />
      </Field>

      <fieldset className="md:col-span-3">
        <legend className="text-[12px] font-medium text-[var(--tv-ink-muted)]">Pembayaran</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {(
            [
              ["unpaid", "Belum bayar (slot ditahan 2 jam)"],
              ["dp", "DP sudah masuk"],
              ["paid", "Sudah lunas"],
            ] as const
          ).map(([v, label]) => (
            <label
              key={v}
              className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full px-4 text-[13px] ring-1 ring-inset ${
                form.payment === v
                  ? "bg-[var(--tv-ink)] text-[var(--tv-canvas)] ring-[var(--tv-ink)]"
                  : "bg-[var(--tv-surface)] text-[var(--tv-ink)] ring-[var(--tv-border)]"
              }`}
            >
              <input
                type="radio"
                name="payment"
                value={v}
                checked={form.payment === v}
                onChange={() => setForm({ ...form, payment: v })}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      {pkg && (
        <p className="tv-meta md:col-span-3">
          Harga mengikuti paket: {formatIDR(pkg.base_price_weekday)} weekday / {formatIDR(pkg.base_price_weekend)} weekend
          {pkg.price_unit === "group" ? " per rombongan" : " per orang"}.
        </p>
      )}
      {error && (
        <p role="alert" className="text-[14px] text-[var(--tv-danger)] md:col-span-3">
          {error}
        </p>
      )}
      <div className="flex gap-2 md:col-span-3">
        <button type="submit" disabled={busy} className={`${smallBtn} bg-[var(--tv-ink)] text-[var(--tv-canvas)]`}>
          {busy ? "Menyimpan…" : "Simpan booking"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className={`${smallBtn} text-[var(--tv-ink-muted)]`}>
          Batal
        </button>
      </div>
    </form>
  );
}
