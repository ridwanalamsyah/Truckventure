"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, MessageCircle } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import { formatIDR, formatTripDate } from "@/lib/i18n";
import { buildWaLink } from "@/lib/whatsapp";
import type { GiftVoucher, SiteSettings } from "@/lib/types";
import { optimized } from "@/lib/media";

const PRESETS = [
  { amount: 400000, id: "Offroad setengah hari, 1 orang", en: "Half-day offroad, 1 person" },
  { amount: 800000, id: "Offroad setengah hari, 2 orang", en: "Half-day offroad, 2 people" },
  { amount: 850000, id: "Curug seharian, 1 orang", en: "Full-day waterfall trip, 1 person" },
  { amount: 1450000, id: "Camping 2 hari 1 malam, 1 orang", en: "Overnight camp, 1 person" },
];

export default function VoucherPage() {
  const { locale, t } = useLocale();
  const en = locale === "en";
  const [valueAmount, setValueAmount] = useState(400000);
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<{ voucher: GiftVoucher; settings: SiteSettings } | null>(null);

  const [checkCode, setCheckCode] = useState("");
  const [checkResult, setCheckResult] = useState<{ ok: boolean; text: string } | null>(null);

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
      if (!res.ok) setError(en ? "Please complete the required fields." : data.error || "Gagal memesan voucher.");
      else {
        setCreated(data);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch {
      setError(en ? "Connection problem. Please try again." : "Koneksi bermasalah. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCheckVoucher(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch(`/api/vouchers?code=${encodeURIComponent(checkCode)}`);
      const data = await res.json();
      if (res.ok && data.valid) {
        setCheckResult({
          ok: true,
          text: en
            ? `Active · ${formatIDR(data.value_amount)} for ${data.recipient_name}, valid until ${formatTripDate(String(data.expires_at).slice(0, 10), locale)}.`
            : `Aktif · ${formatIDR(data.value_amount)} untuk ${data.recipient_name}, berlaku s.d. ${formatTripDate(String(data.expires_at).slice(0, 10), locale)}.`,
        });
      } else {
        setCheckResult({ ok: false, text: en ? "This voucher is not valid or has been used." : data.error || "Voucher tidak valid." });
      }
    } catch {
      setCheckResult({ ok: false, text: en ? "Connection problem." : "Koneksi bermasalah." });
    }
  }

  const card = (
    <GiftCard
      recipient={created?.voucher.recipient_name || recipientName}
      message={created?.voucher.message ?? message}
      amount={created?.voucher.value_amount ?? valueAmount}
      code={created?.voucher.code}
      en={en}
    />
  );

  return (
    <div className="tv-container tv-page">
      <div className="max-w-[44rem]">
        <h1 className="tv-h1 text-[var(--tv-ink)]">Gift voucher</h1>
        <p className="tv-lead mt-3">
          {en
            ? "A trip as a gift. Valid for 12 months; the recipient enters the code when booking."
            : "Hadiahkan trip. Berlaku 12 bulan, penerima tinggal masukkan kodenya saat booking."}
        </p>
      </div>

      {created ? (
        <div className="tv-fade-up mt-14 grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-6">{card}</div>
          <div className="lg:col-span-6">
            <p className="inline-flex items-center gap-2 text-[15px] text-[var(--tv-success)]">
              <Check className="h-4 w-4" />
              {en ? "Voucher reserved, awaiting transfer" : "Voucher tercatat, tinggal transfer"}
            </p>
            <h2 className="tv-h2 mt-4 text-[var(--tv-ink)]">
              <span className="tv-num">{created.voucher.code}</span>
            </h2>
            <dl className="tv-dl mt-8 border-y border-[var(--tv-border)]">
              <div>
                <dt>{en ? "Amount" : "Nominal"}</dt>
                <dd className="font-medium">{formatIDR(created.voucher.value_amount)}</dd>
              </div>
              {created.settings.bank_account_number && (
                <>
              <div>
                <dt>Bank</dt>
                <dd>{created.settings.bank_name}</dd>
              </div>
              <div>
                <dt>{en ? "Account no." : "No. rekening"}</dt>
                <dd className="tv-num font-medium">{created.settings.bank_account_number}</dd>
              </div>
              <div>
                <dt>{en ? "Account name" : "Atas nama"}</dt>
                <dd>{created.settings.bank_account_holder}</dd>
              </div>
                </>
              )}
            </dl>
            {!created.settings.bank_account_number && <p className="mt-4 text-[14px] text-[var(--tv-ink)]">{t.booking.noAccount}</p>}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              {created.settings.wa_admin_number && (
              <a
                href={buildWaLink(
                  created.settings.wa_admin_number,
                  `Halo Truckventure, saya sudah pesan voucher:\n• Kode: ${created.voucher.code}\n• Nominal: ${formatIDR(created.voucher.value_amount)}\n• Pembeli: ${created.voucher.buyer_name}\n• Penerima: ${created.voucher.recipient_name}\n\nBukti transfernya saya kirim di sini.`
                )}
                target="_blank"
                rel="noreferrer"
                className="tv-btn tv-btn-primary"
              >
                <MessageCircle className="h-4 w-4" />
                {en ? "Send receipt via WhatsApp" : "Kirim bukti via WhatsApp"}
              </a>
              )}
              <Link href="/booking" className="tv-btn tv-btn-ghost">
                {en ? "Go to booking" : "Ke halaman booking"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-14 grid gap-14 lg:grid-cols-12 lg:gap-16">
          <form onSubmit={handleOrder} className="space-y-12 lg:col-span-7">
            <fieldset>
              <legend className="tv-h3 text-[var(--tv-ink)]">{en ? "Choose a value" : "Pilih nominal"}</legend>
              <div className="mt-5 grid gap-3 sm:grid-cols-2" role="radiogroup">
                {PRESETS.map((p) => {
                  const on = valueAmount === p.amount;
                  return (
                    <button
                      key={p.amount}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      data-selected={on}
                      onClick={() => setValueAmount(p.amount)}
                      className="tv-option"
                    >
                      <span className="tv-dot" data-on={on}>
                        {on && <span className="h-1.5 w-1.5 rounded-full bg-[var(--tv-canvas)]" />}
                      </span>
                      <span>
                        <span className="tv-num block text-[16px] font-medium text-[var(--tv-ink)]">{formatIDR(p.amount)}</span>
                        <span className="block text-[13px] text-[var(--tv-ink-muted)]">{en ? p.en : p.id}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="grid gap-5 sm:grid-cols-2">
              <legend className="tv-h3 mb-5 text-[var(--tv-ink)]">{en ? "From & to" : "Dari & untuk"}</legend>
              <label>
                <span className="tv-label">{en ? "Your name" : "Nama pemesan"} *</span>
                <input required className="tv-input" value={buyerName} onChange={(e) => setBuyerName(e.target.value)} autoComplete="name" />
              </label>
              <label>
                <span className="tv-label">WhatsApp *</span>
                <input required type="tel" inputMode="tel" className="tv-input" value={buyerPhone} onChange={(e) => setBuyerPhone(e.target.value)} autoComplete="tel" />
              </label>
              <label>
                <span className="tv-label">{en ? "Recipient name" : "Nama penerima"} *</span>
                <input required className="tv-input" value={recipientName} onChange={(e) => setRecipientName(e.target.value)} />
              </label>
              <label>
                <span className="tv-label">{en ? "Recipient email (optional)" : "Email penerima (opsional)"}</span>
                <input type="email" className="tv-input" value={recipientEmail} onChange={(e) => setRecipientEmail(e.target.value)} />
              </label>
              <label className="sm:col-span-2">
                <span className="tv-label">{en ? "A short note on the card" : "Ucapan singkat di kartu"}</span>
                <textarea
                  rows={3}
                  maxLength={400}
                  className="tv-input"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={en ? "Happy birthday! See you at camp." : "Selamat ulang tahun! Sampai ketemu di camp."}
                />
              </label>
            </fieldset>

            {error && <p role="alert" className="border-l-2 border-[var(--tv-danger)] pl-4 text-[14px] text-[var(--tv-danger)]">{error}</p>}

            <button type="submit" disabled={submitting} className="tv-btn tv-btn-primary w-full sm:w-auto">
              {submitting ? "…" : en ? "Order voucher" : "Pesan voucher"}
            </button>
          </form>

          <aside className="space-y-12 lg:col-span-5">
            <div className="lg:sticky lg:top-[calc(var(--tv-header-h)+32px)]">
              <form onSubmit={handleCheckVoucher} className="border-t border-[var(--tv-border)] pt-8 lg:border-t-0 lg:pt-0">
                <label htmlFor="check-code" className="tv-label">
                  {en ? "Check a voucher" : "Cek status voucher"}
                </label>
                <div className="flex gap-2">
                  <input
                    id="check-code"
                    value={checkCode}
                    onChange={(e) => setCheckCode(e.target.value.toUpperCase())}
                    placeholder="GIFT-XXXX-XXXX"
                    className="tv-input tv-num uppercase"
                  />
                  <button type="submit" className="tv-btn tv-btn-secondary mt-2 shrink-0 rounded-[var(--tv-radius-sm)]">
                    {en ? "Check" : "Cek"}
                  </button>
                </div>
                {checkResult && (
                  <p className={`mt-3 text-[14px] ${checkResult.ok ? "text-[var(--tv-success)]" : "text-[var(--tv-danger)]"}`}>
                    {checkResult.text}
                  </p>
                )}
              </form>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

function GiftCard({
  recipient,
  message,
  amount,
  code,
  en,
}: {
  recipient: string;
  message: string;
  amount: number;
  code?: string;
  en: boolean;
}) {
  return (
    <div className="relative aspect-[1.586/1] w-full overflow-hidden rounded-[14px] bg-[var(--tv-surface)] p-6 ring-1 ring-[var(--tv-border)] sm:p-8">
      <div className="flex h-full flex-col justify-between pb-2">
        <div className="flex items-start justify-between">
          <p className="text-[13px] text-[var(--tv-ink-muted)]">Truckventure · Gift voucher</p>
          <img {...optimized("/brand/logo_e_mark.png", [48, 96])} sizes="40px" alt="" className="h-9 w-auto" />
        </div>
        <div className="min-w-0">
          <p className="text-[12px] text-[var(--tv-ink-muted)]">{en ? "For" : "Untuk"}</p>
          <p className="mt-0.5 truncate text-[22px] font-medium tracking-[-0.02em] text-[var(--tv-ink)] sm:text-[26px]">
            {recipient || (en ? "Recipient name" : "Nama penerima")}
          </p>
          {message && <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-[var(--tv-ink-muted)]">{message}</p>}
        </div>
        <div className="flex items-end justify-between gap-4">
          <span className="tv-num text-[12px] text-[var(--tv-ink-muted)]">{code ?? "GIFT-•••-•••"}</span>
          <span className="tv-num text-[20px] font-medium text-[var(--tv-ink)] sm:text-[22px]">{formatIDR(amount)}</span>
        </div>
      </div>
    </div>
  );
}
