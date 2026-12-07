"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLocale } from "../LocaleProvider";

interface DayInfo {
  free: number;
  max_capacity: number;
  is_weekend: boolean;
}

export function localDateStr(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function monthKey(y: number, m: number) {
  return `${y}-${String(m + 1).padStart(2, "0")}`;
}

/**
 * Zero-dependency calendar. Monday-first grid, 44px+ touch targets, weekend marked with a
 * quiet sand dot, fully booked days struck through. Availability comes from
 * /api/availability?month=YYYY-MM (same rules as the per-date check used on submit).
 */
export function DatePicker({
  value,
  onChange,
  minDate,
  paxCount,
  packageId,
}: {
  value: string;
  onChange: (date: string) => void;
  minDate: string;
  paxCount: number;
  /** Multi-day packages need every day free, so availability is asked per package */
  packageId?: string;
}) {
  const { locale, t } = useLocale();
  const initial = value ? new Date(`${value}T00:00:00`) : new Date();
  const [view, setView] = useState({ y: initial.getFullYear(), m: initial.getMonth() });
  const [cache, setCache] = useState<Record<string, Record<string, DayInfo>>>({});
  const [loading, setLoading] = useState(false);

  const key = `${monthKey(view.y, view.m)}|${packageId ?? ""}`;

  useEffect(() => {
    if (cache[key]) return;
    let active = true;
    setLoading(true);
    const pkgQs = packageId ? `&package=${encodeURIComponent(packageId)}` : "";
    fetch(`/api/availability?month=${monthKey(view.y, view.m)}${pkgQs}`)
      .then((r) => r.json())
      .then((json) => {
        if (active && json.days) setCache((c) => ({ ...c, [key]: json.days }));
      })
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [key, cache]);

  const days = cache[key];
  const today = localDateStr(new Date());

  const weekdayLabels = useMemo(() => {
    const base = new Date(Date.UTC(2024, 0, 1)); // a Monday
    return Array.from({ length: 7 }, (_, i) =>
      new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "id-ID", { weekday: "narrow", timeZone: "UTC" }).format(
        new Date(base.getTime() + i * 86400000)
      )
    );
  }, [locale]);

  const monthLabel = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "id-ID", {
    month: "long",
    year: "numeric",
  }).format(new Date(view.y, view.m, 1));

  const firstDow = (new Date(view.y, view.m, 1).getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstDow }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const minView = new Date(`${minDate}T00:00:00`);
  const canPrev = view.y > minView.getFullYear() || (view.y === minView.getFullYear() && view.m > minView.getMonth());

  const shift = (delta: number) =>
    setView((v) => {
      const d = new Date(v.y, v.m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="text-[17px] font-medium capitalize tracking-[-0.01em] text-[var(--tv-ink)]" aria-live="polite">
          {monthLabel}
        </p>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => shift(-1)}
            disabled={!canPrev}
            aria-label={t.booking.prevMonth}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--tv-ink)] transition-colors hover:bg-[var(--tv-surface-warm)] disabled:opacity-25"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => shift(1)}
            aria-label={t.booking.nextMonth}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--tv-ink)] transition-colors hover:bg-[var(--tv-surface-warm)]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-7 text-center text-[12px] text-[var(--tv-ink-faint)]" aria-hidden>
        {weekdayLabels.map((w, i) => (
          <span key={i} className={`py-2 ${i >= 5 ? "text-[var(--tv-ink-muted)]" : ""}`}>
            {w}
          </span>
        ))}
      </div>

      <div role="grid" className={`grid grid-cols-7 gap-y-1 transition-opacity ${loading && !days ? "opacity-50" : ""}`}>
        {cells.map((day, i) => {
          if (day === null) return <span key={`e${i}`} />;
          const ds = `${monthKey(view.y, view.m)}-${String(day).padStart(2, "0")}`;
          const info = days?.[ds];
          const dow = (firstDow + day - 1) % 7;
          const weekend = info ? info.is_weekend : dow >= 5;
          const past = ds < minDate;
          const full = info ? info.free === 0 || info.max_capacity < paxCount : false;
          const disabled = past || full;
          const selected = ds === value;
          const isToday = ds === today;

          return (
            <div key={ds} role="gridcell" className="flex justify-center">
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChange(ds)}
                aria-pressed={selected}
                aria-label={`${ds}${weekend ? " · weekend" : ""}${full ? ` · ${t.booking.legendFull}` : ""}`}
                className={`relative flex h-11 w-11 flex-col items-center justify-center rounded-full text-[15px] transition-colors sm:h-12 sm:w-12 ${
                  selected
                    ? "bg-[var(--tv-ink)] font-medium text-[var(--tv-canvas)]"
                    : disabled
                    ? "cursor-not-allowed text-[var(--tv-ink-faint)]/60"
                    : "text-[var(--tv-ink)] hover:bg-[var(--tv-surface-warm)]"
                } ${isToday && !selected ? "ring-1 ring-inset ring-[var(--tv-border-strong)]" : ""}`}
              >
                <span className={`tv-num leading-none ${full && !past ? "line-through decoration-[var(--tv-ink-faint)]" : ""}`}>
                  {day}
                </span>
                {weekend && !past && !full && (
                  <span
                    className={`absolute bottom-[7px] h-1 w-1 rounded-full ${
                      selected ? "bg-[var(--tv-sand)]" : "bg-[var(--tv-terracotta)]/70"
                    }`}
                  />
                )}
              </button>
            </div>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-[var(--tv-border)] pt-4 text-[12px] text-[var(--tv-ink-muted)]">
        <span className="inline-flex items-center gap-2">
          <span className="h-1 w-1 rounded-full bg-[var(--tv-terracotta)]/70" />
          {t.booking.legendWeekend}
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="tv-num line-through decoration-[var(--tv-ink-faint)]">12</span>
          {t.booking.legendFull}
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded-full ring-1 ring-inset ring-[var(--tv-border-strong)]" />
          {t.booking.legendToday}
        </span>
      </div>
    </div>
  );
}
