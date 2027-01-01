import crypto from "node:crypto";
import { backend } from "./persistence";
import { maxGuests } from "./fleet";
import { applyOfficialTerms, refreshShippedContent } from "./content-refresh";
import { createInitialSeed, defaultPreTripChecklist } from "./seed";
import { packageTotal } from "./pricing";
import { phoneMatchesLast4, randomCode, randomToken } from "./security";
import { addDaysStr, packageDays } from "./dates";

export { addDaysStr, packageDays };
import { isWeekendOrHighSeason } from "./i18n";
import type {
  AuditLog,
  Booking,
  Participant,
  BookingStatus,
  ChecklistItem,
  CorporateInquiry,
  DatabaseState,
  Package,
  PaymentScheme,
  Promo,
  SiteSettings,
  TripExpense,
  VehicleBlock,
  WaitlistLead,
} from "./types";

const ACTIVE_HOLD_STATUSES: BookingStatus[] = [
  "pending_payment",
  "waiting_verification",
  "dp_confirmed",
  "paid",
  "completed",
];

const HOLD_DURATION_MS = 2 * 60 * 60 * 1000; // 2 hours

// Lock for the file database, so concurrent booking requests cannot race. Not used online:
// Workers must not wait on a promise that belongs to another request, and the save is atomic there
let writeQueue: Promise<unknown> = Promise.resolve();

function withLock<T>(fn: () => T | Promise<T>): Promise<T> {
  const next = writeQueue.then(() => fn());
  writeQueue = next.catch(() => undefined);
  return next;
}

const LEGACY_CALENDAR_TOKEN = "tv-cal-bandung-1425";

/** Gives a database its own random session secret and calendar token (once, then persisted). */
function ensureSecrets(state: DatabaseState): boolean {
  let changed = false;
  if (!state.secrets?.session_secret) {
    state.secrets = { session_secret: randomToken(32) };
    changed = true;
  }
  for (const b of state.bookings ?? []) {
    if (!b.group_token) {
      b.group_token = randomToken(12);
      changed = true;
    }
    // Bookings made before the guest list existed: the booker takes the first seat
    if (!b.participants) {
      b.participants = [
        {
          id: `ppl-${crypto.randomUUID().slice(0, 8)}`,
          name: b.customer_name,
          phone: b.customer_phone,
          ...(b.dietary_notes ? { notes: b.dietary_notes } : {}),
          waiver_agreed_at: b.waiver_signed_at || b.created_at,
          added_by: "booker",
          created_at: b.created_at,
        },
      ];
      changed = true;
    }
  }
  // One-off fix: the seeded driver account was created with CS rights instead of crew rights
  const done = (state.secrets.migrations ??= []);
  if (!done.includes("crew-role")) {
    const crew = state.users_profiles?.find((u) => u.id === "usr-crew-01" && u.email === "crew@truckventure.id");
    if (crew && crew.role === "admin_cs") crew.role = "crew";
    done.push("crew-role");
    changed = true;
  }
  if (!done.includes("plain-copy")) {
    refreshShippedContent(state);
    done.push("plain-copy");
    changed = true;
  }
  if (!done.includes("official-terms")) {
    applyOfficialTerms(state);
    done.push("official-terms");
    changed = true;
  }
  if (!done.includes("add-jimny-jangkrik")) {
    const exists = state.vehicles?.some((v) => v.id === "veh-jimny-jangkrik-01");
    if (!exists) {
      const seedVehicle = createInitialSeed().vehicles.find((v) => v.id === "veh-jimny-jangkrik-01");
      if (seedVehicle) {
        state.vehicles = [...(state.vehicles ?? []), seedVehicle];
      }
    }
    done.push("add-jimny-jangkrik");
    changed = true;
  }
  if (!done.includes("trip-destinations-v2")) {
    state.packages = createInitialSeed().packages;
    done.push("trip-destinations-v2");
    changed = true;
  }
  const tok = state.site_settings?.calendar_feed_token;
  if (state.site_settings && (!tok || tok === LEGACY_CALENDAR_TOKEN)) {
    state.site_settings.calendar_feed_token = randomToken();
    changed = true;
  }
  return changed;
}

/** Settings that are safe to hand to guests (drops the private calendar token). */
export function publicSettings(settings: SiteSettings): SiteSettings {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { calendar_feed_token, ...rest } = settings;
  return rest;
}

/** Brings an older or partial snapshot up to the current shape. Returns true if it changed. */
function hydrate(parsed: Partial<DatabaseState> | null): { state: DatabaseState; changed: boolean } {
  if (!parsed) {
    const initial = createInitialSeed();
    ensureSecrets(initial);
    return { state: initial, changed: true };
  }
  // Seamless migration for Phase 1 snapshots -> Phase 2 collections
  if (!parsed.referral_partners || !parsed.gift_vouchers || !parsed.reviews || !parsed.field_notes) {
    const seed = createInitialSeed();
    const hydrated: DatabaseState = {
      ...(seed as DatabaseState),
      ...(parsed as DatabaseState),
      site_settings: { ...seed.site_settings, ...(parsed.site_settings ?? {}) },
      referral_partners: parsed.referral_partners ?? seed.referral_partners,
      gift_vouchers: parsed.gift_vouchers ?? seed.gift_vouchers,
      reviews: parsed.reviews ?? seed.reviews,
      field_notes: parsed.field_notes ?? seed.field_notes,
    };
    ensureSecrets(hydrated);
    return { state: hydrated, changed: true };
  }
  const state = parsed as DatabaseState;
  return { state, changed: ensureSecrets(state) };
}

/**
 * Runs `fn` against the latest state and saves it. Online the save is a
 * compare-and-swap: if another instance wrote in between, the work is redone on fresh data,
 * so availability checks inside `fn` always see every other booking.
 */
async function transact<T>(fn: (state: DatabaseState) => T, shouldSave: (result: T) => boolean = () => true): Promise<T> {
  const store = backend();
  const work = async () => {
    for (let attempt = 0; attempt < 6; attempt++) {
      const snap = await store.load();
      const { state, changed } = hydrate(snap.state);
      const result = fn(state);
      if (!changed && !shouldSave(result)) return result;
      if (await store.save(state, snap.version)) return result;
      await new Promise((r) => setTimeout(r, 40 + Math.random() * 120));
    }
    throw new Error("Sistem sedang sibuk. Coba lagi sebentar.");
  };
  return store.kind === "file" ? withLock(work) : work();
}

export async function readDb(): Promise<DatabaseState> {
  const store = backend();
  const snap = await store.load();
  const { state, changed } = hydrate(snap.state);
  if (changed) {
    // Persist migrations once; if someone else wrote first, theirs already has them
    const save = () => store.save(state, snap.version);
    await (store.kind === "file" ? withLock(save) : save()).catch(() => false);
  }
  return state;
}

export function expireOverdueHoldsInState(state: DatabaseState, now: Date = new Date()): number {
  let count = 0;
  for (const booking of state.bookings) {
    if (
      booking.status === "pending_payment" &&
      booking.hold_expires_at &&
      new Date(booking.hold_expires_at).getTime() <= now.getTime()
    ) {
      booking.status = "expired";
      count += 1;
    }
  }
  return count;
}

export async function expireOverdueHolds(now: Date = new Date()): Promise<number> {
  return transact(
    (state) => expireOverdueHoldsInState(state, now),
    (expired) => expired > 0
  );
}

/** Last calendar day a booking occupies its vehicle. */
export function bookingEndDate(state: Pick<DatabaseState, "packages">, b: Pick<Booking, "trip_date" | "package_id">): string {
  const pkg = state.packages.find((p) => p.id === b.package_id);
  return addDaysStr(b.trip_date, packageDays(pkg) - 1);
}

/**
 * Is the vehicle free on every day from tripDate for `days` days? A 2D1N camp keeps the
 * vehicle out overnight, so it occupies its start day and the next one.
 */
export function isDateBlockedForVehicle(
  state: DatabaseState,
  vehicleId: string,
  tripDate: string,
  now: Date = new Date(),
  opts: { days?: number; excludeBookingId?: string } = {}
): { available: boolean; reason?: "maintenance" | "blocked" | "booked" } {
  const vehicle = state.vehicles.find((v) => v.id === vehicleId);
  if (!vehicle || vehicle.status !== "available") {
    return { available: false, reason: "maintenance" };
  }

  const days = Math.max(1, opts.days ?? 1);
  const lastDay = addDaysStr(tripDate, days - 1);

  const block = state.vehicle_blocks.find(
    (b) => b.vehicle_id === vehicleId && b.start_date <= lastDay && b.end_date >= tripDate
  );
  if (block) {
    return { available: false, reason: "blocked" };
  }

  const activeBooking = state.bookings.find((b) => {
    if ((!b.all_vehicles && b.vehicle_id !== vehicleId) || b.id === opts.excludeBookingId) return false;
    if (!ACTIVE_HOLD_STATUSES.includes(b.status)) return false;
    if (
      b.status === "pending_payment" &&
      b.hold_expires_at &&
      new Date(b.hold_expires_at).getTime() <= now.getTime()
    ) {
      return false;
    }
    // Overlap of [b.trip_date, b.end] with [tripDate, lastDay]
    return b.trip_date <= lastDay && bookingEndDate(state, b) >= tripDate;
  });

  if (activeBooking) {
    return { available: false, reason: "booked" };
  }

  return { available: true };
}

/** Same check for a booking: a convoy needs every car free. */
export function isDateBlockedForBooking(
  state: DatabaseState,
  booking: Pick<Booking, "vehicle_id" | "all_vehicles">,
  ...rest: [tripDate: string, now?: Date, opts?: { days?: number; excludeBookingId?: string }]
): ReturnType<typeof isDateBlockedForVehicle> {
  const ids = booking.all_vehicles ? state.vehicles.map((v) => v.id) : [booking.vehicle_id];
  for (const id of ids) {
    const check = isDateBlockedForVehicle(state, id, ...rest);
    if (!check.available) return check;
  }
  return { available: true };
}

export function evaluatePromo(
  state: DatabaseState,
  promoCode: string | null | undefined,
  tripDate: string,
  subtotal: number
): { valid: boolean; discount: number; promo?: Promo; error?: string } {
  if (!promoCode || !promoCode.trim()) {
    return { valid: true, discount: 0 };
  }
  const normalized = promoCode.trim().toUpperCase();
  const promo = state.promos.find((p) => p.code.toUpperCase() === normalized && p.is_active);
  if (!promo) {
    return { valid: false, discount: 0, error: "Kode promo tidak ditemukan / tidak aktif." };
  }
  if (tripDate < promo.valid_from || tripDate > promo.valid_until) {
    return { valid: false, discount: 0, error: "Kode promo di luar periode berlaku." };
  }
  if (promo.used_count >= promo.max_uses) {
    return { valid: false, discount: 0, error: "Kuota kode promo sudah habis." };
  }
  if (promo.weekday_only && isWeekendOrHighSeason(tripDate)) {
    return { valid: false, discount: 0, error: "Kode promo ini hanya berlaku untuk tanggal Weekday." };
  }
  const discount =
    promo.discount_type === "percent"
      ? Math.round((subtotal * Math.min(100, Math.max(0, promo.value))) / 100)
      : Math.min(subtotal, promo.value);

  return { valid: true, discount, promo };
}

export interface CreateBookingInput {
  package_id: string;
  vehicle_id: string;
  trip_date: string;
  pax_count: number;
  addon_ids: string[];
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  dietary_notes?: string;
  emergency_contact: string;
  waiver_signature_url: string;
  payment_scheme: PaymentScheme;
  promo_code?: string;
  referral_code?: string;
  voucher_code?: string;
  /** "manual" when staff enter a WhatsApp / walk-in booking */
  source?: "web" | "manual";
  now?: Date;
}

export const MAX_PARTICIPANT_NOTES = 300;

export function cleanParticipantInput(raw: {
  name?: unknown;
  phone?: unknown;
  notes?: unknown;
  is_child?: unknown;
}): { name: string; phone?: string; notes?: string; is_child?: boolean } {
  const name = String(raw.name ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
  if (name.length < 2) throw new Error("Nama peserta minimal 2 huruf.");
  const phone = String(raw.phone ?? "").replace(/[^\d+]/g, "").slice(0, 16);
  const notes = String(raw.notes ?? "").trim().slice(0, MAX_PARTICIPANT_NOTES);
  return {
    name,
    ...(phone ? { phone } : {}),
    ...(notes ? { notes } : {}),
    ...(raw.is_child ? { is_child: true } : {}),
  };
}

/** Adds a participant to a booking; refuses once every seat is taken. */
export function addParticipantInState(
  booking: Booking,
  input: { name: string; phone?: string; notes?: string; is_child?: boolean },
  added_by: Participant["added_by"],
  now: Date = new Date()
): Participant {
  if (!booking.participants) {
    // Older booking without a guest list yet: the booker keeps the first seat
    booking.participants = booking.customer_name
      ? [
          {
            id: `ppl-${crypto.randomUUID().slice(0, 8)}`,
            name: booking.customer_name,
            phone: booking.customer_phone,
            waiver_agreed_at: booking.waiver_signed_at || booking.created_at,
            added_by: "booker",
            created_at: booking.created_at,
          },
        ]
      : [];
  }
  const list = booking.participants;
  if (list.length >= booking.pax_count) {
    throw new Error(`Semua ${booking.pax_count} kursi sudah terisi.`);
  }
  const p: Participant = {
    id: `ppl-${crypto.randomUUID().slice(0, 8)}`,
    ...input,
    waiver_agreed_at: now.toISOString(),
    added_by,
    created_at: now.toISOString(),
  };
  list.push(p);
  return p;
}

export function evaluateGiftVoucher(
  state: DatabaseState,
  voucherCode: string | null | undefined,
  now: Date = new Date()
): { valid: boolean; value: number; voucher?: DatabaseState["gift_vouchers"][number]; error?: string } {
  if (!voucherCode || !voucherCode.trim()) {
    return { valid: true, value: 0 };
  }
  const normalized = voucherCode.trim().toUpperCase();
  const voucher = state.gift_vouchers.find((v) => v.code.toUpperCase() === normalized);
  if (!voucher) {
    return { valid: false, value: 0, error: "Kode Gift Voucher tidak ditemukan." };
  }
  if (voucher.status !== "active") {
    return { valid: false, value: 0, error: "Gift Voucher belum aktif atau sudah digunakan." };
  }
  if (voucher.expires_at < now.toISOString().slice(0, 10)) {
    return { valid: false, value: 0, error: "Masa berlaku Gift Voucher sudah habis." };
  }
  return { valid: true, value: voucher.value_amount, voucher };
}

export function evaluateReferralPartner(
  state: DatabaseState,
  referralCode: string | null | undefined,
  totalBeforeVoucher: number
): { partner?: DatabaseState["referral_partners"][number]; commission: number } {
  if (!referralCode || !referralCode.trim()) {
    return { commission: 0 };
  }
  const normalized = referralCode.trim().toUpperCase();
  const partner = state.referral_partners.find(
    (p) => p.code.toUpperCase() === normalized && p.is_active
  );
  if (!partner) return { commission: 0 };
  const commission =
    partner.commission_type === "percent"
      ? Math.round((totalBeforeVoucher * partner.commission_value) / 100)
      : partner.commission_value;
  return { partner, commission };
}

export class BookingConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BookingConflictError";
  }
}

export async function createBookingAtomic(input: CreateBookingInput): Promise<{
  booking: Booking;
  due_now: number;
}> {
  return transact((state) => {
    const now = input.now ?? new Date();
    // Trips are dated in Bandung time (WIB, UTC+7); no bookings for a day that has passed
    const todayWib = new Date(now.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
    if (input.trip_date < todayWib) {
      throw new Error("Tanggal trip sudah lewat. Pilih tanggal lain.");
    }
    // 1. Always auto-expire overdue holds before checking availability
    expireOverdueHoldsInState(state, now);

    const pkg = state.packages.find((p) => p.id === input.package_id && p.is_active);
    if (!pkg) {
      throw new Error("Paket tidak ditemukan.");
    }

    const vehicle = state.vehicles.find((v) => v.id === input.vehicle_id);
    if (!vehicle) {
      throw new Error("Armada tidak ditemukan.");
    }

    const seats = pkg.all_vehicles ? maxGuests(pkg, state.vehicles) : vehicle.capacity;
    if (input.pax_count < 1 || input.pax_count > seats) {
      throw new Error(`Jumlah peserta maksimal ${seats} orang untuk ${pkg.all_vehicles ? pkg.title_id : vehicle.name}.`);
    }

    // 2. Strict zero-double-booking check
    const avail = isDateBlockedForBooking(state, { vehicle_id: vehicle.id, all_vehicles: pkg.all_vehicles }, input.trip_date, now, {
      days: packageDays(pkg),
    });
    if (!avail.available) {
      throw new BookingConflictError(
        "Maaf, unit ini baru saja terisi atau tidak tersedia pada tanggal tersebut."
      );
    }

    // 3. Pricing calculation (Weekday vs Weekend)
    const unitPrice = isWeekendOrHighSeason(input.trip_date)
      ? pkg.base_price_weekend
      : pkg.base_price_weekday;
    const basePrice = packageTotal(pkg, unitPrice, input.pax_count);

    let addonsSubtotal = 0;
    const bookingAddonItems = [];
    for (const addonId of input.addon_ids) {
      const addon = state.addons.find((a) => a.id === addonId && a.is_active);
      if (!addon) continue;
      const qty = addon.unit_type === "per_pax" ? input.pax_count : 1;
      const lineTotal = addon.price * qty;
      addonsSubtotal += lineTotal;
      bookingAddonItems.push({
        id: `ba-${crypto.randomUUID().slice(0, 8)}`,
        addon_id: addon.id,
        addon_name_id: addon.name_id,
        addon_name_en: addon.name_en,
        qty,
        price_snapshot: addon.price,
      });
    }

    const subtotal = basePrice + addonsSubtotal;
    const promoResult = evaluatePromo(state, input.promo_code, input.trip_date, subtotal);
    if (!promoResult.valid) {
      throw new Error(promoResult.error ?? "Kode promo tidak valid.");
    }

    const discountAmount = promoResult.discount;
    const afterPromo = Math.max(0, subtotal - discountAmount);

    const voucherResult = evaluateGiftVoucher(state, input.voucher_code, now);
    if (!voucherResult.valid) {
      throw new Error(voucherResult.error ?? "Gift Voucher tidak valid.");
    }
    const voucherDiscount = Math.min(afterPromo, voucherResult.value);
    const totalAmount = Math.max(0, afterPromo - voucherDiscount);

    const referralResult = evaluateReferralPartner(state, input.referral_code, afterPromo);

    const dpPct = state.site_settings.dp_percentage || 50;
    const dueNow =
      input.payment_scheme === "dp"
        ? Math.round((totalAmount * dpPct) / 100)
        : totalAmount;

    // 4. Booking code: random, so codes cannot be guessed in sequence (TV-7K3Q9P)
    let bookingCode = `TV-${randomCode(6)}`;
    while (state.bookings.some((b) => b.booking_code === bookingCode)) bookingCode = `TV-${randomCode(6)}`;
    const bookingId = `bkg-${crypto.randomUUID().slice(0, 8)}`;

    const booking: Booking = {
      id: bookingId,
      booking_code: bookingCode,
      package_id: pkg.id,
      vehicle_id: vehicle.id,
      all_vehicles: pkg.all_vehicles,
      crew_id: null,
      trip_date: input.trip_date,
      pax_count: input.pax_count,
      customer_name: input.customer_name.trim(),
      customer_phone: input.customer_phone.trim(),
      customer_email: (input.customer_email ?? "").trim(),
      dietary_notes: (input.dietary_notes ?? "").trim(),
      emergency_contact: input.emergency_contact.trim(),
      waiver_signed_at: now.toISOString(),
      waiver_signature_url: input.waiver_signature_url.trim(),
      subtotal,
      discount_amount: discountAmount,
      total_amount: totalAmount,
      payment_scheme: input.payment_scheme,
      paid_amount: 0,
      status: totalAmount === 0 ? "paid" : "pending_payment",
      hold_expires_at:
        totalAmount === 0 ? null : new Date(now.getTime() + HOLD_DURATION_MS).toISOString(),
      gdrive_doc_url: null,
      promo_code: promoResult.promo ? promoResult.promo.code : null,
      referral_code: referralResult.partner ? referralResult.partner.code : null,
      referral_commission: referralResult.commission,
      voucher_code: voucherResult.voucher ? voucherResult.voucher.code : null,
      voucher_discount: voucherDiscount,
      reschedule_requested_date: null,
      reschedule_reason: null,
      created_at: now.toISOString(),
      group_token: randomToken(12),
      source: input.source ?? "web",
      participants: [],
    };
    // The booker signed the waiver while booking, so they take the first seat
    addParticipantInState(
      booking,
      {
        name: booking.customer_name,
        phone: booking.customer_phone,
        ...(booking.dietary_notes ? { notes: booking.dietary_notes } : {}),
      },
      input.source === "manual" ? "staff" : "booker",
      now
    );

    state.bookings.unshift(booking);
    for (const item of bookingAddonItems) {
      state.booking_addons.push({ ...item, booking_id: bookingId });
    }
    if (promoResult.promo) {
      promoResult.promo.used_count += 1;
    }
    if (voucherResult.voucher) {
      voucherResult.voucher.status = "redeemed";
      voucherResult.voucher.redeemed_booking_id = bookingId;
      voucherResult.voucher.redeemed_at = now.toISOString();
    }

    // Create default pre-trip checklist
    state.trip_checklists.push({
      id: `chk-${crypto.randomUUID().slice(0, 8)}`,
      booking_id: bookingId,
      items_json: defaultPreTripChecklist(),
      completed_by: null,
      completed_at: null,
    });

    return { booking, due_now: dueNow };
  });
}

export async function attachPaymentProof(params: {
  booking_code: string;
  /** Last 4 digits of the guest's WhatsApp number (ownership check) */
  last4: string;
  amount: number;
  proof_image_url: string;
  notes?: string;
}): Promise<Booking> {
  return transact((state) => {
    expireOverdueHoldsInState(state);
    const booking = state.bookings.find(
      (b) => b.booking_code.toUpperCase() === params.booking_code.toUpperCase()
    );
    if (!booking || !phoneMatchesLast4(booking.customer_phone, params.last4)) {
      throw new Error("Booking tidak ditemukan.");
    }
    if (booking.status === "expired" || booking.status === "cancelled") {
      throw new Error("Slot booking sudah kedaluwarsa atau dibatalkan.");
    }
    // A stray upload must not push a settled booking back into the verification queue
    if (booking.status === "paid" || booking.status === "completed") {
      throw new Error("Booking ini sudah lunas.");
    }
    const waiting = state.payments.filter((p) => p.booking_id === booking.id && !p.verified_at && !p.rejected_at).length;
    if (waiting >= 5) {
      throw new Error("Bukti transfer sudah kami terima. Hubungi admin kalau ada yang salah.");
    }

    state.payments.unshift({
      id: `pay-${crypto.randomUUID().slice(0, 8)}`,
      booking_id: booking.id,
      method: "manual_transfer",
      amount: params.amount,
      proof_image_url: params.proof_image_url,
      verified_by: null,
      verified_at: null,
      notes: params.notes ?? "Bukti transfer diunggah tamu.",
      created_at: new Date().toISOString(),
    });

    booking.status = "waiting_verification";
    booking.hold_expires_at = null;
    booking.proof_rejected_reason = null;

    return booking;
  });
}

export async function mutateDb<T>(
  mutator: (state: DatabaseState) => T,
  audit?: Omit<AuditLog, "id" | "created_at">
): Promise<T> {
  return transact((state) => {
    expireOverdueHoldsInState(state);
    const result = mutator(state);
    if (audit) {
      state.audit_logs.unshift({
        ...audit,
        id: `aud-${crypto.randomUUID().slice(0, 8)}`,
        created_at: new Date().toISOString(),
      });
    }
    return result;
  });
}

export function appendWaitlist(lead: Omit<WaitlistLead, "id" | "notified" | "created_at">) {
  return mutateDb((state) => {
    const item: WaitlistLead = {
      ...lead,
      id: `wl-${crypto.randomUUID().slice(0, 8)}`,
      notified: false,
      created_at: new Date().toISOString(),
    };
    state.waitlist_leads.unshift(item);
    return item;
  });
}

export function appendCorporateInquiry(
  inquiry: Omit<CorporateInquiry, "id" | "status" | "created_at">
) {
  return mutateDb((state) => {
    const item: CorporateInquiry = {
      ...inquiry,
      id: `corp-${crypto.randomUUID().slice(0, 8)}`,
      status: "new",
      created_at: new Date().toISOString(),
    };
    state.corporate_inquiries.unshift(item);
    return item;
  });
}

export type {
  ChecklistItem,
  Package,
  Promo,
  SiteSettings,
  TripExpense,
  VehicleBlock,
};
