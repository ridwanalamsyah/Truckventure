import { expect, test } from "@playwright/test";
import { bookingBody, daysFromNow, ip, login } from "./helpers";

/**
 * Security checks ("pen test") against the API. Each test states the attack it tries.
 * They run against a throwaway database (see playwright.config.ts).
 */

const PNG = Buffer.from(
  "89504e470d0a1a0a0000000d4948445200000001000000010806000000" +
    "1f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082",
  "hex"
);

test.describe("headers", () => {
  test("pages send security headers and hide the framework", async ({ request }) => {
    const res = await request.get("/");
    const h = res.headers();
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["referrer-policy"]).toBeTruthy();
    expect(h["x-powered-by"]).toBeUndefined();
  });

  test("API answers are never cached", async ({ request }) => {
    const res = await request.get("/api/catalog");
    expect(res.headers()["cache-control"]).toContain("no-store");
  });
});

test.describe("staff area without a session", () => {
  const calls: [string, string][] = [
    ["GET", "/api/admin/overview"],
    ["GET", "/api/admin/finance"],
    ["GET", "/api/admin/backup"],
    ["POST", "/api/admin/finance"],
    ["PATCH", "/api/admin/bookings"],
    ["POST", "/api/admin/bookings"],
    ["PATCH", "/api/admin/cms"],
    ["POST", "/api/admin/blocks"],
    ["PATCH", "/api/admin/blocks"],
    ["DELETE", "/api/admin/blocks"],
    ["PATCH", "/api/admin/checklists"],
    ["POST", "/api/admin/phase2"],
    ["PATCH", "/api/admin/phase2"],
    ["GET", "/api/admin/proof?ref=storage:x.png"],
    ["PATCH", "/api/admin/auth"],
  ];
  for (const [method, url] of calls) {
    test(`${method} ${url} is refused`, async ({ request }) => {
      const res = await request.fetch(url, { method, data: {} });
      expect(res.status()).toBe(401);
    });
  }

  test("the health check says the database answers and gives nothing else away", async ({ request }) => {
    await request.get("/api/catalog");
    const res = await request.get("/api/health");
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ ok: true, storage: "file" });
  });

  test("the backup is for the owner only and carries no PINs or secrets", async ({ request }) => {
    const cs = await request.get("/api/admin/backup", { headers: { cookie: await login(request, "cs") } });
    expect(cs.status()).toBe(403);
    const res = await request.get("/api/admin/backup", { headers: { cookie: await login(request, "owner") } });
    expect(res.status()).toBe(200);
    const text = await res.text();
    expect(JSON.parse(text).bookings.length).toBeGreaterThan(0);
    for (const secret of ["scrypt:", "session_secret", "calendar_feed_token", "\"pin"]) expect(text).not.toContain(secret);
  });

  test("a forged session cookie is refused", async ({ request }) => {
    const payload = Buffer.from(JSON.stringify({ userId: "usr-owner-01", role: "owner", iat: Date.now(), exp: Date.now() + 1e9 })).toString("base64url");
    const res = await request.get("/api/admin/overview", { headers: { cookie: `tv_admin_session=${payload}.deadbeef` } });
    expect(res.status()).toBe(401);
  });

  test("the day manifest redirects to login", async ({ request }) => {
    const res = await request.get("/admin/manifest", { maxRedirects: 0 });
    expect([302, 303, 307, 308]).toContain(res.status());
  });
});

test.describe("staff login", () => {
  test("wrong PIN is refused, right PIN works and the cookie is HttpOnly", async ({ request }) => {
    const bad = await request.post("/api/admin/auth", { data: { email: "cs@truckventure.id", pin: "000000" }, headers: ip() });
    expect(bad.status()).toBe(401);
    const good = await request.post("/api/admin/auth", { data: { email: "cs@truckventure.id", pin: "135792" }, headers: ip() });
    expect(good.status()).toBe(200);
    const cookie = good.headers()["set-cookie"] || "";
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    const body = await good.json();
    expect(JSON.stringify(body)).not.toContain("scrypt:");
  });

  test("the public demo PIN does not open a live site", async ({ request }) => {
    const res = await request.post("/api/admin/auth", { data: { email: "owner@truckventure.id", pin: "1425" }, headers: ip() });
    expect(res.status()).toBe(401);
  });

  test("guessing a PIN from many addresses locks the account", async ({ request }) => {
    const email = "nobody@truckventure.id";
    let last = 0;
    for (let i = 0; i < 11; i++) {
      last = (await request.post("/api/admin/auth", { data: { email, pin: `9${i}0000` }, headers: ip() })).status();
    }
    expect(last).toBe(429);
  });
});

test.describe("roles", () => {
  test("crew cannot touch bookings, settings or money", async ({ request }) => {
    const cookie = await login(request, "crew");
    const h = { cookie };
    expect((await request.patch("/api/admin/bookings", { headers: h, data: { booking_id: "x", status: "paid" } })).status()).toBe(403);
    expect((await request.patch("/api/admin/cms", { headers: h, data: {} })).status()).toBe(403);
    expect((await request.get("/api/admin/finance", { headers: h })).status()).toBe(403);
    const ov = await (await request.get("/api/admin/overview", { headers: h })).json();
    expect(ov.settings ?? null).toBeNull();
    expect(ov.payments).toBeUndefined();
    expect(JSON.stringify(ov)).not.toContain("total_amount");
    expect(ov.finance ?? null).toBeNull();
    expect(JSON.stringify(ov)).not.toContain("scrypt:");
  });

  test("customer service cannot see finance", async ({ request }) => {
    const cookie = await login(request, "cs");
    expect((await request.get("/api/admin/finance", { headers: { cookie } })).status()).toBe(403);
  });

  test("only the owner can change the bank account", async ({ request }) => {
    const cs = await login(request, "cs");
    const res = await request.patch("/api/admin/cms", { headers: { cookie: cs }, data: { type: "settings", bank_account_number: "999-ATTACKER" } });
    expect(res.status()).toBe(403);
  });

  test("tracking IDs cannot carry a script", async ({ request }) => {
    const owner = await login(request, "owner");
    const res = await request.patch("/api/admin/cms", {
      headers: { cookie: owner },
      data: { type: "settings", ga4_id: "G-1');</script><script>alert(1)</script>" },
    });
    expect(res.status()).toBe(400);
    expect(await (await request.get("/")).text()).not.toContain("alert(1)");
  });

  test("prices and promos reject nonsense values", async ({ request }) => {
    const owner = await login(request, "owner");
    const h = { cookie: owner };
    expect((await request.patch("/api/admin/cms", { headers: h, data: { type: "package", id: "pkg-halfday", base_price_weekday: "abc" } })).status()).toBe(400);
    expect((await request.patch("/api/admin/cms", { headers: h, data: { type: "promo", code: "HALFOFF", discount_type: "percent", value: 150 } })).status()).toBe(400);
  });

  test("changing a PIN needs the current PIN", async ({ request }) => {
    const cookie = await login(request, "cs");
    const res = await request.patch("/api/admin/auth", { headers: { cookie, ...ip() }, data: { current_pin: "111111", new_pin: "222222" } });
    expect(res.status()).toBeGreaterThanOrEqual(400);
  });
});

test.describe("bookings", () => {
  test("the server sets the price, whatever the browser sends", async ({ request }) => {
    const res = await request.post("/api/bookings", {
      headers: ip(),
      data: bookingBody({ trip_date: daysFromNow(41), total_amount: 1, paid_amount: 999999999, status: "paid" }),
    });
    expect(res.status()).toBe(201);
    const { booking } = await res.json();
    expect(booking.total_amount).toBeGreaterThanOrEqual(800000);
    expect(booking.paid_amount).toBe(0);
    expect(booking.status).toBe("pending_payment");
    expect(booking.booking_code).toMatch(/^TV-[A-Z0-9]{6}$/);
  });

  test("the same vehicle cannot be booked twice on one date", async ({ request }) => {
    const date = daysFromNow(43);
    const first = await request.post("/api/bookings", { headers: ip(), data: bookingBody({ trip_date: date }) });
    expect(first.status()).toBe(201);
    const second = await request.post("/api/bookings", { headers: ip(), data: bookingBody({ trip_date: date, customer_phone: "081299990000" }) });
    expect(second.status()).toBe(409);
  });

  test("a 2-day camp also blocks the second day", async ({ request }) => {
    const date = daysFromNow(45);
    const camp = await request.post("/api/bookings", { headers: ip(), data: bookingBody({ package_id: "pkg-2d1n", trip_date: date, vehicle_id: "veh-jimny-01" }) });
    expect(camp.status()).toBe(201);
    const next = await request.post("/api/bookings", { headers: ip(), data: bookingBody({ trip_date: daysFromNow(46), vehicle_id: "veh-jimny-01" }) });
    expect(next.status()).toBe(409);
  });

  const invalid: [string, Record<string, unknown>][] = [
    ["no guests", { pax_count: 0 }],
    ["more guests than any car", { pax_count: 7 }],
    ["more guests than the Jimny holds", { pax_count: 5, vehicle_id: "veh-jimny-01", trip_date: daysFromNow(47) }],
    ["a date in the past", { trip_date: "2020-01-01" }],
    ["a package that does not exist", { package_id: "pkg-free" }],
    ["a vehicle that does not exist", { vehicle_id: "veh-tank" }],
    ["a flood of add-ons", { addon_ids: Array.from({ length: 500 }, (_, i) => `a${i}`) }],
    ["a missing safety agreement", { waiver_signature_url: "" }],
  ];
  for (const [name, over] of invalid) {
    test(`rejects ${name}`, async ({ request }) => {
      const res = await request.post("/api/bookings", { headers: ip(), data: bookingBody({ trip_date: daysFromNow(48), ...over }) });
      expect(res.status()).toBeGreaterThanOrEqual(400);
      expect(res.status()).toBeLessThan(500);
    });
  }

  test("broken JSON gets a 400, not a crash", async ({ request }) => {
    for (const url of ["/api/bookings", "/api/vouchers", "/api/reviews", "/api/corporate", "/api/waitlist", "/api/participants"]) {
      const res = await request.post(url, { headers: { ...ip(), "content-type": "application/json" }, data: "{not json" });
      expect(res.status(), url).toBeGreaterThanOrEqual(400);
      expect(res.status(), url).toBeLessThan(500);
    }
  });
});

test.describe("a guest's own booking", () => {
  let code = "";
  let groupToken = "";
  test.beforeAll(async ({ request }) => {
    const res = await request.post("/api/bookings", { headers: ip(), data: bookingBody({ trip_date: daysFromNow(50), customer_phone: "081277778888" }) });
    const { booking } = await res.json();
    code = booking.booking_code;
    groupToken = booking.group_token;
  });

  test("lookup needs the right WhatsApp digits and leaks no secrets", async ({ request }) => {
    expect((await request.get(`/api/bookings/lookup?code=${code}&last4=0000`, { headers: ip() })).status()).toBe(404);
    const ok = await request.get(`/api/bookings/lookup?code=${code}&last4=8888`, { headers: ip() });
    expect(ok.status()).toBe(200);
    const text = await ok.text();
    for (const secret of ["calendar_feed_token", "session_secret", "scrypt:", "\"pin\""]) expect(text).not.toContain(secret);
  });

  test("lookup is rate limited", async ({ request }) => {
    const h = ip();
    let last = 0;
    for (let i = 0; i < 12; i++) last = (await request.get(`/api/bookings/lookup?code=TV-AAAAAA&last4=${1000 + i}`, { headers: h })).status();
    expect(last).toBe(429);
  });

  test("the e-ticket PDF does not open without the WhatsApp digits", async ({ request }) => {
    expect((await request.get(`/api/bookings/${code}/pdf`, { headers: ip() })).status()).toBe(404);
    expect((await request.get(`/api/bookings/TV-ZZZZZZ/pdf?last4=8888`, { headers: ip() })).status()).toBe(404);
    const pdf = await request.get(`/api/bookings/${code}/pdf?last4=8888`, { headers: ip() });
    expect(pdf.status()).toBe(200);
    expect(pdf.headers()["content-type"]).toContain("application/pdf");
  });

  test("receipt upload checks owner and file type", async ({ request, playwright, baseURL }) => {
    const json = await request.post("/api/bookings/proof", { headers: ip(), data: { booking_code: code } });
    expect(json.status()).toBe(415);
    const fake = await request.post("/api/bookings/proof", {
      headers: ip(),
      multipart: { booking_code: code, last4: "8888", amount: "100", proof: { name: "x.jpg", mimeType: "image/jpeg", buffer: Buffer.from("<?php echo 1; ?>") } },
    });
    expect(fake.status()).toBe(400);
    const stranger = await request.post("/api/bookings/proof", {
      headers: ip(),
      multipart: { booking_code: code, last4: "1111", amount: "100", proof: { name: "x.png", mimeType: "image/png", buffer: PNG } },
    });
    expect(stranger.status()).toBe(403);
    const owner = await request.post("/api/bookings/proof", {
      headers: ip(),
      multipart: { booking_code: code, last4: "8888", amount: "240000", proof: { name: "x.png", mimeType: "image/png", buffer: PNG } },
    });
    expect(owner.status()).toBe(200);
    expect((await owner.json()).booking.status).toBe("waiting_verification");

    // The receipt is private: not a public file, and only staff can open it
    const cs = await login(request, "cs");
    const overview = await (await request.get("/api/admin/overview", { headers: { cookie: cs } })).json();
    const bookingId = (await owner.json()).booking.id;
    const ref: string = overview.payments.find((p: { booking_id: string }) => p.booking_id === bookingId)?.proof_image_url;
    expect(ref).toMatch(/^(local|storage):/);
    const outsider = await playwright.request.newContext({ baseURL });
    const anon = await outsider.get(`/api/admin/proof?ref=${encodeURIComponent(ref)}`, { headers: ip(), maxRedirects: 0 });
    expect(anon.status()).toBe(401);
    await outsider.dispose();
    const staff = await request.get(`/api/admin/proof?ref=${encodeURIComponent(ref)}`, { headers: { cookie: cs } });
    expect(staff.status()).toBe(200);
    expect(staff.headers()["content-type"]).toBe("image/png");
    const sneaky = await request.get(`/api/admin/proof?ref=${encodeURIComponent("local:../truckventure-db.json")}`, { headers: { cookie: cs } });
    expect(sneaky.status()).toBe(404);
  });

  test("a date change follows the H-3 rule and never lands on a taken or past day", async ({ request }) => {
    const book = async (over: Record<string, unknown>) =>
      (await (await request.post("/api/bookings", { headers: ip(), data: bookingBody({ vehicle_id: "veh-jimny-01", customer_phone: "081299997777", ...over }) })).json()).booking.booking_code as string;
    const ask = async (booking_code: string, requested_date: string) =>
      (await request.post("/api/bookings/lookup", { headers: ip(), data: { booking_code, last4: "7777", requested_date } })).status();
    const far = await book({ trip_date: daysFromNow(130) });
    await book({ trip_date: daysFromNow(132) });
    const soon = await book({ trip_date: daysFromNow(1) });
    expect(await ask(soon, daysFromNow(140))).toBe(400);
    expect(await ask(far, daysFromNow(-2))).toBe(400);
    expect(await ask(far, daysFromNow(132))).toBe(400);
    expect(await ask(far, daysFromNow(140))).toBe(200);
  });

  test("the balance can be paid after the deposit, but a settled booking takes no more receipts", async ({ request }) => {
    const { booking } = await (await request.post("/api/bookings", { headers: ip(), data: bookingBody({ trip_date: daysFromNow(150), customer_phone: "081299996666" }) })).json();
    const send = () =>
      request.post("/api/bookings/proof", {
        headers: ip(),
        multipart: { booking_code: booking.booking_code, last4: "6666", amount: "1000", proof: { name: "x.png", mimeType: "image/png", buffer: PNG } },
      });
    const cs = { cookie: await login(request, "cs") };
    const mark = (status: string) => request.patch("/api/admin/bookings", { headers: cs, data: { booking_id: booking.id, status } });
    expect((await mark("dp_confirmed")).status()).toBe(200);
    const balance = await send();
    expect(balance.status()).toBe(200);
    expect((await balance.json()).booking.paid_amount).toBeGreaterThan(0);
    expect((await mark("paid")).status()).toBe(200);
    expect((await send()).status()).toBe(400);
  });

  test("oversized signatures and fake phone numbers are refused", async ({ request }) => {
    const big = await request.post("/api/bookings", { headers: ip(), data: bookingBody({ trip_date: daysFromNow(155), waiver_signature_url: "x".repeat(400_000) }) });
    expect(big.status()).toBe(400);
    const phone = await request.post("/api/bookings", { headers: ip(), data: bookingBody({ trip_date: daysFromNow(155), customer_phone: "bukan nomor" }) });
    expect(phone.status()).toBe(400);
  });

  test("the group link only shows first names and refuses a full car", async ({ request }) => {
    expect((await request.get(`/api/participants?token=nope-nope-nope`, { headers: ip() })).status()).toBe(404);
    const noWaiver = await request.post("/api/participants", { headers: ip(), data: { token: groupToken, name: "Budi Santoso" } });
    expect(noWaiver.status()).toBe(400);
    const add = await request.post("/api/participants", { headers: ip(), data: { token: groupToken, name: "Budi Santoso", phone: "0811", waiver: true } });
    expect(add.status()).toBe(201);
    const view = await (await request.get(`/api/participants?token=${groupToken}`, { headers: ip() })).text();
    expect(view).not.toContain("081277778888");
    expect(view).not.toContain("Santoso");
    const full = await request.post("/api/participants", { headers: ip(), data: { token: groupToken, name: "Orang Ketiga", waiver: true } });
    expect(full.status()).toBe(400);
  });
});

test.describe("public data", () => {
  test("catalog, availability and reviews expose no secrets", async ({ request }) => {
    for (const url of ["/api/catalog", `/api/availability?month=${daysFromNow(30).slice(0, 7)}`, "/api/reviews", "/api/field-notes"]) {
      const text = await (await request.get(url, { headers: ip() })).text();
      for (const secret of ["calendar_feed_token", "session_secret", "scrypt:", "customer_phone"]) expect(text, url).not.toContain(secret);
    }
  });

  test("the calendar feed needs its private token", async ({ request }) => {
    expect((await request.get("/api/calendar/feed.ics")).status()).toBe(401);
    expect((await request.get("/api/calendar/feed.ics?token=tv-cal-bandung-1425")).status()).toBe(401);
  });

  test("an unpaid gift voucher cannot be used", async ({ request }) => {
    const res = await request.post("/api/vouchers", {
      headers: ip(),
      data: { buyer_name: "Pembeli", buyer_phone: "08123456789", recipient_name: "Penerima", value_amount: 400000 },
    });
    expect(res.status()).toBe(201);
    const { voucher } = await res.json();
    expect(voucher.status).toBe("pending_payment");
    expect(voucher.code).toMatch(/^GIFT-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    expect((await request.get(`/api/vouchers?code=${voucher.code}`, { headers: ip() })).status()).toBe(404);
  });

  test("a new review waits for approval", async ({ request }) => {
    const res = await request.post("/api/reviews", {
      headers: ip(),
      data: { author_name: "<img src=x onerror=alert(1)>", author_city: "Bandung", rating: 5, quote_id: "<script>alert(1)</script> seru banget" },
    });
    expect(res.status()).toBe(201);
    const list = await (await request.get("/api/reviews")).text();
    expect(list).not.toContain("onerror");
  });

  test("public forms are rate limited", async ({ request }) => {
    const h = ip();
    let last = 0;
    for (let i = 0; i < 7; i++) {
      last = (
        await request.post("/api/corporate", {
          headers: h,
          data: { company_name: "PT Spam", contact_name: "Spam", phone: "0812345678", estimated_pax: 10 },
        })
      ).status();
    }
    expect(last).toBe(429);
  });
});

test.describe("refusing a transfer receipt", () => {
  const png = Buffer.from(
    "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082",
    "hex"
  );
  const upload = (request: import("@playwright/test").APIRequestContext, booking_code: string) =>
    request.post("/api/bookings/proof", {
      headers: ip(),
      multipart: { booking_code, last4: "4321", amount: "240000", proof: { name: "bukti.png", mimeType: "image/png", buffer: png } },
    });

  test("the guest sees why, keeps the date and can send a new one", async ({ request }) => {
    const made = await request.post("/api/bookings", { headers: ip(), data: bookingBody({ trip_date: daysFromNow(165), customer_phone: "081255554321" }) });
    const { booking } = await made.json();
    expect((await upload(request, booking.booking_code)).ok()).toBeTruthy();

    const crew = await login(request, "crew");
    const cs = await login(request, "cs");
    const refuse = (cookie: string, reject_proof: string) =>
      request.patch("/api/admin/bookings", { headers: { cookie }, data: { booking_id: booking.id, reject_proof } });
    expect((await refuse(crew, "Nominal kurang")).status()).toBe(403);
    expect((await refuse(cs, "")).status()).toBe(400);
    expect((await refuse(cs, "Nominal kurang")).status()).toBe(200);
    expect((await refuse(cs, "Dua kali")).status()).toBe(400);

    const look = async () =>
      (await (await request.get(`/api/bookings/lookup?code=${booking.booking_code}&last4=4321`, { headers: ip() })).json()).booking;
    const refused = await look();
    expect(refused.status).toBe("pending_payment");
    expect(refused.proof_rejected_reason).toBe("Nominal kurang");
    expect(new Date(refused.hold_expires_at).getTime()).toBeGreaterThan(Date.now() + 20 * 3600_000);

    expect((await upload(request, booking.booking_code)).ok()).toBeTruthy();
    const again = await look();
    expect(again.status).toBe("waiting_verification");
    expect(again.proof_rejected_reason).toBeNull();
  });
});

test("vehicle seats: out of range is refused, the biggest car sets the trip limit", async ({ request }) => {
  const cookie = await login(request, "cs");
  const set = (vehicle_id: string, capacity: number) => request.patch("/api/admin/blocks", { headers: { cookie }, data: { vehicle_id, capacity } });
  expect((await set("veh-hilux-01", 0)).status()).toBe(400);
  expect((await set("veh-hilux-01", 20)).status()).toBe(400);
  expect((await set("veh-hilux-01", 5)).status()).toBe(200);
  const { packages } = await (await request.get("/api/catalog")).json();
  for (const p of packages) expect(p.max_pax, p.slug).toBe(p.all_vehicles ? 6 : 5);
  expect((await set("veh-hilux-01", 4)).status()).toBe(200);
});
