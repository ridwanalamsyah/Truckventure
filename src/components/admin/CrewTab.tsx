"use client";

import { tripVehicle } from "@/lib/fleet";
import React, { useMemo, useState } from "react";
import { Check, MapPin, Phone, Printer, Send, ShieldAlert } from "lucide-react";
import { buildAdminWaTemplate } from "@/lib/whatsapp";
import { formatTripDate } from "@/lib/i18n";
import { localDateStr } from "../booking/DatePicker";
import type { AdminActions, OverviewData } from "./useAdmin";
import { Empty, PanelHeader, Segmented, smallBtn } from "./ui";
import { ParticipantsEditor } from "./ParticipantsEditor";

/**
 * Field view for drivers/crew: one trip at a time, big tap rows, call & maps in thumb reach.
 * Designed for one-handed use on a phone in the field.
 */
export function CrewTab({ data, actions }: { data: OverviewData; actions: AdminActions }) {
  const today = localDateStr(new Date());
  const [scope, setScope] = useState<"upcoming" | "past">("upcoming");

  const trips = useMemo(() => {
    const active = data.bookings.filter((b) => !["cancelled", "expired"].includes(b.status));
    return scope === "upcoming"
      ? active.filter((b) => b.trip_date >= today).sort((a, b) => a.trip_date.localeCompare(b.trip_date))
      : active.filter((b) => b.trip_date < today).sort((a, b) => b.trip_date.localeCompare(a.trip_date));
  }, [data.bookings, scope, today]);

  const [activeId, setActiveId] = useState<string | null>(null);
  const current = trips.find((b) => b.id === activeId) ?? trips[0];

  return (
    <div>
      <PanelHeader title="Jadwal trip" sub="Centang sebelum mobil jalan. Tersimpan otomatis." />

      <div className="mt-6">
        <Segmented
          value={scope}
          onChange={(v) => {
            setScope(v);
            setActiveId(null);
          }}
          options={[
            { value: "upcoming", label: "Akan datang", count: data.bookings.filter((b) => b.trip_date >= today && !["cancelled", "expired"].includes(b.status)).length },
            { value: "past", label: "Sudah lewat" },
          ]}
        />
      </div>

      {trips.length === 0 ? (
        <Empty>Belum ada trip di daftar ini.</Empty>
      ) : (
        <>
          {/* Trip picker — horizontal on mobile */}
          <div className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
            {trips.map((b) => {
              const on = current?.id === b.id;
              const chk = data.checklists.find((c) => c.booking_id === b.id);
              const done = chk ? chk.items_json.filter((i) => i.checked).length : 0;
              const total = chk?.items_json.length ?? 0;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setActiveId(b.id)}
                  aria-pressed={on}
                  className={`min-h-[64px] shrink-0 rounded-[var(--tv-radius)] px-4 py-2.5 text-left transition-colors ${
                    on
                      ? "bg-[var(--tv-ink)] text-[var(--tv-canvas)]"
                      : "bg-[var(--tv-surface)] text-[var(--tv-ink)] ring-1 ring-inset ring-[var(--tv-border)]"
                  }`}
                >
                  <span className="tv-num block text-[13px] opacity-75">
                    {b.trip_date === today ? "Hari ini" : formatTripDate(b.trip_date, "id", { short: true })}
                  </span>
                  <span className="block max-w-[11rem] truncate text-[14px] font-medium">{b.customer_name}</span>
                  {total > 0 && (
                    <span className="tv-num block text-[12px] opacity-75">
                      {done}/{total} siap
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {current && <TripCard bookingId={current.id} data={data} actions={actions} />}
        </>
      )}
    </div>
  );
}

function TripCard({ bookingId, data, actions }: { bookingId: string; data: OverviewData; actions: AdminActions }) {
  const b = data.bookings.find((x) => x.id === bookingId)!;
  const pkg = data.packages.find((p) => p.id === b.package_id);
  const veh = tripVehicle(b, data.vehicles);
  const checklist = data.checklists.find((c) => c.booking_id === b.id);
  const done = checklist?.items_json.filter((i) => i.checked).length ?? 0;
  const total = checklist?.items_json.length ?? 0;
  const ready = total > 0 && done === total;

  return (
    <article className="mt-5 overflow-hidden rounded-[var(--tv-radius)] bg-[var(--tv-surface)] ring-1 ring-[var(--tv-border)]">
      <header className="px-5 pb-5 pt-5">
        <p className="tv-num text-[13px] text-[var(--tv-ink-muted)]">
          {b.booking_code} · {formatTripDate(b.trip_date, "id")}
        </p>
        <h3 className="mt-1 text-[22px] font-medium leading-tight tracking-[-0.02em] text-[var(--tv-ink)]">
          {b.customer_name} · {b.pax_count} orang
        </h3>
        <p className="mt-1 text-[14px] text-[var(--tv-ink-muted)]">
          {pkg?.title_id} · {veh?.short_name}
        </p>
        <p className="mt-3 flex gap-2 text-[14px] text-[var(--tv-ink)]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--tv-terracotta)]" />
          <span>
            Darurat: {b.emergency_contact}
            {b.dietary_notes ? ` · Makanan: ${b.dietary_notes}` : ""}
          </span>
        </p>
      </header>

      <div className="grid grid-cols-2 border-y border-[var(--tv-border)]">
        <a
          href={`tel:${b.customer_phone}`}
          className="flex min-h-[56px] items-center justify-center gap-2 text-[15px] font-medium text-[var(--tv-ink)] active:bg-[var(--tv-canvas)]"
        >
          <Phone className="h-4 w-4" /> Telepon tamu
        </a>
        {data.meeting_point?.maps_url ? (
          <a
            href={data.meeting_point.maps_url}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-[56px] items-center justify-center gap-2 border-l border-[var(--tv-border)] text-[15px] font-medium text-[var(--tv-ink)] active:bg-[var(--tv-canvas)]"
          >
            <MapPin className="h-4 w-4" /> Titik kumpul
          </a>
        ) : (
          <span className="border-l border-[var(--tv-border)]" />
        )}
      </div>

      <div className="space-y-4 border-b border-[var(--tv-border)] px-5 py-5">
        <ParticipantsEditor booking={b} actions={actions} editable={data.user.role !== "crew"} />
        <div className="flex flex-wrap gap-2">
          {pkg && veh && data.settings && (
            <a
              href={buildAdminWaTemplate({
                type: "briefing_h1",
                booking: b,
                pkg,
                vehicle: veh,
                crewName: data.crew_members?.find((c) => c.id === b.crew_id)?.full_name,
                settings: data.settings,
                siteUrl: typeof window !== "undefined" ? window.location.origin : undefined,
              })}
              target="_blank"
              rel="noreferrer"
              className={`${smallBtn} bg-[var(--tv-ink)] text-[var(--tv-canvas)]`}
            >
              <Send className="h-4 w-4" /> Kirim info H-1
            </a>
          )}
          <a
            href={`/admin/manifest?date=${b.trip_date}`}
            target="_blank"
            rel="noreferrer"
            className={`${smallBtn} bg-[var(--tv-surface)] text-[var(--tv-ink)] ring-1 ring-inset ring-[var(--tv-border)]`}
          >
            <Printer className="h-4 w-4" /> Manifest hari ini
          </a>
        </div>
      </div>

      {checklist ? (
        <>
          <div className="flex items-center justify-between px-5 pb-2 pt-5">
            <p className="text-[15px] font-medium text-[var(--tv-ink)]">Checklist pre-trip</p>
            <span className="tv-chip" data-tone={ready ? "ok" : "warn"}>
              {done}/{total}
            </span>
          </div>
          <ul>
            {checklist.items_json.map((item) => (
              <li key={item.key} className="border-t border-[var(--tv-border)] first:border-t-0">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={item.checked}
                  onClick={() => actions.toggleChecklist(b.id, item.key, !item.checked)}
                  className="flex min-h-[60px] w-full items-center gap-4 px-5 py-3 text-left active:bg-[var(--tv-canvas)]"
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border transition-colors ${
                      item.checked
                        ? "border-[var(--tv-olive)] bg-[var(--tv-olive)] text-white"
                        : "border-[var(--tv-border-strong)] bg-[var(--tv-surface)]"
                    }`}
                  >
                    {item.checked && <Check className="h-4 w-4" />}
                  </span>
                  <span
                    className={`text-[16px] leading-snug ${
                      item.checked ? "text-[var(--tv-ink-muted)] line-through decoration-[var(--tv-ink-faint)]" : "text-[var(--tv-ink)]"
                    }`}
                  >
                    {item.label_id}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <Empty>Checklist belum dibuat untuk trip ini.</Empty>
      )}
    </article>
  );
}
