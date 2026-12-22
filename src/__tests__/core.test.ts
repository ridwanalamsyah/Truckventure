import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BookingConflictError,
  addParticipantInState,
  cleanParticipantInput,
  createBookingAtomic,
  expireOverdueHolds,
  mutateDb,
  readDb,
} from "@/lib/store";
import {
  canAccessCrewOps,
  canAccessFinance,
  canManageBookingsAndCms,
  createSessionToken,
  verifySessionToken,
} from "@/lib/auth";
import { renderEticketPdfBuffer } from "@/lib/eticket-pdf";
import { generateIcsCalendarFeed } from "@/lib/ics";
import { applyOfficialTerms, refreshShippedContent } from "@/lib/content-refresh";
import { createInitialSeed } from "@/lib/seed";

let tmpDbPath = "";

beforeEach(() => {
  // Freeze the calendar: the tests book fixed dates and the demo data is dated from "today"
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-01T01:00:00Z") });
  tmpDbPath = path.join(os.tmpdir(), `tv-test-${Date.now()}-${Math.random().toString(36).slice(2)}.json`);
  process.env.TRUCKVENTURE_DB_PATH = tmpDbPath;
});

afterEach(() => {
  vi.useRealTimers();
  if (tmpDbPath && fs.existsSync(tmpDbPath)) {
    fs.unlinkSync(tmpDbPath);
  }
  delete process.env.TRUCKVENTURE_DB_PATH;
});

describe("TRUCKVENTURE Core Booking & Anti-Double-Booking Engine", () => {
  it("prevents double booking on the same vehicle and date during 2-hour pending_payment hold", async () => {
    const t0 = new Date("2026-12-15T08:00:00Z"); // Tuesday (Weekday)

    const first = await createBookingAtomic({
      package_id: "pkg-halfday",
      vehicle_id: "veh-hilux-01",
      trip_date: "2026-12-22",
      pax_count: 4,
      addon_ids: [],
      customer_name: "Andi Pratama",
      customer_phone: "081234567890",
      emergency_contact: "Budi - 081200001111",
      waiver_signature_url: "Andi Pratama",
      payment_scheme: "dp",
      now: t0,
    });

    expect(first.booking.status).toBe("pending_payment");
    expect(first.booking.total_amount).toBe(1600000); // Rp 400K / orang × 4
    expect(first.due_now).toBe(800000); // 50% DP

    // Second attempt 30 mins later on same vehicle & date MUST fail with BookingConflictError
    const t30m = new Date(t0.getTime() + 30 * 60 * 1000);
    await expect(
      createBookingAtomic({
        package_id: "pkg-fullday",
        vehicle_id: "veh-hilux-01",
        trip_date: "2026-12-22",
        pax_count: 3,
        addon_ids: [],
        customer_name: "Rudi Hartono",
        customer_phone: "081299998888",
        emergency_contact: "Sari - 081200002222",
        waiver_signature_url: "Rudi Hartono",
        payment_scheme: "full",
        now: t30m,
      })
    ).rejects.toBeInstanceOf(BookingConflictError);

    // Different vehicle (Jimny) on the SAME date succeeds
    const jimnyBooking = await createBookingAtomic({
      package_id: "pkg-halfday",
      vehicle_id: "veh-jimny-01",
      trip_date: "2026-12-22",
      pax_count: 2,
      addon_ids: [],
      customer_name: "Rudi Hartono",
      customer_phone: "081299998888",
      emergency_contact: "Sari - 081200002222",
      waiver_signature_url: "Rudi Hartono",
      payment_scheme: "full",
      now: t30m,
    });
    expect(jimnyBooking.booking.vehicle_id).toBe("veh-jimny-01");
  });

  it("auto-expires unpaid holds after 2 hours and frees the slot for new bookings", async () => {
    const t0 = new Date("2026-12-15T08:00:00Z");

    const first = await createBookingAtomic({
      package_id: "pkg-halfday",
      vehicle_id: "veh-hilux-01",
      trip_date: "2026-12-23",
      pax_count: 4,
      addon_ids: [],
      customer_name: "Tamu Pertama",
      customer_phone: "081211112222",
      emergency_contact: "Kontak - 081200001111",
      waiver_signature_url: "Tamu Pertama",
      payment_scheme: "dp",
      now: t0,
    });

    // Advance 2 hours + 1 minute
    const tExpired = new Date(t0.getTime() + 121 * 60 * 1000);
    const expiredCount = await expireOverdueHolds(tExpired);
    expect(expiredCount).toBe(1);

    const dbAfter = (await readDb());
    const expiredBooking = dbAfter.bookings.find((b) => b.id === first.booking.id);
    expect(expiredBooking?.status).toBe("expired");

    // Slot is now free for a new guest
    const second = await createBookingAtomic({
      package_id: "pkg-halfday",
      vehicle_id: "veh-hilux-01",
      trip_date: "2026-12-23",
      pax_count: 4,
      addon_ids: [],
      customer_name: "Tamu Kedua",
      customer_phone: "081233334444",
      emergency_contact: "Kontak - 081200003333",
      waiver_signature_url: "Tamu Kedua",
      payment_scheme: "full",
      now: tExpired,
    });
    expect(second.booking.status).toBe("pending_payment");
  });

  it("blocks booking when vehicle has a maintenance block date", async () => {
    await mutateDb((state) => {
      state.vehicle_blocks.push({
        id: "blk-test",
        vehicle_id: "veh-jimny-01",
        start_date: "2026-12-29",
        end_date: "2026-12-30",
        reason: "service",
        notes: "Service rutin",
        created_at: new Date().toISOString(),
      });
    });

    await expect(
      createBookingAtomic({
        package_id: "pkg-halfday",
        vehicle_id: "veh-jimny-01",
        trip_date: "2026-12-29",
        pax_count: 2,
        addon_ids: [],
        customer_name: "Tamu Test",
        customer_phone: "081255556666",
        emergency_contact: "Ibu - 081200001111",
        waiver_signature_url: "Tamu Test",
        payment_scheme: "full",
      })
    ).rejects.toBeInstanceOf(BookingConflictError);
  });

  it("applies weekday pricing + WEEKDAY10 promo and rejects weekday-only promo on Saturday", async () => {
    // 2026-12-24 is a Thursday, 2026-12-26 a Saturday
    const weekdayBooking = await createBookingAtomic({
      package_id: "pkg-halfday",
      vehicle_id: "veh-hilux-01",
      trip_date: "2026-12-24",
      pax_count: 4,
      addon_ids: [],
      customer_name: "Tamu Weekday",
      customer_phone: "081255551111",
      emergency_contact: "Ibu - 081200001111",
      waiver_signature_url: "Tamu Weekday",
      payment_scheme: "full",
      promo_code: "WEEKDAY10",
    });
    expect(weekdayBooking.booking.subtotal).toBe(1600000); // Rp 400K / orang × 4
    expect(weekdayBooking.booking.discount_amount).toBe(160000);
    expect(weekdayBooking.booking.total_amount).toBe(1440000);

    await expect(
      createBookingAtomic({
        package_id: "pkg-halfday",
        vehicle_id: "veh-hilux-01",
        trip_date: "2026-12-26",
        pax_count: 4,
        addon_ids: [],
        customer_name: "Tamu Weekend",
        customer_phone: "081255552222",
        emergency_contact: "Ibu - 081200001111",
        waiver_signature_url: "Tamu Weekend",
        payment_scheme: "full",
        promo_code: "WEEKDAY10",
      })
    ).rejects.toThrow(/Weekday/i);
  });
});

describe("Multi-day trips", () => {
  it("keeps the vehicle blocked on both days of a 2D1N camp", async () => {
    const now = new Date("2026-12-15T08:00:00Z");
    const base = {
      vehicle_id: "veh-jimny-01",
      pax_count: 2,
      addon_ids: [],
      customer_phone: "081277778888",
      emergency_contact: "Keluarga - 081200009999",
      payment_scheme: "dp" as const,
      now,
    };

    // Camp on Mon 28 Dec occupies the Jimny on 28 and 29 Dec
    await createBookingAtomic({
      ...base,
      package_id: "pkg-2d1n",
      trip_date: "2026-12-28",
      customer_name: "Tamu Camp",
      waiver_signature_url: "Tamu Camp",
    });

    // A day trip on the second day of the camp must be refused
    await expect(
      createBookingAtomic({
        ...base,
        package_id: "pkg-halfday",
        trip_date: "2026-12-29",
        customer_name: "Tamu Hari Kedua",
        waiver_signature_url: "Tamu Hari Kedua",
      })
    ).rejects.toBeInstanceOf(BookingConflictError);

    // A camp starting the day before would run into the first camp
    await expect(
      createBookingAtomic({
        ...base,
        package_id: "pkg-2d1n",
        trip_date: "2026-12-27",
        customer_name: "Tamu Camp Sebelumnya",
        waiver_signature_url: "Tamu Camp Sebelumnya",
      })
    ).rejects.toBeInstanceOf(BookingConflictError);

    // The day after the camp ends is free again
    const after = await createBookingAtomic({
      ...base,
      package_id: "pkg-halfday",
      trip_date: "2026-12-30",
      customer_name: "Tamu Sesudah",
      waiver_signature_url: "Tamu Sesudah",
    });
    expect(after.booking.status).toBe("pending_payment");
  });
});

describe("Guest list", () => {
  it("seats the booker first, lets the group fill the rest, and stops at the booked count", async () => {
    const { booking } = await createBookingAtomic({
      package_id: "pkg-halfday",
      vehicle_id: "veh-hilux-01",
      trip_date: "2026-12-29",
      pax_count: 2,
      addon_ids: [],
      customer_name: "Rina Saputri",
      customer_phone: "081299990000",
      emergency_contact: "Ibu - 081200001111",
      waiver_signature_url: "Rina Saputri",
      payment_scheme: "dp",
      now: new Date("2026-12-15T08:00:00Z"),
    });
    expect(booking.group_token).toBeTruthy();
    expect(booking.participants?.map((p) => p.name)).toEqual(["Rina Saputri"]);

    await mutateDb((state) => {
      const b = state.bookings.find((x) => x.id === booking.id)!;
      addParticipantInState(b, cleanParticipantInput({ name: "  Dewi   Lestari ", notes: "alergi kacang" }), "guest");
      expect(() => addParticipantInState(b, cleanParticipantInput({ name: "Orang Ketiga" }), "guest")).toThrow(/kursi/);
      expect(() => cleanParticipantInput({ name: "x" })).toThrow();
    });

    const saved = (await readDb()).bookings.find((x) => x.id === booking.id)!;
    expect(saved.participants?.map((p) => p.name)).toEqual(["Rina Saputri", "Dewi Lestari"]);
    expect(saved.participants?.[1].notes).toBe("alergi kacang");
  });
});

describe("RBAC Permissions & Session Token Security", () => {
  it("enforces strict separation between owner, admin_cs, and crew", () => {
    expect(canAccessFinance("owner")).toBe(true);
    expect(canAccessFinance("admin_cs")).toBe(false);
    expect(canAccessFinance("crew")).toBe(false);

    expect(canManageBookingsAndCms("owner")).toBe(true);
    expect(canManageBookingsAndCms("admin_cs")).toBe(true);
    expect(canManageBookingsAndCms("crew")).toBe(false);

    expect(canAccessCrewOps("crew")).toBe(true);
  });

  it("signs and verifies session tokens and rejects tampered tokens", async () => {
    const token = await createSessionToken("usr-crew-01", "crew");
    const parsed = await verifySessionToken(token);
    expect(parsed).toEqual({ userId: "usr-crew-01", role: "crew" });

    const tampered = `${token.split(".")[0]}.deadbeef`;
    expect(await verifySessionToken(tampered)).toBeNull();
  });
});

describe("Invoice & E-Ticket PDF Generator", () => {
  it("renders valid PDF buffers in both ID and EN locales", async () => {
    const db = await readDb();
    const booking = db.bookings[0];
    const pkg = db.packages.find((p) => p.id === booking.package_id)!;
    const vehicle = db.vehicles.find((v) => v.id === booking.vehicle_id)!;
    const addons = db.booking_addons.filter((a) => a.booking_id === booking.id);

    const pdfId = await renderEticketPdfBuffer({
      booking,
      pkg,
      vehicle,
      addons,
      crewName: "Kang Asep",
      settings: db.site_settings,
      locale: "id",
    });
    expect(pdfId.subarray(0, 5).toString("utf-8")).toBe("%PDF-");
    expect(pdfId.length).toBeGreaterThan(1500);

    const pdfEn = await renderEticketPdfBuffer({
      booking,
      pkg,
      vehicle,
      addons,
      crewName: "Kang Asep",
      settings: db.site_settings,
      locale: "en",
    });
    expect(pdfEn.subarray(0, 5).toString("utf-8")).toBe("%PDF-");
  });
});

describe("Phase 2 Scale-Up: Referral Commission, Gift Voucher & ICS Calendar Sync", () => {
  it("calculates referral partner commission and redeems gift voucher once", async () => {
    const first = await createBookingAtomic({
      package_id: "pkg-fullday",
      vehicle_id: "veh-hilux-01",
      trip_date: "2026-12-24", // Weekday Rp 850.000 / orang × 4 = Rp 3.400.000
      pax_count: 4,
      addon_ids: [],
      customer_name: "Tamu Referral & Voucher",
      customer_phone: "081288887777",
      emergency_contact: "Keluarga - 081200009999",
      waiver_signature_url: "Tamu Referral",
      payment_scheme: "full",
      referral_code: "DAGOVILLA", // 10%
      voucher_code: "GIFT-BDG-500", // Rp 500.000
    });

    expect(first.booking.referral_code).toBe("DAGOVILLA");
    expect(first.booking.referral_commission).toBe(340000); // 10% of 3.400.000
    expect(first.booking.voucher_code).toBe("GIFT-BDG-500");
    expect(first.booking.voucher_discount).toBe(500000);
    expect(first.booking.total_amount).toBe(2900000);

    // Re-using the same redeemed voucher must fail
    await expect(
      createBookingAtomic({
        package_id: "pkg-halfday",
        vehicle_id: "veh-jimny-01",
        trip_date: "2026-12-24",
        pax_count: 2,
        addon_ids: [],
        customer_name: "Tamu Lain",
        customer_phone: "081288886666",
        emergency_contact: "Keluarga - 081200009999",
        waiver_signature_url: "Tamu Lain",
        payment_scheme: "full",
        voucher_code: "GIFT-BDG-500",
      })
    ).rejects.toThrow(/sudah digunakan|belum aktif/i);
  });

  it("generates valid RFC 5545 Google Calendar (.ics) feed", async () => {
    const db = await readDb();
    const ics = generateIcsCalendarFeed({
      bookings: db.bookings,
      packages: db.packages,
      vehicles: db.vehicles,
      settings: db.site_settings,
    });
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("TV-2026-041");
    expect(ics).toContain("END:VCALENDAR");
  });
});

describe("One-off refresh of shipped text", () => {
  it("replaces old shipped values and keeps anything the owner edited", () => {
    const state = createInitialSeed();
    const hilux = state.vehicles.find((v) => v.id === "veh-hilux-01")!;
    hilux.plate_number = "D 8412 TV";
    state.site_settings.wa_admin_number = "6281220001100";
    state.site_settings.bank_account_number = "777-082-1425";
    const trip = state.packages.find((p) => p.id === "pkg-fullday")!;
    trip.title_id = "Trip Buatan Owner";
    trip.base_price_weekday = 900000;

    refreshShippedContent(state);

    expect(hilux.plate_number).toBe("");
    expect(state.site_settings.wa_admin_number).toBe("");
    expect(state.site_settings.bank_account_number).toBe("");
    expect(trip.title_id).toBe("Trip Buatan Owner");
    expect(trip.base_price_weekday).toBe(900000);

    hilux.plate_number = "D 1 REAL";
    refreshShippedContent(state);
    expect(hilux.plate_number).toBe("D 1 REAL");
  });
});

describe("Two-car convoy", () => {
  const book = (over: object) =>
    createBookingAtomic({
      package_id: "pkg-custom",
      vehicle_id: "veh-hilux-01",
      trip_date: "2027-02-10",
      pax_count: 6,
      addon_ids: [],
      customer_name: "Tamu Konvoi",
      customer_phone: "081211112222",
      emergency_contact: "Ibu 081200000000",
      waiver_signature_url: "Tamu Konvoi",
      payment_scheme: "dp",
      ...over,
    });

  it("takes both cars for both days, and needs both of them free", async () => {
    const { booking, due_now } = await book({});
    expect(booking.total_amount).toBe(7900000);
    expect(due_now).toBe(3950000);
    for (const vehicle_id of ["veh-hilux-01", "veh-jimny-01"]) {
      for (const trip_date of ["2027-02-10", "2027-02-11"]) {
        await expect(book({ package_id: "pkg-halfday", vehicle_id, trip_date, pax_count: 2 })).rejects.toBeInstanceOf(BookingConflictError);
      }
    }
    await book({ package_id: "pkg-halfday", vehicle_id: "veh-jimny-01", trip_date: "2027-02-20", pax_count: 3 });
    await expect(book({ trip_date: "2027-02-20" })).rejects.toBeInstanceOf(BookingConflictError);
    await expect(book({ trip_date: "2027-03-10", pax_count: 7 })).rejects.toThrow(/maksimal 6/);
    await expect(book({ package_id: "pkg-halfday", vehicle_id: "veh-jimny-01", trip_date: "2027-03-10", pax_count: 4 })).rejects.toThrow(/maksimal 3/);
  });

  it("moves an older site to the confirmed seats, deposit and convoy, keeping its prices", () => {
    const state = createInitialSeed();
    for (const v of state.vehicles) v.capacity = 6;
    state.site_settings.dp_percentage = 30;
    const old = state.packages.find((p) => p.id === "pkg-custom")!;
    Object.assign(old, { title_id: "Rute Khusus", all_vehicles: undefined, base_price_weekday: 8000000 });
    applyOfficialTerms(state);
    expect(state.vehicles.map((v) => v.capacity)).toEqual([4, 3]);
    expect(state.site_settings.dp_percentage).toBe(50);
    expect(old.all_vehicles).toBe(true);
    expect(old.base_price_weekday).toBe(8000000);
    expect(state.packages.map((p) => p.max_pax)).toEqual([4, 4, 4, 6]);
  });
});

