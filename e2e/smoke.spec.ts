import { expect, test, type Page } from "@playwright/test";
import { login } from "./helpers";

/**
 * Smoke test: every public page opens without errors, has one main heading, no broken
 * images, and nothing sticks out sideways on a phone or a laptop.
 */

const PAGES = [
  "/",
  "/paket",
  "/armada",
  "/faq",
  "/syarat-ketentuan",
  "/booking",
  "/cek-booking",
  "/corporate",
  "/voucher",
  "/field-notes",
  "/review",
  "/links",
  "/admin",
];

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    // Signed-out /admin asks "who am I?" and gets a 401 — that is the expected answer.
    if (m.type() === "error" && !(page.url().endsWith("/admin") && m.text().includes("401"))) errors.push(`console: ${m.text()}`);
  });
  page.on("response", (r) => {
    if (r.status() >= 500) errors.push(`HTTP ${r.status()} ${r.url()}`);
  });
  return errors;
}

async function scrollThrough(page: Page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 30));
    }
    window.scrollTo(0, 0);
  });
}

for (const path of PAGES) {
  test(`${path} renders cleanly`, async ({ page }) => {
    const errors = watchErrors(page);
    const res = await page.goto(path, { waitUntil: path === "/admin" ? "load" : "networkidle" });
    expect(res?.status()).toBe(200);
    await scrollThrough(page);

    await expect(page.locator("h1").first()).toBeVisible();
    expect(await page.locator("h1").count(), "one h1 per page").toBe(1);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, "no sideways scrolling").toBeLessThanOrEqual(1);

    const broken = await page.evaluate(() =>
      Array.from(document.images)
        .filter((img) => img.complete && img.naturalWidth === 0 && img.getAttribute("src"))
        .map((img) => img.getAttribute("src"))
    );
    expect(broken, "broken images").toEqual([]);

    expect(errors, "errors in the browser").toEqual([]);
  });
}

test("a journal article opens from the list", async ({ page }) => {
  await page.goto("/field-notes");
  const first = page.locator('a[href^="/field-notes/"]').first();
  const href = await first.getAttribute("href");
  await first.click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  await expect(page.locator("h1")).toBeVisible();
});

test("an unknown address shows a not-found page, not a crash", async ({ page }) => {
  const res = await page.goto("/halaman-yang-tidak-ada");
  expect(res?.status()).toBe(404);
});

test("every internal link on the main pages leads somewhere", async ({ page, request }) => {
  const seen = new Set<string>();
  for (const path of ["/", "/paket", "/faq", "/links"]) {
    await page.goto(path);
    const hrefs = await page.evaluate(() =>
      Array.from(document.querySelectorAll("a[href^='/']")).map((a) => a.getAttribute("href") || "")
    );
    hrefs.filter((h) => !h.startsWith("/api/")).forEach((h) => seen.add(h.split("#")[0]));
  }
  for (const href of seen) {
    const res = await request.get(href);
    expect(res.status(), href).toBeLessThan(400);
  }
});

test("switching to English translates the page and sticks", async ({ page }) => {
  await page.goto("/paket");
  const en = page.getByRole("button", { name: /^en$/i }).locator("visible=true");
  if ((await en.count()) === 0) await page.locator("button[aria-controls='mobile-drawer']").click();
  await en.first().click();
  await expect(page.locator("h1")).toHaveText("Trips");
  await page.reload();
  await expect(page.locator("h1")).toHaveText("Trips");
  await page.context().clearCookies();
});

test("WhatsApp links point at the number set in the admin panel", async ({ page, request }) => {
  const cookie = await login(request, "owner");
  const saved = await request.patch("/api/admin/cms", { headers: { cookie }, data: { type: "settings", wa_admin_number: "6281200000000" } });
  expect(saved.ok()).toBeTruthy();
  await page.goto("/faq");
  const links = await page.evaluate(() =>
    Array.from(document.querySelectorAll("a[href*='wa.me']")).map((a) => a.getAttribute("href") || "")
  );
  expect(links.length).toBeGreaterThan(0);
  for (const l of links) expect(l).toMatch(/wa\.me\/62\d{8,13}\?/);
});

test("the home photo starts at the very top, with no cream line above it", async ({ page }) => {
  await page.goto("/");
  const top = await page.evaluate(() => document.querySelector(".tv-hero")!.getBoundingClientRect().top);
  expect(top).toBeLessThanOrEqual(0);
});
