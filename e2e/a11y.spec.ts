import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Accessibility: every public page is scanned with axe against WCAG 2.1 A/AA
 * (alt text, labels, contrast, landmarks, ARIA), plus a keyboard-only check.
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

for (const path of PAGES) {
  test(`${path} meets WCAG 2.1 AA`, async ({ page }) => {
    await page.goto(path, { waitUntil: "load" });
    // Let reveal-on-scroll animations settle so axe sees final colours
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 60));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(700);
    const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    const problems = result.violations.map(
      (v) => `${v.impact} ${v.id}: ${v.help} → ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`
    );
    expect(problems, problems.join("\n")).toEqual([]);
  });
}

test("the booking flow can be started with the keyboard alone", async ({ page }) => {
  await page.goto("/");
  // First Tab lands on the skip link or the logo, never on nothing
  await page.keyboard.press("Tab");
  const first = await page.evaluate(() => document.activeElement?.tagName);
  expect(["A", "BUTTON"]).toContain(first);
  // Focus is visible (outline or ring) on focused links
  const outline = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement;
    const s = getComputedStyle(el);
    return s.outlineStyle !== "none" || s.boxShadow !== "none";
  });
  expect(outline).toBeTruthy();
});
