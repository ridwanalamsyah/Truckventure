import { expect, test } from "@playwright/test";

/**
 * Responsive + visual regression.
 * - Every page at small phone, tablet and laptop widths: nothing sticks out sideways,
 *   tap targets are big enough, text never drops below 12px.
 * - Above-the-fold screenshots are compared with the saved baseline, so a layout that
 *   shifts by accident fails the run. After an intended design change, refresh with:
 *   npx playwright test --project=visual --update-snapshots
 */

const PAGES = ["/", "/paket", "/armada", "/faq", "/booking", "/cek-booking", "/corporate", "/voucher", "/field-notes", "/syarat-ketentuan", "/review", "/links", "/admin"];
const WIDTHS = [
  { name: "phone-360", width: 360, height: 740 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "laptop-1024", width: 1024, height: 768 },
];

for (const vp of WIDTHS) {
  test.describe(vp.name, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const path of PAGES) {
      test(`${path} fits ${vp.width}px`, async ({ page }) => {
        await page.goto(path, { waitUntil: "load" });
        const report = await page.evaluate(() => {
          const out: string[] = [];
          const w = document.documentElement.clientWidth;
          if (document.documentElement.scrollWidth > w + 1) out.push(`page is ${document.documentElement.scrollWidth}px wide`);
          for (const el of Array.from(document.querySelectorAll<HTMLElement>("body *"))) {
            const s = getComputedStyle(el);
            if (s.display === "none" || s.visibility === "hidden" || el.closest("[aria-hidden=true], .sr-only, [inert]")) continue;
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;
            // Something poking out of the right edge (scroll rails are allowed to)
            if (r.right > w + 1 && !el.closest(".tv-rail, [class*=overflow-x], table")) out.push(`sticks out: ${el.tagName}.${String(el.className).slice(0, 50)}`);
            const own = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent!.trim());
            if (own && parseFloat(s.fontSize) < 12) out.push(`tiny text ${s.fontSize}: "${el.textContent!.trim().slice(0, 30)}"`);
            if ((el.tagName === "A" || el.tagName === "BUTTON") && el.closest("main, header, nav") && !el.closest("p, li p, .tv-prose")) {
              if (r.height < 24 || r.width < 24) out.push(`small tap target ${Math.round(r.width)}x${Math.round(r.height)}: "${el.textContent!.trim().slice(0, 30) || el.getAttribute("aria-label")}"`);
            }
          }
          return Array.from(new Set(out)).slice(0, 15);
        });
        expect(report, report.join("\n")).toEqual([]);
      });
    }
  });
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1360, height: 900 },
]) {
  test.describe(`look ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });
    for (const path of ["/", "/paket", "/armada", "/faq", "/booking", "/cek-booking", "/links"]) {
      test(`${path} looks the same as before (${vp.name})`, async ({ page }) => {
        await page.goto(path, { waitUntil: "networkidle" });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(900);
        const name = `${vp.name}${path === "/" ? "-home" : path.replace(/\//g, "-")}.png`;
        await expect(page).toHaveScreenshot(name, {
          animations: "disabled",
          // Fonts anti-alias a little differently per machine (≈4% on text-heavy phone pages);
          // a real layout shift moves far more than this
          maxDiffPixelRatio: 0.05,
          // Today's date and live availability change daily, so they are masked
          mask: [page.locator("[role=grid]"), page.locator("time")],
        });
      });
    }
  });
}
