import { expect, test } from "@playwright/test";
import { ip, login } from "./helpers";

/**
 * The guest's whole journey on a phone: pick a trip, a date and a car, fill in details,
 * hold the date, upload the receipt, then find the booking again.
 */

const PNG = Buffer.from(
  "89504e470d0a1a0a0000000d4948445200000001000000010806000000" +
    "1f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082",
  "hex"
);

test.use({ extraHTTPHeaders: ip() });

test("book a trip, pay by transfer and find it again", async ({ page }, testInfo) => {
  await page.goto("/booking");

  // Step 1: trip and group size
  await page.getByRole("radio", { name: /Curug Seharian/ }).click();
  await page.getByRole("button", { name: "Kurangi peserta" }).click();
  await page.getByRole("button", { name: "Kurangi peserta" }).click();
  await expect(page.locator("output")).toHaveText("2");
  await page.getByRole("button", { name: /Lanjut/ }).click();

  // Step 2: a date two months out (nothing booked there yet), then a car
  await page.getByRole("button", { name: "Bulan berikutnya" }).click();
  await page.getByRole("button", { name: "Bulan berikutnya" }).click();
  // Each browser project books its own day, since they share one test database
  const offset = ["mobile", "firefox", "safari-iphone", "safari-desktop"].indexOf(testInfo.project.name);
  const day = page.locator("button[aria-label^='20']:not([disabled])").nth(9 + Math.max(0, offset) * 2);
  await day.click();
  const car = page.getByRole("button", { name: /Toyota Hilux/ });
  await car.click();
  await expect(car).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: /Lanjut/ }).click();

  // Step 3: details, safety agreement, payment
  await page.getByLabel(/Nama lengkap/).fill("Rina Lestari");
  await page.getByLabel(/No\. WhatsApp/).fill("081355557777");
  await page.getByLabel(/Kontak darurat/).fill("Ayah Rina 081200001111");
  await page.getByRole("checkbox", { name: /Saya setuju/ }).click();
  await page.getByPlaceholder("Ketik nama lengkap").fill("Rina Lestari");
  await page.getByRole("button", { name: "Tahan jadwal" }).click();

  // Payment stage
  await expect(page.getByText("Jadwal ditahan").first()).toBeVisible();
  const code = (await page.locator("text=/TV-[A-Z0-9]{6}/").first().textContent())?.match(/TV-[A-Z0-9]{6}/)?.[0];
  expect(code).toBeTruthy();
  await expect(page.getByText("Rp 1.700.000").first()).toBeVisible(); // 850.000 × 2

  await page.locator("input[type=file]").setInputFiles({ name: "bukti.png", mimeType: "image/png", buffer: PNG });
  await page.getByRole("button", { name: "Kirim bukti" }).click();
  await expect(page.getByText(/Bukti terkirim/)).toBeVisible();

  // Find it again
  await page.goto("/cek-booking");
  await page.getByLabel("Kode booking").fill(code!);
  await page.getByLabel(/4 digit/).fill("7777");
  await page.getByRole("button", { name: "Cek", exact: true }).click();
  await expect(page.getByText(code!).first()).toBeVisible();
  await expect(page.getByText(/Bukti sedang dicek/i).first()).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test("step 3 opens without error bubbles, and a refresh keeps the transfer details", async ({ page, request }) => {
  await page.setExtraHTTPHeaders(ip());
  await page.goto("/booking?pkg=half-day-offroad");
  await page.getByRole("button", { name: /Lanjut/ }).click();
  for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "Bulan berikutnya" }).click();
  await page.locator("button[aria-label^='20']:not([disabled])").nth(12).click();
  let submitted = false;
  await page.exposeFunction("tvInvalid", () => (submitted = true));
  await page.evaluate(() => document.addEventListener("invalid", () => (window as unknown as { tvInvalid(): void }).tvInvalid(), true));
  await page.getByRole("button", { name: /Lanjut/ }).click();
  await expect(page.getByLabel(/Nama lengkap/)).toBeVisible();
  await page.waitForTimeout(300);
  expect(submitted).toBe(false);

  await page.getByLabel(/Nama lengkap/).fill("Rina Lestari");
  await page.getByLabel(/No\. WhatsApp/).fill("081355558888");
  await page.getByLabel(/Kontak darurat/).fill("Ayah 081200001111");
  await page.getByRole("checkbox", { name: /Saya setuju/ }).click();
  await page.getByRole("button", { name: "Tahan jadwal" }).click();
  await expect(page.getByText("Jadwal ditahan").first()).toBeVisible();
  await expect(page).toHaveURL(/cek-booking\?code=TV-/);
  // Without an account in the panel the guest is told to wait for it, never shown an empty field
  await expect(page.getByText(/Nomor rekening kami kirim lewat WhatsApp/)).toBeVisible();
  const cookie = await login(request, "owner");
  const bank = { bank_name: "Bank Uji", bank_account_number: "1234567890", bank_account_holder: "PT Uji" };
  expect((await request.patch("/api/admin/cms", { headers: { cookie }, data: { type: "settings", ...bank } })).ok()).toBeTruthy();
  await page.reload();
  await expect(page.getByText("1234567890")).toBeVisible();
  await expect(page.getByText("Transfer sekarang")).toBeVisible();
});

test("the guest list link lets a friend add themselves", async ({ page, request }, testInfo) => {
  const res = await request.post("/api/bookings", {
    headers: ip(),
    data: {
      package_id: "pkg-halfday",
      vehicle_id: "veh-jimny-01",
      trip_date: new Date(Date.now() + (70 + testInfo.project.name.length * 3) * 86400_000).toISOString().slice(0, 10),
      pax_count: 3,
      addon_ids: [],
      customer_name: "Andi Wijaya",
      customer_phone: "081244443333",
      emergency_contact: "Ibu Andi 08120000",
      waiver_signature_url: "Andi Wijaya",
      payment_scheme: "dp",
    },
  });
  const { booking } = await res.json();
  await page.goto(`/peserta/${booking.group_token}`);
  await expect(page.locator("h1")).toBeVisible();
  await page.getByLabel(/Nama/).first().fill("Sari Dewi");
  await page.getByRole("checkbox").last().check({ force: true }).catch(async () => {
    await page.getByRole("checkbox").last().click();
  });
  await page.getByRole("button", { name: /Simpan|Kirim|Daftar/ }).click();
  await expect(page.getByText("Sari").first()).toBeVisible();
});

test("a full date offers the waiting list instead of a dead end", async ({ page, request }) => {
  const date = new Date(Date.now() + 7 * 3600_000 + 80 * 86400_000).toISOString().slice(0, 10);
  for (const [veh, phone] of [["veh-hilux-01", "081211112222"], ["veh-jimny-01", "081233334444"]]) {
    await request.post("/api/bookings", {
      headers: ip(),
      data: {
        package_id: "pkg-halfday", vehicle_id: veh, trip_date: date, pax_count: 2, addon_ids: [],
        customer_name: "Penuh", customer_phone: phone, emergency_contact: "Kontak 0812000",
        waiver_signature_url: "Penuh", payment_scheme: "dp",
      },
    });
  }
  await page.goto("/booking");
  await page.getByRole("button", { name: /Lanjut/ }).click();
  const target = new Date(date);
  const now = new Date();
  const months = (target.getFullYear() - now.getFullYear()) * 12 + target.getMonth() - now.getMonth();
  for (let i = 0; i < months; i++) await page.getByRole("button", { name: "Bulan berikutnya" }).click();
  const cell = page.locator(`button[aria-label^='${date}']`);
  await expect(cell).toHaveAttribute("aria-label", /Penuh/);
});
