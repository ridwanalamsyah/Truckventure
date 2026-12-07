"use client";

import React from "react";

export function PanelHeader({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="text-[22px] font-medium tracking-[-0.02em] text-[var(--tv-ink)] md:text-[26px]">{title}</h2>
        {sub && <p className="tv-meta mt-1">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Block({ title, sub, children, className = "" }: { title: string; sub?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`tv-panel min-w-0 p-5 md:p-6 ${className}`}>
      <h3 className="text-[16px] font-medium text-[var(--tv-ink)]">{title}</h3>
      {sub && <p className="tv-meta mt-0.5">{sub}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="text-[12px] font-medium text-[var(--tv-ink-muted)]">{label}</span>
      {children}
    </label>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; count?: number }[];
}) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
      <div className="inline-flex gap-1.5" role="tablist">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => onChange(o.value)}
              className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-[13px] transition-colors ${
                on
                  ? "bg-[var(--tv-ink)] text-[var(--tv-canvas)]"
                  : "bg-[var(--tv-surface)] text-[var(--tv-ink-muted)] ring-1 ring-inset ring-[var(--tv-border)] hover:text-[var(--tv-ink)]"
              }`}
            >
              {o.label}
              {o.count !== undefined && (
                <span className={`tv-num text-[12px] ${on ? "text-[var(--tv-sand)]" : "text-[var(--tv-ink-faint)]"}`}>
                  {o.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-8 text-center text-[14px] text-[var(--tv-ink-muted)]">{children}</p>;
}

export const inputCls = "tv-input tv-input-compact";
export const smallBtn =
  "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-4 text-[13px] font-medium transition-colors";
