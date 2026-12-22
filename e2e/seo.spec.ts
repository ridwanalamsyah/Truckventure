import { expect, test } from "@playwright/test";

/**
 * SEO and link health: every public page has its own title and description, a canonical
 * URL and a share preview (WhatsApp / Instagram), private pages are kept out of search,
 * and no link on the site is dead.
 */

const PUBLIC = ["/", "/paket", "/armada", "/faq", "/booking", "/cek-booking", "/corporate", "/voucher", "/field-notes", "/syarat-ketentuan", "/review", "/links"];

type Meta = { title: string; description: string; canonical: string; ogImage: string; ogTitle: string; robots: string; lang: string };

async function meta(page: import("@playwright/test").Page, path: string): Promise<Meta> {
  await page.goto(path);
  return page.evaluate(() => {
    const m = (sel: string, attr = "content") => document.querySelector(sel)?.getAttribute(attr) || "";
    return {
      title: document.title,
      description: m("meta[name=description]"),
      canonical: m("link[rel=canonical]", "href"),
      ogImage: m("meta[property='og:image']"),
      ogTitle: m("meta[property='og:title']"),
      robots: m("meta[name=robots]"),
      lang: document.documentElement.lang,
    };
  });
}

test("every public page has its own title, description, canonical and share image", async ({ page, request }) => {
  const titles = new Map<string, string>();
  const problems: string[] = [];
  for (const path of PUBLIC) {
    const m = await meta(page, path);
    if (m.title.length < 10 || m.title.length > 70) problems.push(`${path}: title length ${m.title.length} "${m.title}"`);
    if (m.description.length < 50 || m.description.length > 170) problems.push(`${path}: description length ${m.description.length}`);
    if (!m.canonical) problems.push(`${path}: no canonical`);
    if (!m.ogImage) problems.push(`${path}: no og:image`);
    if (!m.ogTitle) problems.push(`${path}: no og:title`);
    if (/noindex/.test(m.robots)) problems.push(`${path}: is noindex`);
    if (!m.lang) problems.push(`${path}: no <html lang>`);
    if (titles.has(m.title)) problems.push(`${path}: same title as ${titles.get(m.title)}`);
    titles.set(m.title, path);
    if (m.ogImage) {
      const img = await request.get(new URL(m.ogImage, "http://localhost").pathname);
      if (img.status() !== 200) problems.push(`${path}: og:image ${m.ogImage} → ${img.status()}`);
    }
  }
  expect(problems, problems.join("\n")).toEqual([]);
});

test("private pages stay out of search results", async ({ page, request }) => {
  for (const path of ["/admin", "/peserta/abc"]) {
    const m = await meta(page, path);
    expect(m.robots, path).toMatch(/noindex/);
  }
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toMatch(/Disallow: \/admin/);
  expect(robots).toMatch(/Disallow: \/api\//);
  expect(robots).toMatch(/Sitemap: /);
});

test("the sitemap lists every public page and each one answers", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  for (const p of ["/", "/paket", "/armada", "/faq", "/booking", "/field-notes"]) expect(urls, p).toContain(p);
  expect(urls.some((u) => u.startsWith("/admin"))).toBeFalsy();
  for (const u of urls) expect((await request.get(u)).status(), u).toBe(200);
});

test("the home page tells search engines it is a local tour business", async ({ page }) => {
  await page.goto("/");
  const ld = await page.locator("script[type='application/ld+json']").allTextContents();
  expect(ld.length).toBeGreaterThan(0);
  const types = ld.map((t) => JSON.stringify(JSON.parse(t)));
  expect(types.join(" ")).toMatch(/TravelAgency|LocalBusiness|TouristTrip/);
});

test("no dead links anywhere on the site, internal or external", async ({ page, request }) => {
  const internal = new Set<string>();
  const external = new Set<string>();
  for (const path of PUBLIC) {
    await page.goto(path);
    const hrefs = await page.evaluate(() => Array.from(document.querySelectorAll("a[href]")).map((a) => (a as HTMLAnchorElement).href));
    for (const h of hrefs) {
      const u = new URL(h);
      if (u.protocol === "mailto:" || u.protocol === "tel:") continue;
      if (u.hostname === "localhost") {
        if (!u.pathname.startsWith("/api/")) internal.add(u.pathname);
      } else if (u.protocol.startsWith("http")) external.add(`${u.origin}${u.pathname}`);
    }
  }
  const dead: string[] = [];
  for (const p of internal) {
    const s = (await request.get(p)).status();
    if (s >= 400) dead.push(`${p} → ${s}`);
  }
  // External sites: only flag a clear "not found"; offline networks or bot walls are not dead links
  for (const u of external) {
    if (/wa\.me|api\.whatsapp/.test(u)) continue;
    const res = await request.get(u, { timeout: 8000, maxRedirects: 5 }).catch(() => null);
    if (res && (res.status() === 404 || res.status() === 410)) dead.push(`${u} → ${res.status()}`);
  }
  expect(dead, dead.join("\n")).toEqual([]);
});
