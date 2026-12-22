"use client";

import React, { useState } from "react";
import { Download } from "lucide-react";
import { formatIDR } from "@/lib/i18n";
import type { AdminActions, OverviewData } from "./useAdmin";
import { Block, Empty, Field, PanelHeader, inputCls, smallBtn } from "./ui";

const CATEGORIES: Record<string, string> = {
  fuel: "BBM",
  crew_fee: "Fee driver",
  food: "Logistik makan",
  ticket: "Tiket kawasan",
  other: "Lainnya",
};

export function FinanceTab({ data, actions }: { data: OverviewData; actions: AdminActions }) {
  const fin = data.finance!;
  const [form, setForm] = useState({ booking_id: data.bookings[0]?.id ?? "", category: "fuel", amount: "", notes: "" });
  const margin = fin.revenue > 0 ? Math.round((fin.net_profit / fin.revenue) * 100) : 0;

  return (
    <div className="space-y-8">
      <PanelHeader
        title="Keuangan & audit"
        sub="Omzet dihitung dari pembayaran yang sudah diverifikasi."
        action={
          <div className="flex flex-wrap gap-2">
            <a href="/api/admin/finance?format=csv" className={`${smallBtn} bg-[var(--tv-surface)] text-[var(--tv-ink)] ring-1 ring-inset ring-[var(--tv-border-strong)]`}>
              <Download className="h-4 w-4" /> Export CSV
            </a>
            <a href="/api/admin/backup" className={`${smallBtn} bg-[var(--tv-surface)] text-[var(--tv-ink)] ring-1 ring-inset ring-[var(--tv-border-strong)]`}>
              <Download className="h-4 w-4" /> Unduh backup
            </a>
          </div>
        }
      />

      <dl className="grid overflow-hidden rounded-[var(--tv-radius)] bg-[var(--tv-surface)] ring-1 ring-[var(--tv-border)] sm:grid-cols-3">
        {[
          ["Omzet terverifikasi", formatIDR(fin.revenue), ""],
          ["Biaya trip", `−${formatIDR(fin.total_expenses)}`, ""],
          ["Profit bersih", formatIDR(fin.net_profit), `margin ${margin}%`],
        ].map(([k, v, hint], i) => (
          <div key={k} className={`px-5 py-5 ${i > 0 ? "border-t border-[var(--tv-border)] sm:border-l sm:border-t-0" : ""}`}>
            <dt className="text-[13px] text-[var(--tv-ink-muted)]">{k}</dt>
            <dd className="tv-num mt-1 text-[22px] font-medium tracking-[-0.01em] text-[var(--tv-ink)]">{v}</dd>
            {hint && <dd className="tv-num text-[12px] text-[var(--tv-ink-muted)]">{hint}</dd>}
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-2">
        <Block title="Catat biaya operasional">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (await actions.addExpense({ ...form, amount: Number(form.amount) })) setForm((f) => ({ ...f, amount: "", notes: "" }));
            }}
            className="grid grid-cols-2 gap-4"
          >
            <Field label="Trip" className="col-span-2">
              <select value={form.booking_id} onChange={(e) => setForm({ ...form, booking_id: e.target.value })} className={inputCls}>
                {data.bookings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.booking_code} · {b.customer_name} ({b.trip_date})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Kategori">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputCls}>
                {Object.entries(CATEGORIES).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </Field>
            <Field label="Nominal (Rp)">
              <input required type="number" inputMode="numeric" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className={`${inputCls} tv-num`} />
            </Field>
            <Field label="Catatan" className="col-span-2">
              <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="mis. Dexlite full tank Hilux" className={inputCls} />
            </Field>
            <button type="submit" className={`${smallBtn} col-span-2 justify-self-start bg-[var(--tv-ink)] text-[var(--tv-canvas)]`}>
              Catat biaya
            </button>
          </form>

          <ul className="mt-6 border-t border-[var(--tv-border)]">
            {fin.expenses.length === 0 && <Empty>Belum ada biaya tercatat.</Empty>}
            {fin.expenses.slice(0, 8).map((x) => {
              const b = data.bookings.find((bk) => bk.id === x.booking_id);
              return (
                <li key={x.id} className="flex items-center justify-between gap-3 border-b border-[var(--tv-border)] py-3 text-[14px]">
                  <span className="min-w-0 truncate text-[var(--tv-ink)]">
                    {CATEGORIES[x.category] ?? x.category}
                    <span className="text-[var(--tv-ink-muted)]"> · {b?.booking_code}{x.notes ? ` · ${x.notes}` : ""}</span>
                  </span>
                  <span className="tv-num shrink-0 text-[var(--tv-ink)]">{formatIDR(x.amount)}</span>
                </li>
              );
            })}
          </ul>
        </Block>

        <Block title="Audit log" sub="Aktivitas terbaru staf.">
          <ul className="max-h-[28rem] overflow-y-auto">
            {!data.audit_logs?.length && <Empty>Belum ada aktivitas.</Empty>}
            {data.audit_logs?.map((log) => (
              <li key={log.id} className="border-b border-[var(--tv-border)] py-3 text-[13px] last:border-b-0">
                <p className="text-[var(--tv-ink)]">
                  <span className="tv-code">{log.action}</span> · {log.actor_name}
                </p>
                <p className="tv-num text-[12px] text-[var(--tv-ink-muted)]">
                  {log.entity_id} · {new Date(log.created_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}
                </p>
              </li>
            ))}
          </ul>
        </Block>
      </div>
    </div>
  );
}
