import { expect, test } from "@playwright/test";
import { STAFF, bookingBody, daysFromNow, ip } from "./helpers";

/** Staff panel in a real browser: login, verify a transfer, roles see the right tabs. */

test.use({ extraHTTPHeaders: ip() });

async function signIn(page: import("@playwright/test").Page, who: keyof typeof STAFF) {
  await page.goto("/admin");
  await page.getByLabel(/email/i).fill(STAFF[who].email);
  await page.getByLabel(/pin/i).fill(STAFF[who].pin);
  await page.getByRole("button", { name: /masuk|login/i }).click();
  await expect(page.getByRole("button", { name: /keluar|logout/i }).first()).toBeVisible({ timeout: 15_000 });
}

test("customer service verifies a transfer and the booking turns DP-confirmed", async ({ page, request }) => {
  const created = await request.post("/api/bookings", {
    headers: ip(),
    data: bookingBody({ trip_date: daysFromNow(90), customer_name: "Verifikasi Uji", customer_phone: "081266665555" }),
  });
  const { booking } = await created.json();
  const png = Buffer.from(
    "89504e470d0a1a0a0000000d4948445200000001000000010806000000" +
      "1f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082",
    "hex"
  );
  const proof = await request.post("/api/bookings/proof", {
    headers: ip(),
    multipart: { booking_code: booking.booking_code, last4: "5555", amount: "500000", proof: { name: "bukti.png", mimeType: "image/png", buffer: png } },
  });
  expect(proof.ok()).toBeTruthy();

  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await signIn(page, "cs");
  await page.getByRole("textbox", { name: "Cari booking" }).fill(booking.booking_code);
  const row = page.getByText(booking.booking_code).first();
  await expect(row).toBeVisible();
  await row.click();
  await page.getByRole("button", { name: "DP terverifikasi" }).click();
  // It leaves the "to verify" queue and shows up as confirmed.
  await page.getByRole("tab", { name: /^Terkonfirmasi/ }).click();
  await expect(page.getByText(booking.booking_code).first()).toBeVisible();
  await expect(page.getByText("DP Terverifikasi", { exact: true }).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("the driver sees trips but no money and no settings", async ({ page }) => {
  await signIn(page, "crew");
  const body = await page.locator("body").innerText();
  expect(body).not.toMatch(/Keuangan|Profit|Rekening/);
});

test("the owner sees finance", async ({ page }) => {
  await signIn(page, "owner");
  await expect(page.getByRole("button", { name: /keuangan|finance/i }).first()).toBeVisible();
});

test("the day manifest prints for staff", async ({ page }) => {
  await signIn(page, "cs");
  const res = await page.goto(`/admin/manifest?date=${daysFromNow(90)}`);
  expect(res?.status()).toBe(200);
  await expect(page.getByText("MANIFEST HARIAN")).toBeVisible();
});

test("the signed-in panel meets WCAG 2.1 AA on every tab", async ({ page }) => {
  const { default: AxeBuilder } = await import("@axe-core/playwright");
  await signIn(page, "owner");
  const tabs = page.getByRole("navigation", { name: "Admin" }).getByRole("button");
  const count = await tabs.count();
  const problems: string[] = [];
  for (let i = 0; i < count; i++) {
    await tabs.nth(i).click();
    await page.waitForTimeout(300);
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    for (const v of r.violations) problems.push(`tab ${i}: ${v.impact} ${v.id} → ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
  }
  expect(problems, problems.join("\n")).toEqual([]);
});
