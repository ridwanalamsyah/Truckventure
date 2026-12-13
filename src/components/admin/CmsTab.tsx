"use client";

import React, { useState } from "react";
import { formatIDR } from "@/lib/i18n";
import type { SiteSettings } from "@/lib/types";
import type { AdminActions, OverviewData } from "./useAdmin";
import { Block, Empty, Field, PanelHeader, inputCls, smallBtn } from "./ui";

export function CmsTab({ data, actions }: { data: OverviewData; actions: AdminActions }) {
  const [promoForm, setPromoForm] = useState({ code: "", discount_type: "percent", value: "10", weekday_only: true });
  const [settings, setSettings] = useState<SiteSettings | null>(data.settings ?? null);

  const setS = (k: keyof SiteSettings) => (e: React.ChangeEvent<HTMLInputElement>) =>
    settings && setSettings({ ...settings, [k]: e.target.value });

  return (
    <div className="space-y-8">
      <PanelHeader title="Konten, promo & pengaturan" />

      <Block title="Harga paket" sub="Harga per orang (dikali jumlah peserta) atau harga flat per grup. Tersimpan otomatis saat kolom ditinggalkan.">
        <ul>
          {data.packages.map((pkg, i) => (
            <li
              key={pkg.id}
              className={`grid gap-3 py-4 md:grid-cols-[1fr_10rem_11rem_11rem] md:items-end md:gap-4 ${i > 0 ? "border-t border-[var(--tv-border)]" : "pt-0"}`}
            >
              <p className="text-[15px] font-medium text-[var(--tv-ink)] md:pb-3">{pkg.title_id}</p>
              <div className="grid grid-cols-2 gap-3 md:contents">
                <Field label="Satuan harga" className="col-span-2 md:col-span-1">
                  <select
                    defaultValue={pkg.price_unit ?? "pax"}
                    onChange={(e) => actions.savePackagePrice(pkg, pkg.base_price_weekday, pkg.base_price_weekend, e.target.value as "pax" | "group")}
                    className={inputCls}
                  >
                    <option value="pax">Per orang</option>
                    <option value="group">Per grup (flat)</option>
                  </select>
                </Field>
                <Field label="Weekday (Rp)">
                  <input
                    type="number"
                    inputMode="numeric"
                    defaultValue={pkg.base_price_weekday}
                    onBlur={(e) => Number(e.target.value) !== pkg.base_price_weekday && actions.savePackagePrice(pkg, Number(e.target.value), pkg.base_price_weekend)}
                    className={`${inputCls} tv-num`}
                  />
                </Field>
                <Field label="Weekend (Rp)">
                  <input
                    type="number"
                    inputMode="numeric"
                    defaultValue={pkg.base_price_weekend}
                    onBlur={(e) => Number(e.target.value) !== pkg.base_price_weekend && actions.savePackagePrice(pkg, pkg.base_price_weekday, Number(e.target.value))}
                    className={`${inputCls} tv-num`}
                  />
                </Field>
              </div>
            </li>
          ))}
        </ul>
      </Block>

      <div className="grid gap-6 lg:grid-cols-2">
        <Block title="Kode promo">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await actions.createPromo({ ...promoForm, value: Number(promoForm.value) });
              if (ok) setPromoForm({ code: "", discount_type: "percent", value: "10", weekday_only: true });
            }}
            className="grid grid-cols-2 gap-4"
          >
            <Field label="Kode">
              <input required value={promoForm.code} onChange={(e) => setPromoForm({ ...promoForm, code: e.target.value.toUpperCase() })} className={`${inputCls} uppercase`} placeholder="WEEKDAY10" />
            </Field>
            <Field label="Tipe">
              <select value={promoForm.discount_type} onChange={(e) => setPromoForm({ ...promoForm, discount_type: e.target.value })} className={inputCls}>
                <option value="percent">Persen (%)</option>
                <option value="fixed">Nominal (Rp)</option>
              </select>
            </Field>
            <Field label="Nilai">
              <input required type="number" inputMode="numeric" value={promoForm.value} onChange={(e) => setPromoForm({ ...promoForm, value: e.target.value })} className={`${inputCls} tv-num`} />
            </Field>
            <label className="flex min-h-[44px] items-center gap-3 self-end pb-0.5 text-[14px] text-[var(--tv-ink)]">
              <input type="checkbox" checked={promoForm.weekday_only} onChange={(e) => setPromoForm({ ...promoForm, weekday_only: e.target.checked })} className="h-5 w-5 accent-[var(--tv-ink)]" />
              Weekday saja
            </label>
            <button type="submit" className={`${smallBtn} col-span-2 justify-self-start bg-[var(--tv-ink)] text-[var(--tv-canvas)]`}>
              Tambah promo
            </button>
          </form>
          <ul className="mt-6 border-t border-[var(--tv-border)]">
            {!data.promos?.length && <Empty>Belum ada promo.</Empty>}
            {data.promos?.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 border-b border-[var(--tv-border)] py-3 text-[14px]">
                <span className="text-[var(--tv-ink)]">
                  <span className="tv-num font-medium">{p.code}</span>
                  <span className="text-[var(--tv-ink-muted)]"> · {p.discount_type === "percent" ? `${p.value}%` : formatIDR(p.value)}{p.weekday_only ? " · weekday" : ""}</span>
                </span>
                <span className="tv-num text-[13px] text-[var(--tv-ink-muted)]">
                  {p.used_count}/{p.max_uses} dipakai
                </span>
              </li>
            ))}
          </ul>
        </Block>

        {settings && data.user.role === "owner" && (
          <Block title="Rekening, kontak & tracking">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                actions.saveSettings(settings);
              }}
              className="grid grid-cols-2 gap-4"
            >
              <Field label="Bank">
                <input value={settings.bank_name} onChange={setS("bank_name")} className={inputCls} />
              </Field>
              <Field label="No. rekening">
                <input value={settings.bank_account_number} onChange={setS("bank_account_number")} className={`${inputCls} tv-num`} />
              </Field>
              <Field label="Atas nama" className="col-span-2">
                <input value={settings.bank_account_holder} onChange={setS("bank_account_holder")} className={inputCls} />
              </Field>
              <Field label="No. WA admin" className="col-span-2">
                <input value={settings.wa_admin_number} onChange={setS("wa_admin_number")} className={`${inputCls} tv-num`} />
              </Field>
              <Field label="Titik kumpul" className="col-span-2">
                <input value={settings.meeting_point_name} onChange={setS("meeting_point_name")} className={inputCls} />
              </Field>
              <Field label="Link Google Maps titik kumpul" className="col-span-2">
                <input value={settings.meeting_point_maps_url} onChange={setS("meeting_point_maps_url")} placeholder="https://maps.app.goo.gl/…" className={inputCls} />
              </Field>
              <Field label="Catatan pembayaran (tampil di halaman bayar)" className="col-span-2">
                <input value={settings.qris_note} onChange={setS("qris_note")} className={inputCls} />
              </Field>
              <Field label="DP (%)">
                <input type="number" min={10} max={100} value={settings.dp_percentage} onChange={setS("dp_percentage")} className={`${inputCls} tv-num`} />
              </Field>
              <span />
              <Field label="Meta Pixel">
                <input value={settings.meta_pixel_id} onChange={setS("meta_pixel_id")} className={`${inputCls} tv-num`} />
              </Field>
              <Field label="TikTok Pixel">
                <input value={settings.tiktok_pixel_id} onChange={setS("tiktok_pixel_id")} className={`${inputCls} tv-num`} />
              </Field>
              <Field label="GA4 ID" className="col-span-2">
                <input value={settings.ga4_id} onChange={setS("ga4_id")} className={`${inputCls} tv-num`} />
              </Field>
              <button type="submit" className={`${smallBtn} col-span-2 justify-self-start bg-[var(--tv-ink)] text-[var(--tv-canvas)]`}>
                Simpan pengaturan
              </button>
            </form>
          </Block>
        )}
      </div>
    </div>
  );
}
