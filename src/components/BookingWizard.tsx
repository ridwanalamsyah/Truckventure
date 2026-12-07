"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  MessageCircle,
  Upload,
  Users,
} from "lucide-react";
import { useLocale } from "./LocaleProvider";
import { formatIDR, isWeekendOrHighSeason } from "@/lib/i18n";
import { buildCustomerConfirmToAdminWa } from "@/lib/whatsapp";
import type { Addon, Booking, Package, PaymentScheme, SiteSettings, Vehicle } from "@/lib/types";

interface AvailabilityVehicle {
  id: string;
  name: string;
  short_name: string;
  plate_number: string;
  capacity: number;
  image_url: string;
  tagline_id: string;
  tagline_en: string;
  available: boolean;
  reason: string | null;
}

function defaultTripDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  return d.toISOString().slice(0, 10);
}

export function BookingWizard({
  packages,
  addons,
  vehicles,
  settings,
  initialSlug,
  initialRef,
}: {
  packages: Package[];
  addons: Addon[];
  vehicles: Vehicle[];
  settings: SiteSettings;
  initialSlug?: string;
  initialRef?: string;
}) {
  const { locale, t } = useLocale();

  const initialPkg =
    packages.find((p) => p.slug === initialSlug)?.id ?? packages[0]?.id ?? "";

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [packageId, setPackageId] = useState(initialPkg);
  const [paxCount, setPaxCount] = useState(4);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);

  const [tripDate, setTripDate] = useState(defaultTripDate());
  const [availLoading, setAvailLoading] = useState(false);
  const [availVehicles, setAvailVehicles] = useState<AvailabilityVehicle[]>([]);
  const [anyAvailable, setAnyAvailable] = useState(true);
  const [vehicleId, setVehicleId] = useState("");

  // Waitlist state
  const [wlName, setWlName] = useState("");
  const [wlPhone, setWlPhone] = useState("");
  const [wlDone, setWlDone] = useState(false);

  // Guest & Waiver state
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [dietaryNotes, setDietaryNotes] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [referralCode, setReferralCode] = useState((initialRef || "").toUpperCase());
  const [voucherCode, setVoucherCode] = useState("");
  const [voucherCredit, setVoucherCredit] = useState(0);
  const [voucherMsg, setVoucherMsg] = useState("");
  const [waiverAgreed, setWaiverAgreed] = useState(false);
  const [typedSignature, setTypedSignature] = useState("");
  const [hasDrawnSig, setHasDrawnSig] = useState(false);
  const [paymentScheme, setPaymentScheme] = useState<PaymentScheme>("dp");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);

  // Submit & Payment Stage state
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);
  const [dueNow, setDueNow] = useState(0);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [uploadingProof, setUploadingProof] = useState(false);
  const [proofUploaded, setProofUploaded] = useState(false);

  const activePackage = useMemo(
    () => packages.find((p) => p.id === packageId) ?? packages[0],
    [packages, packageId]
  );

  const isWeekend = useMemo(() => isWeekendOrHighSeason(tripDate), [tripDate]);

  const basePrice = activePackage
    ? isWeekend
      ? activePackage.base_price_weekend
      : activePackage.base_price_weekday
    : 0;

  const addonsTotal = useMemo(() => {
    return selectedAddons.reduce((sum, id) => {
      const a = addons.find((x) => x.id === id);
      if (!a) return sum;
      return sum + (a.unit_type === "per_pax" ? a.price * paxCount : a.price);
    }, 0);
  }, [selectedAddons, addons, paxCount]);

  const subtotal = basePrice + addonsTotal;
  const afterVoucher = Math.max(0, subtotal - voucherCredit);
  const splitPerPerson = Math.round(afterVoucher / Math.max(1, paxCount));
  const estimatedDueNow =
    paymentScheme === "dp"
      ? Math.round((afterVoucher * (settings.dp_percentage || 30)) / 100)
      : afterVoucher;

  async function checkVoucherLive() {
    if (!voucherCode.trim()) {
      setVoucherCredit(0);
      setVoucherMsg("");
      return;
    }
    const res = await fetch(`/api/vouchers?code=${encodeURIComponent(voucherCode.trim())}`);
    const data = await res.json();
    if (res.ok && data.valid) {
      setVoucherCredit(data.value_amount);
      setVoucherMsg(`Voucher aktif: potongan ${formatIDR(data.value_amount)}`);
    } else {
      setVoucherCredit(0);
      setVoucherMsg(data.error || "Kode voucher tidak valid.");
    }
  }

  useEffect(() => {
    let active = true;
    async function loadAvailability() {
      setAvailLoading(true);
      try {
        const res = await fetch(`/api/availability?date=${encodeURIComponent(tripDate)}`);
        const data = await res.json();
        if (!active) return;
        const list: AvailabilityVehicle[] = data.vehicles ?? [];
        setAvailVehicles(list);
        setAnyAvailable(Boolean(data.any_available));
        // Auto-select first available vehicle that fits paxCount
        const firstFit = list.find((v) => v.available && v.capacity >= paxCount);
        setVehicleId((prev) => {
          const prevOk = list.find((v) => v.id === prev && v.available && v.capacity >= paxCount);
          return prevOk ? prev : firstFit?.id ?? "";
        });
      } catch {
        // ignore transient network error
      } finally {
        if (active) setAvailLoading(false);
      }
    }
    loadAvailability();
    return () => {
      active = false;
    };
  }, [tripDate, paxCount]);

  function toggleAddon(id: string) {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function startDraw(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.strokeStyle = "#161A18";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
    isDrawingRef.current = true;
    setHasDrawnSig(true);
  }

  function moveDraw(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  }

  function endDraw() {
    isDrawingRef.current = false;
  }

  function clearCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawnSig(false);
  }

  async function handleJoinWaitlist(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        desired_date: tripDate,
        package_id: packageId,
        customer_name: wlName,
        customer_phone: wlPhone,
      }),
    });
    if (res.ok) {
      setWlDone(true);
    }
  }

  async function handleSubmitBooking(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!vehicleId) {
      setError("Silakan pilih unit kendaraan yang tersedia pada Langkah 2.");
      return;
    }
    if (!waiverAgreed) {
      setError("Anda wajib menyetujui Digital Waiver keselamatan sebelum melanjutkan.");
      return;
    }

    const signaturePayload = hasDrawnSig && canvasRef.current
      ? canvasRef.current.toDataURL("image/png")
      : typedSignature.trim() || customerName.trim();

    if (!signaturePayload || signaturePayload.length < 2) {
      setError("Mohon bubuhkan tanda tangan digital atau ketik nama lengkap Anda.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          package_id: packageId,
          vehicle_id: vehicleId,
          trip_date: tripDate,
          pax_count: paxCount,
          addon_ids: selectedAddons,
          customer_name: customerName,
          customer_phone: customerPhone,
          customer_email: customerEmail,
          dietary_notes: dietaryNotes,
          emergency_contact: emergencyContact,
          waiver_signature_url: signaturePayload,
          payment_scheme: paymentScheme,
          promo_code: promoCode.trim() || undefined,
          referral_code: referralCode.trim() || undefined,
          voucher_code: voucherCode.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mengunci jadwal.");
      } else {
        setCreatedBooking(data.booking);
        setDueNow(data.due_now);
      }
    } catch {
      setError("Gagal terhubung ke server. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUploadProof(e: React.FormEvent) {
    e.preventDefault();
    if (!createdBooking || !proofFile) return;
    setUploadingProof(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("booking_code", createdBooking.booking_code);
      fd.append("amount", String(dueNow));
      fd.append("proof", proofFile);
      const res = await fetch("/api/bookings/proof", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal upload bukti transfer.");
      } else {
        setCreatedBooking(data.booking);
        setProofUploaded(true);
      }
    } catch {
      setError("Gagal upload bukti transfer.");
    } finally {
      setUploadingProof(false);
    }
  }

  // POST-SUBMIT PAYMENT & PROOF STAGE
  if (createdBooking && activePackage) {
    const bookedVehicle =
      vehicles.find((v) => v.id === createdBooking.vehicle_id) ?? vehicles[0];
    const waLink = buildCustomerConfirmToAdminWa({
      booking: createdBooking,
      pkg: activePackage,
      vehicle: bookedVehicle,
      dueNow,
      settings,
    });
    const last4 = createdBooking.customer_phone.replace(/\D/g, "").slice(-4);

    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-sm border border-[var(--tv-olive)] bg-[var(--tv-surface)] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--tv-border)] pb-5">
            <div>
              <span className="inline-flex items-center gap-1.5 font-code text-xs uppercase tracking-wider text-[var(--tv-olive)]">
                <CheckCircle2 className="h-4 w-4" /> {t.booking.paymentStageTitle}
              </span>
              <h1 className="mt-1 font-editorial text-3xl text-[var(--tv-ink)]">
                {createdBooking.booking_code}
              </h1>
            </div>
            <div className="rounded-sm bg-[var(--tv-surface-warm)] px-3.5 py-2 text-right">
              <span className="block font-code text-[10px] uppercase tracking-wider text-[var(--tv-olive)]">
                {t.booking.dueNow}
              </span>
              <span className="font-code text-lg font-semibold text-[var(--tv-terracotta)]">
                {formatIDR(dueNow)}
              </span>
            </div>
          </div>

          {createdBooking.hold_expires_at && !proofUploaded && (
            <div className="mt-5 flex items-center gap-2.5 rounded-sm border border-[var(--tv-sand)] bg-[var(--tv-canvas)] px-4 py-3 text-xs text-[var(--tv-ink)]">
              <Clock className="h-4 w-4 shrink-0 text-[var(--tv-terracotta)]" />
              <span>
                {t.booking.holdCountdown}:{" "}
                <strong className="font-code">
                  {new Date(createdBooking.hold_expires_at).toLocaleTimeString("id-ID", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}{" "}
                  WIB
                </strong>{" "}
                (Auto-hold 2 jam).
              </span>
            </div>
          )}

          <div className="mt-6 rounded-sm border border-[var(--tv-border)] bg-[var(--tv-canvas)] p-5">
            <h2 className="font-code text-xs uppercase tracking-wider text-[var(--tv-olive)]">
              {t.booking.transferTitle}
            </h2>
            <div className="mt-3 space-y-1.5 text-sm">
              <p>
                Bank: <strong>{settings.bank_name}</strong>
              </p>
              <p>
                No. Rekening:{" "}
                <strong className="font-code text-base text-[var(--tv-ink)]">
                  {settings.bank_account_number}
                </strong>
              </p>
              <p>
                Atas Nama: <strong>{settings.bank_account_holder}</strong>
              </p>
              <p className="pt-1 text-xs text-[var(--tv-ink-muted)]">{settings.qris_note}</p>
            </div>
          </div>

          <div className="mt-6 rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-5">
            <h2 className="font-code text-xs uppercase tracking-wider text-[var(--tv-olive)]">
              {t.booking.uploadProofTitle}
            </h2>
            {proofUploaded ? (
              <div className="mt-3 flex items-center gap-2 text-sm font-medium text-[var(--tv-olive)]">
                <Check className="h-4 w-4" />
                <span>
                  {locale === "en"
                    ? "Transfer receipt uploaded! Status is now Waiting Verification."
                    : "Bukti transfer berhasil diunggah! Status kini Menunggu Verifikasi Admin."}
                </span>
              </div>
            ) : (
              <form onSubmit={handleUploadProof} className="mt-3 space-y-3">
                <input
                  type="file"
                  accept="image/*,.pdf"
                  required
                  onChange={(e) => setProofFile(e.target.files?.[0] ?? null)}
                  className="block w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 text-xs"
                />
                {error && <p className="text-xs text-[var(--tv-danger)]">{error}</p>}
                <button
                  type="submit"
                  disabled={!proofFile || uploadingProof}
                  className="btn-tactile inline-flex items-center gap-2 rounded-sm bg-[var(--tv-ink)] px-4 py-2.5 text-xs font-medium text-white hover:bg-[var(--tv-terracotta)] disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploadingProof ? "..." : t.booking.uploadProofBtn}</span>
                </button>
              </form>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={waLink}
              target="_blank"
              rel="noreferrer"
              className="btn-tactile inline-flex items-center gap-2 rounded-sm bg-[var(--tv-olive)] px-5 py-3 text-xs font-medium text-white hover:bg-[var(--tv-ink)]"
            >
              <MessageCircle className="h-4 w-4" />
              <span>{t.booking.waConfirmBtn}</span>
            </a>
            <Link
              href={`/cek-booking?code=${encodeURIComponent(createdBooking.booking_code)}&last4=${encodeURIComponent(last4)}`}
              className="btn-tactile inline-flex items-center gap-2 rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-5 py-3 text-xs font-medium text-[var(--tv-ink)] hover:border-[var(--tv-ink)]"
            >
              <span>{t.booking.checkStatusBtn}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-16">
      <p className="font-code text-[11px] uppercase tracking-[0.2em] text-[var(--tv-terracotta)]">
        LIVE FLEET RESERVATION
      </p>
      <h1 className="mt-2 font-editorial text-4xl text-[var(--tv-ink)] sm:text-5xl">
        {t.booking.title}
      </h1>
      <p className="mt-2 text-sm text-[var(--tv-ink-muted)]">{t.booking.subtitle}</p>

      {/* Stepper */}
      <div className="mt-8 grid grid-cols-3 gap-2 border-b border-[var(--tv-border)] pb-4">
        {t.booking.steps.map((label, idx) => {
          const stepNum = (idx + 1) as 1 | 2 | 3;
          const active = step === stepNum;
          const done = step > stepNum;
          return (
            <button
              key={label}
              type="button"
              onClick={() => stepNum < step && setStep(stepNum)}
              className={`rounded-sm border px-3 py-2.5 text-left font-code text-xs transition-colors ${
                active
                  ? "border-[var(--tv-ink)] bg-[var(--tv-ink)] text-[var(--tv-canvas)]"
                  : done
                  ? "border-[var(--tv-olive)] bg-[var(--tv-surface-warm)] text-[var(--tv-ink)]"
                  : "border-[var(--tv-border)] bg-[var(--tv-surface)] text-[var(--tv-ink-muted)]"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {/* STEP 1: PACKAGE, PAX & ADDONS */}
          {step === 1 && (
            <div className="space-y-8">
              <div>
                <h2 className="font-editorial text-2xl text-[var(--tv-ink)]">
                  {t.booking.selectPackage}
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {packages.map((pkg) => {
                    const selected = pkg.id === packageId;
                    const title = locale === "en" ? pkg.title_en : pkg.title_id;
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() => setPackageId(pkg.id)}
                        className={`rounded-sm border p-4 text-left transition-colors ${
                          selected
                            ? "border-[var(--tv-ink)] bg-[var(--tv-surface-warm)]"
                            : "border-[var(--tv-border)] bg-[var(--tv-surface)] hover:border-[var(--tv-border-strong)]"
                        }`}
                      >
                        <div className="flex items-center justify-between font-code text-[11px] text-[var(--tv-olive)]">
                          <span>{pkg.duration_label}</span>
                          {selected && <Check className="h-4 w-4 text-[var(--tv-terracotta)]" />}
                        </div>
                        <p className="mt-1 font-editorial text-2xl text-[var(--tv-ink)]">{title}</p>
                        <p className="mt-2 font-code text-xs text-[var(--tv-ink)]">
                          {formatIDR(pkg.base_price_weekday)}{" "}
                          <span className="text-[var(--tv-ink-muted)]">
                            / {formatIDR(pkg.base_price_weekend)} wknd
                          </span>
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pax + Kalkulator Patungan */}
              <div className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <label htmlFor="pax-range" className="text-sm font-semibold text-[var(--tv-ink)]">
                      {t.booking.paxLabel}
                    </label>
                    <p className="mt-0.5 text-xs text-[var(--tv-ink-muted)]">
                      {t.booking.splitCalc}:{" "}
                      <strong className="font-code text-[var(--tv-terracotta)]">
                        ≈ {formatIDR(splitPerPerson)} / {locale === "en" ? "person" : "orang"}
                      </strong>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setPaxCount(n)}
                        className={`h-9 w-9 rounded-sm border font-code text-xs transition-colors ${
                          paxCount === n
                            ? "border-[var(--tv-ink)] bg-[var(--tv-ink)] text-white"
                            : "border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] text-[var(--tv-ink)]"
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Add-ons */}
              <div>
                <h2 className="font-editorial text-2xl text-[var(--tv-ink)]">
                  {t.booking.addonsTitle}
                </h2>
                <div className="mt-3 space-y-2.5">
                  {addons.map((addon) => {
                    const checked = selectedAddons.includes(addon.id);
                    const name = locale === "en" ? addon.name_en : addon.name_id;
                    return (
                      <label
                        key={addon.id}
                        className={`flex cursor-pointer items-center justify-between gap-4 rounded-sm border p-3.5 transition-colors ${
                          checked
                            ? "border-[var(--tv-ink)] bg-[var(--tv-surface-warm)]"
                            : "border-[var(--tv-border)] bg-[var(--tv-surface)]"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleAddon(addon.id)}
                            className="h-4 w-4 accent-[var(--tv-ink)]"
                          />
                          <span className="text-sm text-[var(--tv-ink)]">{name}</span>
                        </div>
                        <span className="shrink-0 font-code text-xs text-[var(--tv-olive)]">
                          +{formatIDR(addon.price)}{" "}
                          <span className="text-[10px]">
                            ({addon.unit_type === "per_pax" ? t.booking.perPax : t.booking.perTrip})
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="btn-tactile inline-flex items-center gap-2 rounded-sm bg-[var(--tv-ink)] px-6 py-3 text-sm font-medium text-[var(--tv-canvas)] hover:bg-[var(--tv-terracotta)]"
                >
                  <span>{t.booking.nextStep}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: REAL-TIME DATE & VEHICLE */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="block">
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-[var(--tv-ink)]">
                      <Calendar className="h-4 w-4 text-[var(--tv-terracotta)]" />
                      {t.booking.selectDate}
                    </span>
                    <input
                      type="date"
                      value={tripDate}
                      min={new Date().toISOString().slice(0, 10)}
                      onChange={(e) => setTripDate(e.target.value)}
                      className="mt-2 rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3.5 py-2 font-code text-sm"
                    />
                  </label>
                  <span
                    className={`rounded-sm px-3 py-1.5 font-code text-xs ${
                      isWeekend
                        ? "bg-[var(--tv-terracotta)]/15 text-[var(--tv-terracotta)]"
                        : "bg-[var(--tv-surface-warm)] text-[var(--tv-olive)]"
                    }`}
                  >
                    {isWeekend ? t.booking.weekendTag : t.booking.weekdayTag}
                  </span>
                </div>
              </div>

              <div>
                <h2 className="font-editorial text-2xl text-[var(--tv-ink)]">
                  {t.booking.selectVehicle}
                </h2>
                {availLoading ? (
                  <p className="mt-4 font-code text-xs text-[var(--tv-olive)]">
                    Checking live unit calendar...
                  </p>
                ) : (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    {availVehicles.map((v) => {
                      const fitsPax = v.capacity >= paxCount;
                      const selectable = v.available && fitsPax;
                      const selected = vehicleId === v.id && selectable;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          disabled={!selectable}
                          onClick={() => setVehicleId(v.id)}
                          className={`rounded-sm border p-4 text-left transition-colors ${
                            selected
                              ? "border-[var(--tv-ink)] bg-[var(--tv-surface-warm)]"
                              : selectable
                              ? "border-[var(--tv-border)] bg-[var(--tv-surface)] hover:border-[var(--tv-ink)]"
                              : "cursor-not-allowed border-[var(--tv-border)] bg-[var(--tv-canvas)] opacity-55"
                          }`}
                        >
                          <div className="flex items-center justify-between font-code text-[11px]">
                            <span className="text-[var(--tv-olive)]">{v.plate_number}</span>
                            <span
                              className={
                                selectable ? "text-[var(--tv-success)]" : "text-[var(--tv-danger)]"
                              }
                            >
                              {!v.available
                                ? t.booking.unavailable
                                : !fitsPax
                                ? `Max ${v.capacity} pax`
                                : t.booking.available}
                            </span>
                          </div>
                          <img
                            src={v.image_url}
                            alt={v.name}
                            className="my-3 h-28 w-full object-contain"
                          />
                          <p className="font-editorial text-xl text-[var(--tv-ink)]">{v.name}</p>
                          <p className="mt-1 flex items-center gap-1 font-code text-[11px] text-[var(--tv-olive)]">
                            <Users className="h-3.5 w-3.5" /> Max {v.capacity} pax
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Waiting List if all units full */}
              {!availLoading && !anyAvailable && (
                <div className="rounded-sm border border-[var(--tv-terracotta)] bg-[var(--tv-surface)] p-5">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--tv-terracotta)]" />
                    <div>
                      <h3 className="font-editorial text-2xl text-[var(--tv-ink)]">
                        {t.booking.fullDateTitle}
                      </h3>
                      <p className="mt-1 text-xs text-[var(--tv-ink-muted)]">
                        {t.booking.fullDateDesc}
                      </p>
                    </div>
                  </div>
                  {wlDone ? (
                    <p className="mt-4 text-sm font-medium text-[var(--tv-olive)]">
                      {t.booking.waitlistSuccess}
                    </p>
                  ) : (
                    <form onSubmit={handleJoinWaitlist} className="mt-4 grid gap-3 sm:grid-cols-3">
                      <input
                        required
                        type="text"
                        placeholder={t.booking.name}
                        value={wlName}
                        onChange={(e) => setWlName(e.target.value)}
                        className="rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 text-xs"
                      />
                      <input
                        required
                        type="tel"
                        placeholder={t.booking.phone}
                        value={wlPhone}
                        onChange={(e) => setWlPhone(e.target.value)}
                        className="rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 text-xs"
                      />
                      <button
                        type="submit"
                        className="rounded-sm bg-[var(--tv-terracotta)] px-4 py-2 text-xs font-medium text-white"
                      >
                        {t.booking.waitlistBtn}
                      </button>
                    </form>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--tv-border-strong)] px-4 py-2.5 text-sm text-[var(--tv-ink)]"
                >
                  <ArrowLeft className="h-4 w-4" /> {t.booking.prevStep}
                </button>
                <button
                  type="button"
                  disabled={!vehicleId}
                  onClick={() => setStep(3)}
                  className="btn-tactile inline-flex items-center gap-2 rounded-sm bg-[var(--tv-ink)] px-6 py-3 text-sm font-medium text-[var(--tv-canvas)] hover:bg-[var(--tv-terracotta)] disabled:opacity-40"
                >
                  <span>{t.booking.nextStep}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: GUEST DETAILS, DIGITAL WAIVER & PAYMENT SCHEME */}
          {step === 3 && (
            <form onSubmit={handleSubmitBooking} className="space-y-6">
              <div className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-5 space-y-4">
                <h2 className="font-editorial text-2xl text-[var(--tv-ink)]">
                  {t.booking.guestTitle}
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium">{t.booking.name} *</span>
                    <input
                      required
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium">{t.booking.phone} *</span>
                    <input
                      required
                      type="tel"
                      placeholder="0812..."
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 text-sm"
                    />
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium">{t.booking.email}</span>
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium">{t.booking.emergency} *</span>
                    <input
                      required
                      type="text"
                      placeholder="Nama - 08..."
                      value={emergencyContact}
                      onChange={(e) => setEmergencyContact(e.target.value)}
                      className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 text-sm"
                    />
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium">{t.booking.dietary}</span>
                    <input
                      type="text"
                      value={dietaryNotes}
                      onChange={(e) => setDietaryNotes(e.target.value)}
                      className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium">{t.booking.promoCode}</span>
                    <input
                      type="text"
                      placeholder="WEEKDAY10 / BANDUNG50K"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                      className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 font-code text-sm uppercase"
                    />
                  </label>
                </div>

                {/* Phase 2: Referral Partner & Digital Gift Voucher */}
                <div className="grid gap-4 border-t border-[var(--tv-border)] pt-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium">
                      {locale === "en" ? "Partner Referral Code (optional)" : "Kode Referral Partner (opsional)"}
                    </span>
                    <input
                      type="text"
                      placeholder="DAGOVILLA / KOPIUTARA"
                      value={referralCode}
                      onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                      className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 font-code text-sm uppercase"
                    />
                  </label>
                  <div className="block">
                    <span className="text-xs font-medium">
                      {locale === "en" ? "Digital Gift Voucher (optional)" : "Kode Gift Voucher (opsional)"}
                    </span>
                    <div className="mt-1 flex gap-2">
                      <input
                        type="text"
                        placeholder="GIFT-BDG-500"
                        value={voucherCode}
                        onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                        className="w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 font-code text-sm uppercase"
                      />
                      <button
                        type="button"
                        onClick={checkVoucherLive}
                        className="shrink-0 rounded-sm border border-[var(--tv-ink)] px-3 py-2 font-code text-xs hover:bg-[var(--tv-ink)] hover:text-white"
                      >
                        Cek
                      </button>
                    </div>
                    {voucherMsg && (
                      <p className="mt-1 font-code text-[11px] text-[var(--tv-olive)]">{voucherMsg}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Digital Waiver + Signature */}
              <div className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-5 space-y-4">
                <h2 className="font-editorial text-2xl text-[var(--tv-ink)]">
                  {t.booking.waiverTitle}
                </h2>
                <p className="rounded-sm bg-[var(--tv-canvas)] p-3.5 text-xs leading-relaxed text-[var(--tv-ink-muted)]">
                  {t.booking.waiverText}
                </p>
                <label className="flex items-start gap-2.5 text-sm">
                  <input
                    type="checkbox"
                    required
                    checked={waiverAgreed}
                    onChange={(e) => setWaiverAgreed(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[var(--tv-ink)]"
                  />
                  <span>{t.booking.waiverAgree}</span>
                </label>

                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[var(--tv-ink)]">
                      {t.booking.signatureLabel}
                    </span>
                    <button
                      type="button"
                      onClick={clearCanvas}
                      className="font-code text-[11px] text-[var(--tv-terracotta)] underline"
                    >
                      {t.booking.clearSig}
                    </button>
                  </div>
                  <canvas
                    ref={canvasRef}
                    width={520}
                    height={110}
                    onPointerDown={startDraw}
                    onPointerMove={moveDraw}
                    onPointerUp={endDraw}
                    onPointerLeave={endDraw}
                    className="mt-2 w-full touch-none rounded-sm border border-dashed border-[var(--tv-border-strong)] bg-[var(--tv-canvas)]"
                  />
                  <input
                    type="text"
                    placeholder="Atau ketik nama lengkap sebagai tanda tangan digital"
                    value={typedSignature}
                    onChange={(e) => setTypedSignature(e.target.value)}
                    className="mt-2 w-full rounded-sm border border-[var(--tv-border)] bg-[var(--tv-canvas)] px-3 py-2 font-editorial text-lg italic"
                  />
                </div>
              </div>

              {/* Payment Scheme */}
              <div className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-5 space-y-3">
                <h2 className="font-editorial text-2xl text-[var(--tv-ink)]">
                  {t.booking.paymentScheme}
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setPaymentScheme("dp")}
                    className={`rounded-sm border p-3.5 text-left text-sm ${
                      paymentScheme === "dp"
                        ? "border-[var(--tv-ink)] bg-[var(--tv-surface-warm)] font-medium"
                        : "border-[var(--tv-border)] bg-[var(--tv-canvas)]"
                    }`}
                  >
                    {t.booking.schemeDp}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentScheme("full")}
                    className={`rounded-sm border p-3.5 text-left text-sm ${
                      paymentScheme === "full"
                        ? "border-[var(--tv-ink)] bg-[var(--tv-surface-warm)] font-medium"
                        : "border-[var(--tv-border)] bg-[var(--tv-canvas)]"
                    }`}
                  >
                    {t.booking.schemeFull}
                  </button>
                </div>
                <p className="text-xs text-[var(--tv-ink-muted)]">{t.booking.holdNotice}</p>
              </div>

              {error && (
                <div className="rounded-sm border border-[var(--tv-danger)] bg-[var(--tv-danger)]/5 px-4 py-3 text-sm text-[var(--tv-danger)]">
                  {error}
                </div>
              )}

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--tv-border-strong)] px-4 py-2.5 text-sm text-[var(--tv-ink)]"
                >
                  <ArrowLeft className="h-4 w-4" /> {t.booking.prevStep}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-tactile inline-flex items-center gap-2 rounded-sm bg-[var(--tv-terracotta)] px-6 py-3 text-sm font-semibold text-white hover:bg-[var(--tv-ink)] disabled:opacity-50"
                >
                  <span>{submitting ? "..." : t.booking.submitBooking}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>
          )}
        </div>

        {/* STICKY SUMMARY SIDEBAR */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-surface)] p-5">
            <p className="font-code text-[11px] uppercase tracking-[0.18em] text-[var(--tv-olive)]">
              {t.booking.summaryTitle}
            </p>
            {activePackage && (
              <div className="mt-4 space-y-3 text-sm">
                <div className="border-b border-[var(--tv-border)] pb-3">
                  <p className="font-editorial text-2xl text-[var(--tv-ink)]">
                    {locale === "en" ? activePackage.title_en : activePackage.title_id}
                  </p>
                  <p className="mt-1 font-code text-xs text-[var(--tv-olive)]">
                    {tripDate} · {paxCount} pax
                  </p>
                </div>

                <div className="flex justify-between">
                  <span className="text-[var(--tv-ink-muted)]">
                    {isWeekend ? t.booking.weekendTag : t.booking.weekdayTag}
                  </span>
                  <span className="font-code">{formatIDR(basePrice)}</span>
                </div>

                {addonsTotal > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[var(--tv-ink-muted)]">Add-ons ({selectedAddons.length})</span>
                    <span className="font-code">+{formatIDR(addonsTotal)}</span>
                  </div>
                )}

                {voucherCredit > 0 && (
                  <div className="flex justify-between text-[var(--tv-olive)]">
                    <span>Gift Voucher</span>
                    <span className="font-code">-{formatIDR(Math.min(subtotal, voucherCredit))}</span>
                  </div>
                )}

                <div className="flex justify-between border-t border-[var(--tv-border)] pt-3 font-semibold">
                  <span>{t.booking.total}</span>
                  <span className="font-code text-base text-[var(--tv-ink)]">
                    {formatIDR(afterVoucher)}
                  </span>
                </div>

                <div className="rounded-sm bg-[var(--tv-surface-warm)] p-3 font-code text-xs">
                  <div className="flex justify-between text-[var(--tv-olive)]">
                    <span>Patungan / org</span>
                    <span>≈ {formatIDR(splitPerPerson)}</span>
                  </div>
                  <div className="mt-1.5 flex justify-between font-semibold text-[var(--tv-terracotta)]">
                    <span>{t.booking.dueNow}</span>
                    <span>{formatIDR(estimatedDueNow)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
