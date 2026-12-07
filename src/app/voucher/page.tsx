"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Gift, MessageCircle, Search } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import { formatIDR } from "@/lib/i18n";
import { buildWaLink } from "@/lib/whatsapp";
import type { GiftVoucher, SiteSettings } from "@/lib/types";

const PRESETS = [
  { amount: 400000, label_id: "Rp 400K · Half-Day", label_en: "IDR 400K · Half-Day" },
  { amount: 1150000, label_id: "Rp 1,15 Jt · Full-Day", label_en: "IDR 1.15M · Full-Day" },
  { amount: 1800000, label_id: "Rp 1,8 Jt · 2D1N Camp", label_en: "IDR 1.8M · 2D1N Camp" },
  { amount: 500000, label_id: "Rp 500K · Potongan Bebas", label_en: "IDR 500K · Flexible Credit" },
];

export default function VoucherPage() {
  const { locale } = useLocale();
  const [valueAmount, setValueAmount] = useState(500000);
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [created, setCreated] = useState<{ voucher: GiftVoucher; settings: SiteSettings } | null>(
    null
  );

  // Check voucher status
  const [checkCode, setCheckCode] = useState("GIFT-BDG-500");
  const [checkResult, setCheckResult] = useState<string>("");

  async function handleOrder(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/vouchers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          buyer_name: buyerName,
          buyer_phone: buyerPhone,
          recipient_name: recipientName,
          recipient_email: recipientEmail,
          message,
          value_amount: Number(valueAmount),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal memesan voucher.");
      } else {
        setCreated(data);
      }
    } catch {
      setError("Koneksi bermasalah.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCheckVoucher(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/vouchers?code=${encodeURIComponent(checkCode)}`);
    const data = await res.json();
    if (res.ok && data.valid) {
      setCheckResult(
        `AKTIF · ${data.code} senilai ${formatIDR(data.value_amount)} untuk ${data.recipient_name} (berlaku s.d. ${data.expires_at}).`
      );
    } else {
      setCheckResult(data.error || "Voucher tidak valid.");
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 md:py-16">
      <p className="font-code text-[11px] uppercase tracking-[0.2em] text-[var(--tv-terracotta)]">
        DIGITAL GIFT VOUCHER
      </p>
      <h1 className="mt-2 font-editorial text-4xl text-[var(--tv-ink)] sm:text-5xl">
        {locale === "en"
          ? "Gift an unforgettable 4x4 highland escape."
          : "Hadiahkan pengalaman overland 4x4 di dataran tinggi Bandung."}
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-[var(--tv-ink-muted)]">
        {locale === "en"
          ? "Valid for 12 months on any private Truckventure package. Confirmed via manual bank transfer and redeemable directly on our booking page."
          : "Berlaku 12 bulan untuk semua paket privat Truckventure. Aktivasi via transfer manual ke rekening resmi dan bisa langsung ditukarkan saat booking."}
      </p>

      {created ? (
        <div className="mt-10 rounded-sm border border-[var(--tv-olive)] bg-[var(--tv-surface)] p-6 sm:p-8">
          <div className="flex items-center gap-2 font-code text-xs uppercase text-[var(--tv-olive)]">
            <CheckCircle2 className="h-4 w-4" /> Voucher Tercatat — Menunggu Transfer Manual
          </div>
          <h2 className="mt-2 font-code text-3xl font-semibold text-[var(--tv-terracotta)]">
            {created.voucher.code}
          </h2>
          <p className="mt-2 text-sm text-[var(--tv-ink-muted)]">
            Untuk <strong>{created.voucher.recipient_name}</strong> senilai{" "}
            <strong className="font-code">{formatIDR(created.voucher.value_amount)}</strong> (berlaku
            s.d. {created.voucher.expires_at}).
          </p>

          <div className="mt-5 rounded-sm border border-[var(--tv-border)] bg-[var(--tv-canvas)] p-4 text-sm">
            <p className="font-code text-xs uppercase text-[var(--tv-olive)]">
              Transfer Manual untuk Aktivasi Voucher
            </p>
            <p className="mt-2">
              {created.settings.bank_name}{" "}
              <strong className="font-code">{created.settings.bank_account_number}</strong> a.n.{" "}
              <strong>{created.settings.bank_account_holder}</strong>
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={buildWaLink(
                created.settings.wa_admin_number,
                `Halo Admin Truckventure, saya sudah pesan Digital Gift Voucher:\n• Kode: ${created.voucher.code}\n• Nominal: ${formatIDR(created.voucher.value_amount)}\n• Pembeli: ${created.voucher.buyer_name}\n• Penerima: ${created.voucher.recipient_name}\n\nSaya akan kirim bukti transfer untuk aktivasi ya.`
              )}
              target="_blank"
              rel="noreferrer"
              className="btn-tactile inline-flex items-center gap-2 rounded-sm bg-[var(--tv-olive)] px-5 py-3 text-xs font-medium text-white"
            >
              <MessageCircle className="h-4 w-4" /> Konfirmasi &amp; Kirim Bukti ke WA Admin
            </a>
            <Link
              href="/booking"
              className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--tv-border-strong)] px-5 py-3 text-xs font-medium"
            >
              Gunakan di Halaman Booking <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleOrder}
            className="space-y-5 rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-6 lg:col-span-7"
          >
            <div>
              <span className="text-xs font-semibold text-[var(--tv-ink)]">
                {locale === "en" ? "Select Voucher Value" : "Pilih Nominal Gift Voucher"}
              </span>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                {PRESETS.map((p) => (
                  <button
                    key={p.amount}
                    type="button"
                    onClick={() => setValueAmount(p.amount)}
                    className={`rounded-sm border p-3 text-left font-code text-xs ${
                      valueAmount === p.amount
                        ? "border-[var(--tv-ink)] bg-[var(--tv-ink)] text-white"
                        : "border-[var(--tv-border-strong)] bg-[var(--tv-canvas)]"
                    }`}
                  >
                    {locale === "en" ? p.label_en : p.label_id}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-medium">
                  {locale === "en" ? "Your Name" : "Nama Pemesan"} *
                </span>
                <input
                  required
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium">WhatsApp *</span>
                <input
                  required
                  type="tel"
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 text-sm"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-medium">
                  {locale === "en" ? "Recipient Name" : "Nama Penerima Hadiah"} *
                </span>
                <input
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium">
                  {locale === "en" ? "Recipient Email (optional)" : "Email Penerima (opsional)"}
                </span>
                <input
                  type="email"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 text-sm"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-xs font-medium">
                {locale === "en" ? "Personal Note" : "Ucapan Singkat di Kartu Voucher"}
              </span>
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Selamat ulang tahun! Nikmati kopi pagi di 1.425 MDPL..."
                className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 text-sm"
              />
            </label>

            {error && <p className="text-xs text-[var(--tv-danger)]">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="btn-tactile inline-flex items-center gap-2 rounded-sm bg-[var(--tv-ink)] px-6 py-3 text-sm font-medium text-white hover:bg-[var(--tv-terracotta)]"
            >
              <Gift className="h-4 w-4" />
              <span>
                {submitting
                  ? "..."
                  : locale === "en"
                  ? "Order Gift Voucher (Manual Transfer)"
                  : "Pesan Gift Voucher (Transfer Manual)"}
              </span>
            </button>
          </form>

          {/* Live Editorial Gift Card Preview + Checker */}
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-sm border border-[var(--tv-ink)] bg-[var(--tv-ink)] p-6 text-[var(--tv-canvas)]">
              <div className="flex items-center justify-between">
                <span className="font-code text-[10px] uppercase tracking-[0.2em] text-[var(--tv-sand)]">
                  TRUCKVENTURE GIFT CARD
                </span>
                <img
                  src="/brand/logo_e_outro.png"
                  alt="Logo"
                  className="h-8 w-8 rounded-sm bg-[var(--tv-canvas)] p-0.5 object-contain"
                />
              </div>
              <p className="mt-6 font-editorial text-3xl">
                {recipientName || (locale === "en" ? "Recipient Name" : "Nama Penerima")}
              </p>
              <p className="mt-2 text-xs text-[var(--tv-canvas)]/75">
                {message || "Beyond the Paved · Private 4x4 Overland & Highland Camping Bandung"}
              </p>
              <div className="mt-6 flex items-baseline justify-between border-t border-[var(--tv-olive)] pt-4">
                <span className="font-code text-xs text-[var(--tv-sand)]">VALUE CREDIT</span>
                <span className="font-code text-xl font-semibold">{formatIDR(valueAmount)}</span>
              </div>
            </div>

            <form
              onSubmit={handleCheckVoucher}
              className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-5 space-y-3"
            >
              <p className="font-code text-xs uppercase tracking-wider text-[var(--tv-olive)]">
                {locale === "en" ? "Check Voucher Status" : "Cek Status / Saldo Gift Voucher"}
              </p>
              <div className="flex gap-2">
                <input
                  value={checkCode}
                  onChange={(e) => setCheckCode(e.target.value.toUpperCase())}
                  placeholder="GIFT-BDG-500"
                  className="w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 font-code text-xs uppercase"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-sm bg-[var(--tv-ink)] px-3.5 py-2 text-xs text-white"
                >
                  <Search className="h-3.5 w-3.5" /> Cek
                </button>
              </div>
              {checkResult && <p className="font-code text-xs text-[var(--tv-olive)]">{checkResult}</p>}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
