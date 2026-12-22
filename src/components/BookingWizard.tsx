"use client";

import { tripVehicle } from "@/lib/fleet";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Minus, Plus } from "lucide-react";
import { useLocale } from "./LocaleProvider";
import { DatePicker, localDateStr } from "./booking/DatePicker";
import { PaymentStage } from "./booking/PaymentStage";
import { SignaturePad, type SignaturePadHandle } from "./booking/SignaturePad";
import { fmt, formatIDR, formatTripDate, isWeekendOrHighSeason, localizeDuration } from "@/lib/i18n";
import { fleetImageFor, optimized } from "@/lib/media";
import { packageTotal, priceUnitOf, unitSuffix } from "@/lib/pricing";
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
  return localDateStr(d);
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
  const b = t.booking;

  const initialPkg = packages.find((p) => p.slug === initialSlug)?.id ?? packages[0]?.id ?? "";

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [packageId, setPackageId] = useState(initialPkg);
  const [paxCount, setPaxCount] = useState(Math.min(4, packages[0]?.max_pax || 4));
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [showAddons, setShowAddons] = useState(false);

  const [tripDate, setTripDate] = useState(defaultTripDate());
  const [availLoading, setAvailLoading] = useState(false);
  const [availVehicles, setAvailVehicles] = useState<AvailabilityVehicle[]>([]);
  const [anyAvailable, setAnyAvailable] = useState(true);
  const [vehicleId, setVehicleId] = useState("");

  // Waitlist
  const [wlName, setWlName] = useState("");
  const [wlPhone, setWlPhone] = useState("");
  const [wlDone, setWlDone] = useState(false);
  const [wlError, setWlError] = useState("");

  // Guest & waiver
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [dietaryNotes, setDietaryNotes] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [referralCode, setReferralCode] = useState((initialRef || "").toUpperCase());
  const [voucherCode, setVoucherCode] = useState("");
  const [voucherCredit, setVoucherCredit] = useState(0);
  const [voucherMsg, setVoucherMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [codesOpen, setCodesOpen] = useState(Boolean(initialRef));
  const [waiverAgreed, setWaiverAgreed] = useState(false);
  const [typedSignature, setTypedSignature] = useState("");
  const [hasDrawnSig, setHasDrawnSig] = useState(false);
  const [paymentScheme, setPaymentScheme] = useState<PaymentScheme>("dp");
  const sigRef = useRef<SignaturePadHandle | null>(null);
  const topRef = useRef<HTMLDivElement | null>(null);
  const errorRef = useRef<HTMLParagraphElement | null>(null);

  // Submit
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);
  const [dueNow, setDueNow] = useState(0);

  const activePackage = useMemo(
    () => packages.find((p) => p.id === packageId) ?? packages[0],
    [packages, packageId]
  );
  const maxPax = activePackage?.max_pax || 6;
  // A smaller trip chosen after a bigger group: bring the count back in range
  useEffect(() => setPaxCount((n) => Math.min(n, maxPax)), [maxPax]);
  const isWeekend = useMemo(() => isWeekendOrHighSeason(tripDate), [tripDate]);
  const unitPrice = activePackage ? (isWeekend ? activePackage.base_price_weekend : activePackage.base_price_weekday) : 0;
  const isGroupPrice = activePackage ? priceUnitOf(activePackage) === "group" : false;
  const basePrice = activePackage ? packageTotal(activePackage, unitPrice, paxCount) : 0;

  const addonsTotal = useMemo(
    () =>
      selectedAddons.reduce((sum, id) => {
        const a = addons.find((x) => x.id === id);
        if (!a) return sum;
        return sum + (a.unit_type === "per_pax" ? a.price * paxCount : a.price);
      }, 0),
    [selectedAddons, addons, paxCount]
  );

  const subtotal = basePrice + addonsTotal;
  const afterVoucher = Math.max(0, subtotal - voucherCredit);
  const splitPerPerson = Math.round(afterVoucher / Math.max(1, paxCount));
  const estimatedDueNow =
    paymentScheme === "dp" ? Math.round((afterVoucher * (settings.dp_percentage || 50)) / 100) : afterVoucher;

  async function checkVoucherLive() {
    if (!voucherCode.trim()) {
      setVoucherCredit(0);
      setVoucherMsg(null);
      return;
    }
    try {
      const res = await fetch(`/api/vouchers?code=${encodeURIComponent(voucherCode.trim())}`);
      const data = await res.json();
      if (res.ok && data.valid) {
        setVoucherCredit(data.value_amount);
        setVoucherMsg({ ok: true, text: fmt(b.voucherOk, { x: formatIDR(data.value_amount) }) });
      } else {
        setVoucherCredit(0);
        setVoucherMsg({ ok: false, text: b.voucherBad });
      }
    } catch {
      setVoucherMsg({ ok: false, text: b.errNetwork });
    }
  }

  useEffect(() => {
    let active = true;
    async function loadAvailability() {
      setAvailLoading(true);
      try {
        const pkgQs = activePackage ? `&package=${encodeURIComponent(activePackage.id)}` : "";
        const res = await fetch(`/api/availability?date=${encodeURIComponent(tripDate)}${pkgQs}`);
        const data = await res.json();
        if (!active) return;
        const list: AvailabilityVehicle[] = data.vehicles ?? [];
        setAvailVehicles(list);
        setAnyAvailable(Boolean(data.any_available));
        const firstFit = list.find((v) => v.available && v.capacity >= paxCount);
        setVehicleId((prev) => {
          const prevOk = list.find((v) => v.id === prev && v.available && v.capacity >= paxCount);
          return prevOk ? prev : firstFit?.id ?? "";
        });
      } catch {
        // transient network error — keep last known state
      } finally {
        if (active) setAvailLoading(false);
      }
    }
    loadAvailability();
    return () => {
      active = false;
    };
  }, [tripDate, paxCount, activePackage?.id]);

  function goTo(next: 1 | 2 | 3) {
    setStep(next);
    setError("");
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function toggleAddon(id: string) {
    setSelectedAddons((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  }

  async function handleJoinWaitlist(e: React.FormEvent) {
    e.preventDefault();
    setWlError("");
    try {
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
      if (res.ok) return setWlDone(true);
      const data = await res.json().catch(() => null);
      setWlError(data?.error || b.errNetwork);
    } catch {
      setWlError(b.errNetwork);
    }
  }

  // On phones the message sits above the summary, off screen from the submit button
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [error]);

  async function handleSubmitBooking(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!vehicleId) return setError(b.errNoVehicle);
    if (!waiverAgreed) return setError(b.errWaiver);

    const drawn = hasDrawnSig ? sigRef.current?.toDataURL() : null;
    const signaturePayload = drawn || typedSignature.trim() || customerName.trim();
    if (!signaturePayload || signaturePayload.length < 2) return setError(b.errSignature);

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
        setError(data.error || b.errGeneric);
      } else {
        setCreatedBooking(data.booking);
        setDueNow(data.due_now);
        // A refresh or a trip to the banking app must not lose the transfer details
        const last4 = customerPhone.replace(/\D/g, "").slice(-4);
        window.history.replaceState(
          null,
          "",
          `/cek-booking?code=${encodeURIComponent(data.booking.booking_code)}&last4=${encodeURIComponent(last4)}`
        );
        window.scrollTo({ top: 0 });
      }
    } catch {
      setError(b.errNetwork);
    } finally {
      setSubmitting(false);
    }
  }

  // ── Post-submit: manual transfer + proof upload ─────────────────────────
  if (createdBooking && activePackage) {
    const bookedVehicle = tripVehicle(createdBooking, vehicles) ?? vehicles[0];
    return (
      <PaymentStage
        booking={createdBooking}
        pkg={activePackage}
        vehicle={bookedVehicle}
        dueNow={dueNow}
        settings={settings}
      />
    );
  }

  const canContinue = step === 1 ? Boolean(activePackage) : step === 2 ? Boolean(vehicleId) : true;
  const selectedVehicle = availVehicles.find((v) => v.id === vehicleId);

  return (
    <div className="tv-container tv-page pb-36 lg:pb-[144px]">
      <div ref={topRef} className="scroll-mt-[calc(var(--tv-header-h)+24px)]" />
      <h1 className="tv-h1 text-[var(--tv-ink)]">{b.title}</h1>
      <p className="tv-lead mt-3">{b.subtitle}</p>

      {/* Stepper */}
      <ol className="mt-10 grid grid-cols-3 gap-3 md:mt-14" aria-label={fmt(b.stepOf, { n: step })}>
        {b.steps.map((label, idx) => {
          const n = (idx + 1) as 1 | 2 | 3;
          const active = step === n;
          const done = step > n;
          return (
            <li key={label}>
              <button
                type="button"
                disabled={!done}
                onClick={() => done && goTo(n)}
                aria-current={active ? "step" : undefined}
                className="group block w-full text-left disabled:cursor-default"
              >
                <span
                  className={`block h-px w-full transition-colors duration-300 ${
                    active || done ? "bg-[var(--tv-ink)]" : "bg-[var(--tv-border-strong)]"
                  }`}
                />
                <span className="flex min-h-[44px] items-center gap-2 pt-1">
                  <span
                    className={`tv-num text-[13px] ${
                      active ? "text-[var(--tv-terracotta)]" : done ? "text-[var(--tv-ink)]" : "text-[var(--tv-ink-faint)]"
                    }`}
                  >
                    {done ? <Check className="h-3.5 w-3.5" /> : n}
                  </span>
                  <span
                    className={`text-[13px] leading-tight sm:text-[14px] ${
                      active ? "font-medium text-[var(--tv-ink)]" : done ? "text-[var(--tv-ink)] group-hover:underline" : "text-[var(--tv-ink-muted)]"
                    }`}
                  >
                    {label}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="mt-10 grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-7">
          {/* ── STEP 1 ─────────────────────────────────────────── */}
          {step === 1 && (
            <div className="tv-fade-up space-y-14">
              <section>
                <h2 className="tv-h3 text-[var(--tv-ink)]">{b.selectPackage}</h2>
                <div className="mt-5 space-y-3" role="radiogroup">
                  {packages.map((pkg) => {
                    const selected = pkg.id === packageId;
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        data-selected={selected}
                        onClick={() => setPackageId(pkg.id)}
                        className="tv-option items-start"
                      >
                        <span className="tv-dot mt-0.5" data-on={selected}>
                          {selected && <span className="h-1.5 w-1.5 rounded-full bg-[var(--tv-canvas)]" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                            <span className="text-[16px] font-medium text-[var(--tv-ink)]">
                              {locale === "en" ? pkg.title_en : pkg.title_id}
                            </span>
                            <span className="tv-num text-[15px] text-[var(--tv-ink)]">
                              {formatIDR(pkg.base_price_weekday)}
                              <span className="text-[13px] text-[var(--tv-ink-muted)]"> {unitSuffix(pkg, locale)}</span>
                            </span>
                          </span>
                          <span className="mt-1 flex flex-wrap justify-between gap-x-4 text-[13px] text-[var(--tv-ink-muted)]">
                            <span>
                              {localizeDuration(pkg.duration_label, locale)} ·{" "}
                              {fmt(t.packagesSection.guestsMax, { n: pkg.max_pax })}
                            </span>
                            {pkg.base_price_weekend !== pkg.base_price_weekday && (
                              <span className="tv-num">Weekend {formatIDR(pkg.base_price_weekend)}</span>
                            )}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section>
                <div className="flex items-center justify-between gap-6 border-y border-[var(--tv-border)] py-5">
                  <div>
                    <h2 className="tv-h3 text-[var(--tv-ink)]" id="pax-label">
                      {b.paxLabel}
                    </h2>
                    <p className="tv-meta mt-1">{fmt(b.paxHint, { n: maxPax })}</p>
                  </div>
                  <div className="flex items-center gap-1" role="group" aria-labelledby="pax-label">
                    <button
                      type="button"
                      onClick={() => setPaxCount((n) => Math.max(1, n - 1))}
                      disabled={paxCount <= 1}
                      aria-label={b.decrease}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--tv-border-strong)] text-[var(--tv-ink)] transition-colors hover:border-[var(--tv-ink)] disabled:opacity-30"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <output aria-live="polite" className="tv-num w-12 text-center text-[22px] font-medium text-[var(--tv-ink)]">
                      {paxCount}
                    </output>
                    <button
                      type="button"
                      onClick={() => setPaxCount((n) => Math.min(maxPax, n + 1))}
                      disabled={paxCount >= maxPax}
                      aria-label={b.increase}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--tv-border-strong)] text-[var(--tv-ink)] transition-colors hover:border-[var(--tv-ink)] disabled:opacity-30"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <p className="mt-4 flex items-baseline justify-between text-[14px] text-[var(--tv-ink-muted)]">
                  {isGroupPrice ? (
                    <>
                      <span>{b.perPersonShort}</span>
                      <span className="tv-num text-[17px] font-medium text-[var(--tv-ink)]">
                        ≈ {formatIDR(splitPerPerson)}
                        <span className="text-[13px] font-normal text-[var(--tv-ink-muted)]"> / {b.person}</span>
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="tv-num">
                        {formatIDR(unitPrice)} × {paxCount} {b.person}
                      </span>
                      <span className="tv-num text-[17px] font-medium text-[var(--tv-ink)]">{formatIDR(basePrice)}</span>
                    </>
                  )}
                </p>
              </section>

              <section>
                <button
                  type="button"
                  onClick={() => setShowAddons((v) => !v)}
                  aria-expanded={showAddons || selectedAddons.length > 0}
                  className="flex min-h-[44px] w-full items-center justify-between text-left"
                >
                  <h2 className="tv-h3 text-[var(--tv-ink)]">{b.addonsTitle}</h2>
                  <Plus
                    className={`h-4 w-4 text-[var(--tv-ink-muted)] transition-transform ${
                      showAddons || selectedAddons.length > 0 ? "rotate-45" : ""
                    }`}
                  />
                </button>
                {(showAddons || selectedAddons.length > 0) && (
                <div className="mt-4 space-y-3">
                  {addons.map((addon) => {
                    const checked = selectedAddons.includes(addon.id);
                    return (
                      <button
                        key={addon.id}
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        data-selected={checked}
                        onClick={() => toggleAddon(addon.id)}
                        className="tv-option"
                      >
                        <span className="tv-dot tv-dot-square" data-on={checked}>
                          {checked && <Check className="h-3 w-3" />}
                        </span>
                        <span className="flex-1 text-[15px] text-[var(--tv-ink)]">
                          {locale === "en" ? addon.name_en : addon.name_id}
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="tv-num block text-[14px] text-[var(--tv-ink)]">+{formatIDR(addon.price)}</span>
                          <span className="block text-[12px] text-[var(--tv-ink-muted)]">
                            {addon.unit_type === "per_pax" ? b.perPax : b.perTrip}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                )}
              </section>
            </div>
          )}

          {/* ── STEP 2 ─────────────────────────────────────────── */}
          {step === 2 && (
            <div className="tv-fade-up space-y-14">
              <section>
                <h2 className="tv-h3 text-[var(--tv-ink)]">{b.selectDate}</h2>
                <div className="mt-5 rounded-[var(--tv-radius)] border border-[var(--tv-border)] bg-[var(--tv-surface)] px-3 py-4 sm:px-6 sm:py-6">
                  <DatePicker
                    value={tripDate}
                    onChange={setTripDate}
                    minDate={localDateStr(new Date())}
                    paxCount={paxCount}
                    packageId={activePackage?.id}
                  />
                </div>
                <p className="mt-4 flex flex-wrap items-baseline justify-between gap-2 text-[14px]">
                  <span className="text-[var(--tv-ink)]">{formatTripDate(tripDate, locale)}</span>
                  <span className={isWeekend ? "text-[var(--tv-terracotta)]" : "text-[var(--tv-ink-muted)]"}>
                    {isWeekend ? b.weekendTag : b.weekdayTag}
                  </span>
                </p>
              </section>

              <section>
                <h2 className="tv-h3 text-[var(--tv-ink)]">{b.selectVehicle}</h2>
                <div className="mt-5 grid gap-3 sm:grid-cols-2" aria-busy={availLoading}>
                  {availLoading && availVehicles.length === 0
                    ? [0, 1].map((i) => <div key={i} className="tv-skeleton h-[244px]" />)
                    : availVehicles.map((v) => {
                        const fitsPax = v.capacity >= paxCount;
                        const selectable = v.available && fitsPax;
                        const selected = vehicleId === v.id && selectable;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            disabled={!selectable || availLoading}
                            onClick={() => setVehicleId(v.id)}
                            data-selected={selected}
                            aria-pressed={selected}
                            className={`tv-option flex-col items-stretch gap-0 p-0 ${availLoading ? "opacity-60" : ""}`}
                          >
                            <span className="relative flex aspect-[16/9] items-end justify-center overflow-hidden rounded-t-[var(--tv-radius)] bg-[var(--tv-canvas)] px-6 pb-4">
                              {(activePackage?.all_vehicles ? vehicles : [v]).map((car, _i, cars) => (
                                <img
                                  key={selected ? `${car.id}-go` : car.id}
                                  {...optimized(fleetImageFor(car.id), [256, 384, 640])}
                                  sizes="(min-width: 640px) 280px, 45vw"
                                  alt=""
                                  className={`max-h-full min-w-0 object-contain object-bottom mix-blend-multiply ${cars.length > 1 ? "w-1/2" : "w-full"} ${selected ? "tv-drive-in" : ""}`}
                                />
                              ))}
                              <span
                                className="tv-chip absolute right-3 top-3"
                                data-tone={selectable ? (selected ? "ink" : "ok") : "bad"}
                              >
                                {selected && <Check className="h-3 w-3" />}
                                {!v.available
                                  ? b.unavailable
                                  : !fitsPax
                                  ? fmt(b.tooSmall, { n: v.capacity })
                                  : b.available}
                              </span>
                            </span>
                            <span className="block px-4 py-4">
                              <span className="block text-[15px] font-medium text-[var(--tv-ink)]">{v.name}</span>
                              <span className="tv-num mt-0.5 block text-[13px] text-[var(--tv-ink-muted)]">
                                {fmt(t.fleet.capacity, { n: v.capacity })}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                </div>
              </section>

              {!availLoading && !anyAvailable && (
                <section className="border-t border-[var(--tv-terracotta)] pt-6">
                  <h3 className="tv-h3 text-[var(--tv-ink)]">{b.fullDateTitle}</h3>
                  <p className="tv-body mt-2 text-[15px]">{b.fullDateDesc}</p>
                  {wlDone ? (
                    <p className="mt-5 inline-flex items-center gap-2 text-[15px] text-[var(--tv-success)]">
                      <Check className="h-4 w-4" /> {b.waitlistSuccess}
                    </p>
                  ) : (
                    <form onSubmit={handleJoinWaitlist} className="mt-5 grid gap-4 sm:grid-cols-2">
                      <label>
                        <span className="tv-label">{b.name}</span>
                        <input required className="tv-input" value={wlName} onChange={(e) => setWlName(e.target.value)} autoComplete="name" />
                      </label>
                      <label>
                        <span className="tv-label">{b.phone}</span>
                        <input required type="tel" inputMode="tel" className="tv-input" value={wlPhone} onChange={(e) => setWlPhone(e.target.value)} autoComplete="tel" />
                      </label>
                      <button type="submit" className="tv-btn tv-btn-secondary sm:col-span-2 sm:justify-self-start">
                        {b.waitlistBtn}
                      </button>
                      {wlError && (
                        <p role="alert" className="text-[14px] text-[var(--tv-danger)] sm:col-span-2">
                          {wlError}
                        </p>
                      )}
                    </form>
                  )}
                </section>
              )}
            </div>
          )}

          {/* ── STEP 3 ─────────────────────────────────────────── */}
          {step === 3 && (
            <form id="guest-form" onSubmit={handleSubmitBooking} className="tv-fade-up space-y-14">
              <section>
                <h2 className="tv-h3 text-[var(--tv-ink)]">{b.guestTitle}</h2>
                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <label>
                    <span className="tv-label">{b.name} *</span>
                    <input required className="tv-input" value={customerName} onChange={(e) => setCustomerName(e.target.value)} autoComplete="name" />
                  </label>
                  <label>
                    <span className="tv-label">{b.phone} *</span>
                    <input required type="tel" inputMode="tel" placeholder="0812…" className="tv-input" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} autoComplete="tel" />
                  </label>
                  <label className="sm:col-span-2">
                    <span className="tv-label">{b.emergency} *</span>
                    <input required className="tv-input" value={emergencyContact} onChange={(e) => setEmergencyContact(e.target.value)} />
                  </label>
                  <label>
                    <span className="tv-label">{b.email}</span>
                    <input type="email" className="tv-input" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} autoComplete="email" />
                  </label>
                  <label>
                    <span className="tv-label">{b.dietary}</span>
                    <input className="tv-input" value={dietaryNotes} onChange={(e) => setDietaryNotes(e.target.value)} />
                  </label>
                </div>

                {/* Optional codes, collapsed by default to keep the form calm */}
                <div className="mt-8 border-t border-[var(--tv-border)]">
                  <button
                    type="button"
                    onClick={() => setCodesOpen((v) => !v)}
                    aria-expanded={codesOpen}
                    className="flex min-h-[56px] w-full items-center justify-between text-left text-[15px] text-[var(--tv-ink)]"
                  >
                    {b.optionalCodes}
                    <Plus className={`h-4 w-4 text-[var(--tv-ink-muted)] transition-transform ${codesOpen ? "rotate-45" : ""}`} />
                  </button>
                  {codesOpen && (
                    <div className="grid gap-5 pb-2 sm:grid-cols-2">
                      <label>
                        <span className="tv-label">{b.promoCode}</span>
                        <input className="tv-input uppercase" placeholder="WEEKDAY10" value={promoCode} onChange={(e) => setPromoCode(e.target.value.toUpperCase())} />
                      </label>
                      <label>
                        <span className="tv-label">{b.referralLabel}</span>
                        <input className="tv-input uppercase" placeholder="DAGOVILLA" value={referralCode} onChange={(e) => setReferralCode(e.target.value.toUpperCase())} />
                      </label>
                      <div className="sm:col-span-2">
                        <label htmlFor="voucher" className="tv-label">{b.voucherLabel}</label>
                        <div className="flex gap-2">
                          <input id="voucher" className="tv-input uppercase" placeholder="GIFT-XXXX-XXXX" value={voucherCode} onChange={(e) => setVoucherCode(e.target.value.toUpperCase())} />
                          <button type="button" onClick={checkVoucherLive} className="tv-btn tv-btn-secondary mt-2 shrink-0 rounded-[var(--tv-radius-sm)] px-5">
                            {b.checkVoucher}
                          </button>
                        </div>
                        {voucherMsg && (
                          <p className={`mt-2 text-[13px] ${voucherMsg.ok ? "text-[var(--tv-success)]" : "text-[var(--tv-danger)]"}`}>
                            {voucherMsg.text}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </section>

              <section>
                <h2 className="tv-h3 text-[var(--tv-ink)]">{b.waiverTitle}</h2>
                <p className="tv-body mt-4 border-l border-[var(--tv-border-strong)] pl-4 text-[14px] leading-relaxed">
                  {b.waiverText}
                </p>
                <a href="/syarat-ketentuan" target="_blank" className="tv-link mt-2 inline-flex min-h-[44px] items-center text-[14px]">
                  {b.readTerms}
                </a>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={waiverAgreed}
                  data-selected={waiverAgreed}
                  onClick={() => setWaiverAgreed((v) => !v)}
                  className="tv-option mt-5"
                >
                  <span className="tv-dot tv-dot-square" data-on={waiverAgreed}>
                    {waiverAgreed && <Check className="h-3 w-3" />}
                  </span>
                  <span className="text-[15px] text-[var(--tv-ink)]">{b.waiverAgree}</span>
                </button>

                <div className="mt-8">
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <span className="tv-label">{b.signatureLabel}</span>
                      <span className="tv-meta mt-1 block">{b.signatureHint}</span>
                    </div>
                    {hasDrawnSig && (
                      <button
                        type="button"
                        onClick={() => sigRef.current?.clear()}
                        className="inline-flex min-h-[44px] shrink-0 items-center text-[13px] font-medium text-[var(--tv-ink)] underline decoration-[var(--tv-border-strong)] underline-offset-4"
                      >
                        {b.clearSig}
                      </button>
                    )}
                  </div>
                  <div className="relative mt-3 rounded-[var(--tv-radius-sm)] border border-[var(--tv-border-strong)]">
                    <SignaturePad ref={sigRef} onDrawnChange={setHasDrawnSig} label={b.signatureLabel} />
                    <span className="pointer-events-none absolute inset-x-5 bottom-8 border-b border-dashed border-[var(--tv-border-strong)]" />
                    <span className="pointer-events-none absolute bottom-3 left-5 text-[11px] text-[var(--tv-ink-faint)]">×</span>
                  </div>
                  <input
                    type="text"
                    placeholder={b.signaturePlaceholder}
                    value={typedSignature}
                    onChange={(e) => setTypedSignature(e.target.value)}
                    className="tv-input italic"
                  />
                </div>
              </section>

              <section>
                <h2 className="tv-h3 text-[var(--tv-ink)]">{b.paymentScheme}</h2>
                <div className="mt-5 grid gap-3 sm:grid-cols-2" role="radiogroup">
                  {(
                    [
                      ["dp", b.schemeDp.replace("{pct}", String(settings.dp_percentage || 50)), Math.round((afterVoucher * (settings.dp_percentage || 50)) / 100)],
                      ["full", b.schemeFull, afterVoucher],
                    ] as const
                  ).map(([value, label, amount]) => {
                    const on = paymentScheme === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        data-selected={on}
                        onClick={() => setPaymentScheme(value)}
                        className="tv-option items-start"
                      >
                        <span className="tv-dot mt-0.5" data-on={on}>
                          {on && <span className="h-1.5 w-1.5 rounded-full bg-[var(--tv-canvas)]" />}
                        </span>
                        <span>
                          <span className="block text-[15px] text-[var(--tv-ink)]">{label}</span>
                          <span className="tv-num mt-1 block text-[14px] text-[var(--tv-ink-muted)]">{formatIDR(amount)}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="tv-meta mt-4">{b.holdNotice}</p>
              </section>

              {error && (
                <p
                  role="alert"
                  ref={errorRef}
                  className="border-l-2 border-[var(--tv-danger)] pl-4 text-[14px] text-[var(--tv-danger)]">
                  {error}
                </p>
              )}
            </form>
          )}

          {/* Step navigation — sticky on mobile so the primary action is always in thumb reach */}
          <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--tv-border)] bg-[var(--tv-canvas)]/95 backdrop-blur-md lg:static lg:mt-14 lg:border-0 lg:bg-transparent lg:backdrop-blur-none">
            <div className="tv-container flex items-center gap-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 lg:px-0 lg:py-0">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => goTo((step - 1) as 1 | 2)}
                  aria-label={b.prevStep}
                  className="tv-btn tv-btn-secondary w-12 shrink-0 px-0 lg:w-auto lg:px-6"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span className="hidden lg:inline">{b.prevStep}</span>
                </button>
              ) : null}
              <div className={`min-w-0 flex-1 leading-tight lg:hidden ${step === 3 ? "hidden" : ""}`}>
                <p className="tv-num truncate text-[15px] font-medium text-[var(--tv-ink)]">{formatIDR(afterVoucher)}</p>
                <p className="tv-num truncate text-[12px] text-[var(--tv-ink-muted)]">
                  {isGroupPrice ? `≈ ${formatIDR(splitPerPerson)} / ${b.person}` : `${formatIDR(unitPrice)} × ${paxCount} ${b.person}`}
                </p>
              </div>
              <span className="hidden flex-1 lg:block" />
              {step < 3 ? (
                // Separate keys: reusing one button would turn this click into a form submit on step 3
                <button
                  key="next"
                  type="button"
                  disabled={!canContinue || (step === 2 && availLoading)}
                  onClick={() => goTo((step + 1) as 2 | 3)}
                  className="tv-btn tv-btn-primary shrink-0"
                >
                  {b.nextStep}
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button key="submit" type="submit" form="guest-form" disabled={submitting} className="tv-btn tv-btn-primary flex-1 lg:flex-none">
                  {submitting ? "…" : b.submitBooking}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ── Summary ─────────────────────────────────────────── */}
        <aside className={`lg:col-span-5 ${step < 3 ? "max-lg:hidden" : ""}`}>
          <div className="lg:sticky lg:top-[calc(var(--tv-header-h)+32px)]">
            <div className="rounded-[var(--tv-radius)] bg-[var(--tv-surface)] p-6 ring-1 ring-[var(--tv-border)] sm:p-8">
              <p className="tv-meta">{b.summaryTitle}</p>
              {activePackage ? (
                <>
                  <p className="tv-h3 mt-3 text-[var(--tv-ink)]">
                    {locale === "en" ? activePackage.title_en : activePackage.title_id}
                  </p>
                  <p className="tv-meta mt-1">
                    {formatTripDate(tripDate, locale, { short: true })} · {paxCount} {b.person}
                    {selectedVehicle && step > 1 ? ` · ${selectedVehicle.short_name}` : ""}
                  </p>

                  <dl className="tv-dl mt-6 border-t border-[var(--tv-border)]">
                    <div>
                      <dt>
                        {isWeekend ? b.weekendTag : b.weekdayTag}
                        {!isGroupPrice && <span className="tv-num"> · {formatIDR(unitPrice)} × {paxCount}</span>}
                      </dt>
                      <dd>{formatIDR(basePrice)}</dd>
                    </div>
                    {selectedAddons.map((id) => {
                      const a = addons.find((x) => x.id === id);
                      if (!a) return null;
                      return (
                        <div key={id}>
                          <dt>{locale === "en" ? a.name_en : a.name_id}</dt>
                          <dd>+{formatIDR(a.unit_type === "per_pax" ? a.price * paxCount : a.price)}</dd>
                        </div>
                      );
                    })}
                    {voucherCredit > 0 && (
                      <div>
                        <dt>Gift Voucher</dt>
                        <dd className="!text-[var(--tv-success)]">−{formatIDR(Math.min(subtotal, voucherCredit))}</dd>
                      </div>
                    )}
                    <div className="!border-[var(--tv-ink)]">
                      <dt className="!text-[var(--tv-ink)]">{b.total}</dt>
                      <dd className="text-[18px] font-medium">{formatIDR(afterVoucher)}</dd>
                    </div>
                    {isGroupPrice && (
                      <div>
                        <dt>{b.perPersonShort}</dt>
                        <dd>≈ {formatIDR(splitPerPerson)}</dd>
                      </div>
                    )}
                    {step === 3 && (
                      <div>
                        <dt>{b.dueNow}</dt>
                        <dd className="font-medium">{formatIDR(estimatedDueNow)}</dd>
                      </div>
                    )}
                  </dl>
                </>
              ) : (
                <p className="tv-body mt-3">{b.summaryEmpty}</p>
              )}
            </div>
            <p className="tv-meta mt-4 px-1">{b.holdNotice}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
