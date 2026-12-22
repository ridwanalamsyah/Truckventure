"use client";

import { addDaysStr, packageDays } from "@/lib/dates";

import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { formatTripDate } from "@/lib/i18n";
import { fleetImageFor, optimized } from "@/lib/media";
import { localDateStr } from "../booking/DatePicker";
import type { AdminActions, OverviewData } from "./useAdmin";
import { Block, Empty, Field, PanelHeader, inputCls, smallBtn } from "./ui";

const REASONS: Record<string, string> = {
  service: "Servis berkala",
  offline_charter: "Charter offline",
  other: "Lainnya",
};

export function FleetTab({ data, actions }: { data: OverviewData; actions: AdminActions }) {
  const today = localDateStr(new Date());
  const [blockForm, setBlockForm] = useState({
    vehicle_id: data.vehicles[0]?.id ?? "",
    start_date: today,
    end_date: today,
    reason: "service",
    notes: "",
  });
  const [view, setView] = useState(() => {
    const d = new Date();
    return { y: d.getFullYear(), m: d.getMonth() };
  });

  const blocks = data.vehicle_blocks ?? [];
  const monthLabel = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(new Date(view.y, view.m, 1));
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const firstDow = (new Date(view.y, view.m, 1).getDay() + 6) % 7;
  const key = `${view.y}-${String(view.m + 1).padStart(2, "0")}`;
  const shift = (n: number) =>
    setView((v) => {
      const d = new Date(v.y, v.m + n, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  function dayState(vehicleId: string, ds: string) {
    if (blocks.some((bl) => bl.vehicle_id === vehicleId && ds >= bl.start_date && ds <= bl.end_date)) return "blocked";
    if (
      data.bookings.some(
        (b) =>
          (b.all_vehicles || b.vehicle_id === vehicleId) &&
          b.trip_date <= ds &&
          ds <= addDaysStr(b.trip_date, packageDays(data.packages.find((p) => p.id === b.package_id)) - 1) &&
          !["cancelled", "expired", "completed"].includes(b.status)
      )
    )
      return "booked";
    return "free";
  }

  return (
    <div className="space-y-8">
      <PanelHeader title="Armada" sub="Ketuk tanggal di kalender untuk menutupnya." />

      {/* Calendar per vehicle */}
      <section className="tv-panel p-5 md:p-6">
        <div className="flex items-center justify-between">
          <p className="text-[16px] font-medium capitalize text-[var(--tv-ink)]">{monthLabel}</p>
          <div className="flex gap-1">
            <button type="button" onClick={() => shift(-1)} aria-label="Bulan sebelumnya" className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-[var(--tv-surface-warm)]">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => shift(1)} aria-label="Bulan berikutnya" className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-[var(--tv-surface-warm)]">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-8 lg:grid-cols-2">
          {data.vehicles.map((v) => (
            <div key={v.id}>
              <div className="flex items-center gap-3">
                <img {...optimized(fleetImageFor(v.id), [128])} alt="" className="h-8 w-auto mix-blend-multiply" />
                <p className="text-[14px] font-medium text-[var(--tv-ink)]">{v.short_name}</p>
                <span className="tv-num text-[12px] text-[var(--tv-ink-muted)]">{v.plate_number}</span>
              </div>
              <div className="mt-3 grid grid-cols-7 gap-1 text-center">
                {["S", "S", "R", "K", "J", "S", "M"].map((d, i) => (
                  <span key={i} className="text-[11px] text-[var(--tv-ink-faint)]">
                    {d}
                  </span>
                ))}
                {Array.from({ length: firstDow }, (_, i) => (
                  <span key={`e${i}`} />
                ))}
                {Array.from({ length: daysInMonth }, (_, i) => {
                  const ds = `${key}-${String(i + 1).padStart(2, "0")}`;
                  const st = dayState(v.id, ds);
                  return (
                    <button
                      key={ds}
                      type="button"
                      onClick={() => setBlockForm((f) => ({ ...f, vehicle_id: v.id, start_date: ds, end_date: ds }))}
                      title={st === "blocked" ? "Diblokir" : st === "booked" ? "Ada booking" : "Kosong"}
                      className={`tv-num relative flex h-11 items-center justify-center rounded-[6px] text-[13px] transition-colors ${
                        st === "blocked"
                          ? "bg-[rgba(200,122,75,0.14)] text-[#8e5330]"
                          : st === "booked"
                          ? "bg-[var(--tv-ink)] text-[var(--tv-canvas)]"
                          : "text-[var(--tv-ink)] hover:bg-[var(--tv-surface-warm)]"
                      } ${ds === today ? "ring-1 ring-inset ring-[var(--tv-border-strong)]" : ""} ${
                        blockForm.vehicle_id === v.id && ds >= blockForm.start_date && ds <= blockForm.end_date
                          ? "outline outline-1 outline-offset-1 outline-[var(--tv-terracotta)]"
                          : ""
                      }`}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-[var(--tv-border)] pt-4 text-[12px] text-[var(--tv-ink-muted)]">
          <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-[3px] bg-[var(--tv-ink)]" />Ada booking</span>
          <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-[3px] bg-[rgba(200,122,75,0.3)]" />Diblokir</span>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Block title="Tutup tanggal" sub="Servis, charter offline, atau keperluan lain.">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await actions.createBlock(blockForm);
              setBlockForm((f) => ({ ...f, notes: "" }));
            }}
            className="grid grid-cols-2 gap-4"
          >
            <Field label="Unit">
              <select value={blockForm.vehicle_id} onChange={(e) => setBlockForm({ ...blockForm, vehicle_id: e.target.value })} className={inputCls}>
                {data.vehicles.map((v) => (
                  <option key={v.id} value={v.id}>{v.short_name}</option>
                ))}
              </select>
            </Field>
            <Field label="Alasan">
              <select value={blockForm.reason} onChange={(e) => setBlockForm({ ...blockForm, reason: e.target.value })} className={inputCls}>
                {Object.entries(REASONS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </Field>
            <Field label="Mulai">
              <input type="date" required value={blockForm.start_date} onChange={(e) => setBlockForm({ ...blockForm, start_date: e.target.value, end_date: e.target.value > blockForm.end_date ? e.target.value : blockForm.end_date })} className={`${inputCls} tv-num`} />
            </Field>
            <Field label="Selesai">
              <input type="date" required min={blockForm.start_date} value={blockForm.end_date} onChange={(e) => setBlockForm({ ...blockForm, end_date: e.target.value })} className={`${inputCls} tv-num`} />
            </Field>
            <Field label="Catatan" className="col-span-2">
              <input value={blockForm.notes} onChange={(e) => setBlockForm({ ...blockForm, notes: e.target.value })} placeholder="mis. ganti oli & cek kaki-kaki" className={inputCls} />
            </Field>
            <button type="submit" className={`${smallBtn} col-span-2 justify-self-start bg-[var(--tv-ink)] text-[var(--tv-canvas)]`}>
              Tutup tanggal
            </button>
          </form>

          <ul className="mt-6 border-t border-[var(--tv-border)]">
            {blocks.length === 0 && <Empty>Belum ada tanggal yang ditutup.</Empty>}
            {blocks.map((blk) => {
              const veh = data.vehicles.find((v) => v.id === blk.vehicle_id);
              return (
                <li key={blk.id} className="flex items-center justify-between gap-3 border-b border-[var(--tv-border)] py-3">
                  <div className="min-w-0">
                    <p className="text-[14px] text-[var(--tv-ink)]">
                      {veh?.short_name} · {REASONS[blk.reason] ?? blk.reason}
                    </p>
                    <p className="tv-num truncate text-[13px] text-[var(--tv-ink-muted)]">
                      {formatTripDate(blk.start_date, "id", { short: true })}
                      {blk.end_date !== blk.start_date ? ` – ${formatTripDate(blk.end_date, "id", { short: true })}` : ""}
                      {blk.notes ? ` · ${blk.notes}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => confirm("Buka lagi tanggal ini?") && actions.deleteBlock(blk.id)}
                    aria-label="Buka lagi tanggal"
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--tv-ink-muted)] hover:bg-[var(--tv-surface-warm)] hover:text-[var(--tv-danger)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        </Block>

        <Block title="Data mobil & servis" sub="Tersimpan otomatis saat kolom ditinggalkan.">
          <div className="space-y-6">
            {data.vehicles.map((v) => (
              <div key={v.id} className="border-t border-[var(--tv-border)] pt-5 first:border-t-0 first:pt-0">
                <p className="text-[14px] font-medium text-[var(--tv-ink)]">
                  {v.name}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-4">
                  <Field label="Maksimal tamu (tanpa driver)">
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={6}
                      key={`cap-${v.capacity}`}
                      defaultValue={v.capacity}
                      onBlur={(e) => Number(e.target.value) !== v.capacity && actions.updateVehicle(v.id, { capacity: Number(e.target.value) })}
                      className={`${inputCls} tv-num`}
                    />
                  </Field>
                  <Field label="Plat nomor">
                    <input
                      defaultValue={v.plate_number}
                      placeholder="D 1234 AB"
                      onBlur={(e) => e.target.value !== v.plate_number && actions.updateVehicle(v.id, { plate_number: e.target.value })}
                      className={`${inputCls} tv-num uppercase`}
                    />
                  </Field>
                  <Field label="Odometer (km)">
                    <input
                      type="number"
                      inputMode="numeric"
                      defaultValue={v.last_km}
                      onBlur={(e) => Number(e.target.value) !== v.last_km && actions.updateVehicleKm(v.id, Number(e.target.value), v.next_service_date)}
                      className={`${inputCls} tv-num`}
                    />
                  </Field>
                  <Field label="Servis berikutnya">
                    <input
                      type="date"
                      defaultValue={v.next_service_date}
                      onBlur={(e) => e.target.value !== v.next_service_date && actions.updateVehicleKm(v.id, v.last_km, e.target.value)}
                      className={`${inputCls} tv-num`}
                    />
                  </Field>
                </div>
              </div>
            ))}
          </div>
        </Block>
      </div>
    </div>
  );
}
