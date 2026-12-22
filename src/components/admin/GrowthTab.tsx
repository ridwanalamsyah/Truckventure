"use client";

import React, { useState } from "react";
import { Star } from "lucide-react";
import { formatIDR, formatTripDate } from "@/lib/i18n";
import { buildWaLink } from "@/lib/whatsapp";
import type { AdminActions, OverviewData } from "./useAdmin";
import { Block, Empty, Field, PanelHeader, Segmented, inputCls, smallBtn } from "./ui";

type Sub = "referral" | "voucher" | "review" | "journal" | "leads";

const CATEGORY: Record<string, string> = { villa: "Villa", hotel: "Hotel", cafe: "Kafe", creator: "Kreator", other: "Lainnya" };
const VOUCHER_STATUS: Record<string, [string, "ok" | "warn" | "bad" | undefined]> = {
  pending_payment: ["Menunggu bayar", "warn"],
  active: ["Aktif", "ok"],
  redeemed: ["Terpakai", undefined],
  expired: ["Kedaluwarsa", "bad"],
};

export function GrowthTab({ data, actions }: { data: OverviewData; actions: AdminActions }) {
  const pendingReviews = data.reviews?.filter((r) => r.status === "pending").length ?? 0;
  const newLeads =
    (data.corporate_inquiries?.filter((c) => c.status === "new").length ?? 0) +
    (data.waitlist_leads?.filter((w) => !w.notified).length ?? 0);
  const [sub, setSub] = useState<Sub>(pendingReviews ? "review" : "referral");

  return (
    <div>
      <PanelHeader title="Referral, voucher, ulasan & leads" />
      <div className="mt-6">
        <Segmented
          value={sub}
          onChange={setSub}
          options={[
            { value: "referral", label: "Referral", count: data.referral_partners?.length },
            { value: "voucher", label: "Gift voucher", count: data.gift_vouchers?.length },
            { value: "review", label: "Ulasan", count: pendingReviews },
            { value: "journal", label: "Jurnal" },
            { value: "leads", label: "Leads", count: newLeads },
          ]}
        />
      </div>
      <div className="mt-6">
        {sub === "referral" && <Referral data={data} actions={actions} />}
        {sub === "voucher" && <Vouchers data={data} actions={actions} />}
        {sub === "review" && <Reviews data={data} actions={actions} />}
        {sub === "journal" && <Journal data={data} actions={actions} />}
        {sub === "leads" && <Leads data={data} actions={actions} />}
      </div>
    </div>
  );
}

function Referral({ data, actions }: { data: OverviewData; actions: AdminActions }) {
  const blank = { code: "", partner_name: "", category: "villa", commission_type: "percent", commission_value: "10" };
  const [form, setForm] = useState(blank);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <section className="tv-panel overflow-hidden">
        {!data.referral_partners?.length && <Empty>Belum ada partner.</Empty>}
        <ul>
          {data.referral_partners?.map((p, i) => (
            <li key={p.id} className={`grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 px-5 py-4 ${i > 0 ? "border-t border-[var(--tv-border)]" : ""}`}>
              <span className="min-w-0">
                <span className="tv-num block text-[15px] font-medium text-[var(--tv-ink)]">{p.code}</span>
                <span className="block truncate text-[13px] text-[var(--tv-ink-muted)]">
                  {p.partner_name} · {CATEGORY[p.category] ?? p.category} ·{" "}
                  {p.commission_type === "percent" ? `${p.commission_value}%` : formatIDR(p.commission_value)}
                </span>
              </span>
              <span className="text-right">
                <span className="tv-num block text-[15px] text-[var(--tv-ink)]">{formatIDR(p.total_commission)}</span>
                <span className="tv-num block text-[13px] text-[var(--tv-ink-muted)]">{p.bookings_count} booking</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
      <Block title="Tambah partner">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (await actions.addReferralPartner({ ...form, commission_value: Number(form.commission_value) })) setForm(blank);
          }}
          className="grid grid-cols-2 gap-4"
        >
          <Field label="Kode" className="col-span-2">
            <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="VILLADAGO" className={`${inputCls} uppercase`} />
          </Field>
          <Field label="Nama partner" className="col-span-2">
            <input required value={form.partner_name} onChange={(e) => setForm({ ...form, partner_name: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Kategori">
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputCls}>
              {Object.entries(CATEGORY).filter(([k]) => k !== "other").map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </Field>
          <Field label="Komisi (%)">
            <input required type="number" inputMode="numeric" value={form.commission_value} onChange={(e) => setForm({ ...form, commission_value: e.target.value })} className={`${inputCls} tv-num`} />
          </Field>
          <button type="submit" className={`${smallBtn} col-span-2 justify-self-start bg-[var(--tv-ink)] text-[var(--tv-canvas)]`}>
            Tambah partner
          </button>
        </form>
      </Block>
    </div>
  );
}

function Vouchers({ data, actions }: { data: OverviewData; actions: AdminActions }) {
  return (
    <section className="tv-panel overflow-hidden">
      {!data.gift_vouchers?.length && <Empty>Belum ada gift voucher.</Empty>}
      <ul>
        {data.gift_vouchers?.map((v, i) => {
          const [label, tone] = VOUCHER_STATUS[v.status] ?? [v.status, undefined];
          return (
            <li key={v.id} className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 ${i > 0 ? "border-t border-[var(--tv-border)]" : ""}`}>
              <div className="min-w-0">
                <p className="text-[15px] text-[var(--tv-ink)]">
                  <span className="tv-num font-medium">{v.code}</span> · <span className="tv-num">{formatIDR(v.value_amount)}</span>
                </p>
                <p className="truncate text-[13px] text-[var(--tv-ink-muted)]">
                  {v.buyer_name} → {v.recipient_name} · s.d. {formatTripDate(v.expires_at.slice(0, 10), "id", { short: true })}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="tv-chip" data-tone={tone}>{label}</span>
                {v.status === "pending_payment" && (
                  <button type="button" onClick={() => actions.updateVoucherStatus(v.id, "active")} className={`${smallBtn} bg-[var(--tv-olive)] text-white`}>
                    Aktifkan
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Reviews({ data, actions }: { data: OverviewData; actions: AdminActions }) {
  const sorted = [...(data.reviews ?? [])].sort((a, b) => (a.status === "pending" ? -1 : 0) - (b.status === "pending" ? -1 : 0));
  return (
    <section className="tv-panel overflow-hidden">
      {!sorted.length && <Empty>Belum ada ulasan.</Empty>}
      <ul>
        {sorted.map((r, i) => (
          <li key={r.id} className={`px-5 py-5 ${i > 0 ? "border-t border-[var(--tv-border)]" : ""}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[14px] text-[var(--tv-ink)]">
                <span className="font-medium">{r.author_name}</span>
                <span className="text-[var(--tv-ink-muted)]"> · {r.author_city}</span>
              </p>
              <span className="flex items-center gap-2">
                <span className="flex" role="img" aria-label={`${r.rating} bintang`}>
                  {Array.from({ length: 5 }, (_, n) => (
                    <Star key={n} className={`h-3.5 w-3.5 ${n < r.rating ? "fill-[var(--tv-sand)] text-[var(--tv-sand)]" : "text-[var(--tv-border-strong)]"}`} strokeWidth={1.25} />
                  ))}
                </span>
                <span className="tv-chip" data-tone={r.status === "approved" ? "ok" : r.status === "rejected" ? "bad" : "warn"}>
                  {r.status === "approved" ? "Tampil" : r.status === "rejected" ? "Ditolak" : "Menunggu"}
                </span>
              </span>
            </div>
            <p className="mt-2 max-w-[64ch] text-[15px] leading-relaxed text-[var(--tv-ink)]">“{r.quote_id}”</p>
            <div className="mt-3 flex gap-2">
                {r.status !== "approved" && (
                  <button type="button" onClick={() => actions.moderateReview(r.id, "approved")} className={`${smallBtn} bg-[var(--tv-ink)] text-[var(--tv-canvas)]`}>
                    Tampilkan
                  </button>
                )}
                {r.status !== "rejected" && (
                  <button type="button" onClick={() => actions.moderateReview(r.id, "rejected")} className={`${smallBtn} text-[var(--tv-ink-muted)] ring-1 ring-inset ring-[var(--tv-border)] hover:text-[var(--tv-danger)]`}>
                    Tolak
                  </button>
                )}
              </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Journal({ data, actions }: { data: OverviewData; actions: AdminActions }) {
  const blank = { title_id: "", title_en: "", location_label: "Bandung Highlands", excerpt_id: "", body_id: "" };
  const [form, setForm] = useState(blank);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <Block title="Tulis artikel baru" sub="Terbit langsung di /field-notes.">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (await actions.publishFieldNote(form)) setForm(blank);
          }}
          className="grid gap-4 md:grid-cols-2"
        >
          <Field label="Judul (ID)">
            <input required value={form.title_id} onChange={(e) => setForm({ ...form, title_id: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Title (EN)">
            <input value={form.title_en} onChange={(e) => setForm({ ...form, title_en: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Lokasi" className="md:col-span-2">
            <input value={form.location_label} onChange={(e) => setForm({ ...form, location_label: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Ringkasan" className="md:col-span-2">
            <input required value={form.excerpt_id} onChange={(e) => setForm({ ...form, excerpt_id: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Isi artikel (pisahkan paragraf dengan baris kosong)" className="md:col-span-2">
            <textarea required rows={8} value={form.body_id} onChange={(e) => setForm({ ...form, body_id: e.target.value })} className="tv-input" />
          </Field>
          <button type="submit" className={`${smallBtn} justify-self-start bg-[var(--tv-ink)] text-[var(--tv-canvas)]`}>
            Publikasikan
          </button>
        </form>
      </Block>
      <Block title="Sudah terbit">
        <ul>
          {data.field_notes?.map((n) => (
            <li key={n.id} className="border-t border-[var(--tv-border)] py-3 first:border-t-0 first:pt-0">
              <a href={`/field-notes/${n.slug}`} target="_blank" rel="noreferrer" className="block text-[14px] leading-snug text-[var(--tv-ink)] hover:underline">
                {n.title_id}
              </a>
              <span className="text-[12px] text-[var(--tv-ink-muted)]">{n.location_label}</span>
            </li>
          ))}
        </ul>
      </Block>
    </div>
  );
}

function Leads({ data, actions }: { data: OverviewData; actions: AdminActions }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Block title="Corporate & gathering">
        {!data.corporate_inquiries?.length && <Empty>Belum ada permintaan corporate.</Empty>}
        <ul>
          {data.corporate_inquiries?.map((c) => (
            <li key={c.id} className="border-t border-[var(--tv-border)] py-4 first:border-t-0 first:pt-0">
              <div className="flex items-start justify-between gap-3">
                <p className="text-[15px] font-medium text-[var(--tv-ink)]">
                  {c.company_name} <span className="tv-num font-normal text-[var(--tv-ink-muted)]">· {c.estimated_pax} orang</span>
                </p>
                <span className="tv-chip" data-tone={c.status === "confirmed" ? "ok" : c.status === "new" ? "warn" : undefined}>
                  {c.status}
                </span>
              </div>
              <p className="mt-1 text-[13px] text-[var(--tv-ink-muted)]">
                {c.contact_name} · {c.phone}
                {c.preferred_date ? ` · ${formatTripDate(c.preferred_date, "id", { short: true })}` : ""}
              </p>
              {c.notes && <p className="mt-1 text-[14px] text-[var(--tv-ink)]">{c.notes}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href={buildWaLink(c.phone, `Halo Kak ${c.contact_name}, terima kasih sudah menghubungi Truckventure untuk rencana trip ${c.company_name}, ${c.estimated_pax} orang. Boleh tahu tanggal dan kegiatan yang diinginkan?`)}
                  target="_blank"
                  rel="noreferrer"
                  className={`${smallBtn} bg-[var(--tv-olive)] text-white`}
                >
                  WA follow-up
                </a>
                <button type="button" onClick={() => actions.updateCorporateStatus(c.id, "quoted")} className={`${smallBtn} ring-1 ring-inset ring-[var(--tv-border-strong)]`}>
                  Quoted
                </button>
                <button type="button" onClick={() => actions.updateCorporateStatus(c.id, "confirmed")} className={`${smallBtn} bg-[var(--tv-ink)] text-[var(--tv-canvas)]`}>
                  Confirmed
                </button>
              </div>
            </li>
          ))}
        </ul>
      </Block>

      <Block title="Waiting list tanggal penuh">
        {!data.waitlist_leads?.length && <Empty>Belum ada antrean.</Empty>}
        <ul>
          {data.waitlist_leads?.map((w) => (
            <li key={w.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--tv-border)] py-4 first:border-t-0 first:pt-0">
              <div>
                <p className="text-[15px] text-[var(--tv-ink)]">
                  {w.customer_name} <span className="tv-num text-[var(--tv-ink-muted)]">· {formatTripDate(w.desired_date, "id", { short: true })}</span>
                </p>
                <p className="tv-num text-[13px] text-[var(--tv-ink-muted)]">
                  {w.customer_phone} · {w.notified ? "Sudah dikabari" : "Menunggu slot"}
                </p>
              </div>
              <div className="flex gap-2">
                <a
                  href={buildWaLink(w.customer_phone, `Halo Kak ${w.customer_name}, mobil untuk ${formatTripDate(w.desired_date, "id")} sekarang kosong lagi. Masih mau berangkat di tanggal itu?`)}
                  target="_blank"
                  rel="noreferrer"
                  className={`${smallBtn} bg-[var(--tv-olive)] text-white`}
                >
                  Kabari WA
                </a>
                {!w.notified && (
                  <button type="button" onClick={() => actions.markWaitlistNotified(w.id)} className={`${smallBtn} ring-1 ring-inset ring-[var(--tv-border-strong)]`}>
                    Selesai
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Block>
    </div>
  );
}
