import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage, type RGB } from "pdf-lib";
import { formatIDR, formatTripDate, getDict, localizeDuration } from "./i18n";
import { formatWa } from "./phone";
import { JAKARTA_REGULAR, JAKARTA_SEMIBOLD, LOGO_MARK } from "./pdf-assets";
import type { Booking, BookingAddonItem, Locale, Package, SiteSettings, Vehicle } from "./types";

/**
 * Invoice & e-ticket, one A4 page. Drawn with pdf-lib because it is plain JavaScript:
 * Cloudflare Workers has no disk for font files and refuses WebAssembly built at runtime.
 */

const hex = (h: string): RGB =>
  rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);

const C = {
  canvas: hex("#F8F6F1"),
  warm: hex("#F2EFE8"),
  ink: hex("#161A18"),
  muted: hex("#5A625D"),
  faint: hex("#6B716C"),
  terracotta: hex("#C87A4B"),
  border: hex("#E6E1D6"),
  borderStrong: hex("#D2CBBC"),
};

const W = 595.28;
const H = 841.89;
const M = 48;
const INNER = W - M * 2;

export interface EticketPdfData {
  booking: Booking;
  pkg: Package;
  vehicle: Vehicle;
  addons: BookingAddonItem[];
  crewName: string | null;
  settings: SiteSettings;
  locale: Locale;
}

interface TextOpts {
  size?: number;
  font?: PDFFont;
  color?: RGB;
  align?: "left" | "right";
  tracking?: number;
}

/** Splits text into lines that fit `width`; a single overlong word is cut by character. */
function wrap(text: string, font: PDFFont, size: number, width: number, maxLines = 6): string[] {
  const fits = (s: string) => font.widthOfTextAtSize(s, size) <= width;
  const lines: string[] = [];
  let line = "";
  for (const word of text.replace(/\s+/g, " ").trim().split(" ")) {
    const joined = line ? `${line} ${word}` : word;
    if (fits(joined)) {
      line = joined;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const ch of word) {
      if (fits(line + ch)) line += ch;
      else {
        lines.push(line);
        line = ch;
      }
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, -1)}…`;
  }
  return lines;
}

/** Draws with y measured from the top of the page, to the text baseline. */
class Sheet {
  constructor(
    private page: PDFPage,
    private regular: PDFFont,
    readonly bold: PDFFont
  ) {}

  text(value: string, x: number, y: number, { size = 9.5, font = this.regular, color = C.ink, align = "left", tracking = 0 }: TextOpts = {}) {
    if (tracking) {
      let cx = x;
      for (const ch of value) {
        this.page.drawText(ch, { x: cx, y: H - y, size, font, color });
        cx += font.widthOfTextAtSize(ch, size) + tracking;
      }
      return;
    }
    const left = align === "right" ? x - font.widthOfTextAtSize(value, size) : x;
    this.page.drawText(value, { x: left, y: H - y, size, font, color });
  }

  /** Returns the y of the line after the paragraph. */
  paragraph(value: string, x: number, y: number, width: number, lineHeight: number, opts: TextOpts & { maxLines?: number } = {}): number {
    const { size = 9.5, font = this.regular, maxLines } = opts;
    for (const line of wrap(value, font, size, width, maxLines)) {
      this.text(line, x, y, opts);
      y += lineHeight;
    }
    return y;
  }

  width(value: string, size: number, font = this.regular) {
    return font.widthOfTextAtSize(value, size);
  }

  rule(y: number, x1 = M, x2 = W - M, color = C.border, thickness = 0.5, dash?: number[]) {
    this.page.drawLine({ start: { x: x1, y: H - y }, end: { x: x2, y: H - y }, thickness, color, dashArray: dash });
  }

  /** Rounded rectangle; x, y is the top-left corner. */
  box(x: number, y: number, w: number, h: number, r: number, style: { fill?: RGB; stroke?: RGB; thickness?: number }) {
    const d = `M${r},0 H${w - r} Q${w},0 ${w},${r} V${h - r} Q${w},${h} ${w - r},${h} H${r} Q0,${h} 0,${h - r} V${r} Q0,0 ${r},0 Z`;
    this.page.drawSvgPath(d, { x, y: H - y, color: style.fill, borderColor: style.stroke, borderWidth: style.stroke ? style.thickness ?? 0.75 : 0 });
  }
}

export async function renderEticketPdfBuffer(data: EticketPdfData): Promise<Buffer> {
  const { booking, pkg, vehicle, addons, crewName, settings, locale } = data;
  const t = getDict(locale);
  const en = locale === "en";
  const title = en ? pkg.title_en : pkg.title_id;
  const guests = `${booking.pax_count} ${en ? "guests" : "orang"}`;
  const remaining = Math.max(0, booking.total_amount - booking.paid_amount);
  const addonsSum = addons.reduce((s, a) => s + a.price_snapshot * a.qty, 0);

  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle(`TRUCKVENTURE ${booking.booking_code}`);
  doc.setAuthor("Truckventure Overland Bandung");
  const regular = await doc.embedFont(JAKARTA_REGULAR, { subset: true });
  const bold = await doc.embedFont(JAKARTA_SEMIBOLD, { subset: true });
  const logo = await doc.embedPng(LOGO_MARK);
  const page = doc.addPage([W, H]);
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: C.canvas });
  const s = new Sheet(page, regular, bold);

  // Header
  page.drawImage(logo, { x: M, y: H - 72, width: 30, height: (30 * logo.height) / logo.width });
  s.text("TRUCKVENTURE", M + 39, 54, { size: 10.5, font: bold, tracking: 1.4 });
  s.text("OVERLAND · BANDUNG", M + 39, 66, { size: 6.8, color: C.terracotta, tracking: 1.6 });
  s.text("Invoice & E-Ticket", W - M, 51, { size: 8, color: C.muted, align: "right" });
  s.text(booking.booking_code, W - M, 70, { size: 15, font: bold, align: "right" });
  const status = t.statusLabels[booking.status];
  const pill = s.width(status, 7.5) + 16;
  s.box(W - M - pill, 78, pill, 15, 7.5, { stroke: C.ink });
  s.text(status, W - M - 8, 88.2, { size: 7.5, align: "right" });

  // Trip
  s.text(en ? "Your trip" : "Trip Anda", M, 134, { size: 8, color: C.muted });
  let y = s.paragraph(title, M, 163, INNER, 28, { size: 24, maxLines: 2 }) - 28 + 20;
  s.text(`${formatTripDate(booking.trip_date, locale)} · ${localizeDuration(pkg.duration_label, locale)}`, M, y, { size: 10, color: C.muted });
  y += 20;
  s.rule(y, M, W - M, C.ink, 0.75);

  // Details, three per row
  const names = (booking.participants ?? []).map((p) => p.name);
  const cells: [string, string][] = [
    [en ? "Lead guest" : "Pemesan", booking.customer_name],
    [en ? "Guests" : "Peserta", names.length > 1 ? `${guests}: ${names.join(", ")}` : guests],
    [en ? "Vehicle" : "Mobil", [vehicle.name, vehicle.plate_number].filter(Boolean).join(" · ")],
    ["Driver", crewName || t.checkBooking.notAssignedYet],
    [en ? "Meeting point" : "Titik kumpul", settings.meeting_point_name],
    ["WhatsApp", formatWa(booking.customer_phone)],
    [en ? "Emergency contact" : "Kontak darurat", booking.emergency_contact],
    [en ? "Safety waiver" : "Persetujuan keselamatan", `${en ? "Signed" : "Ditandatangani"} ${formatTripDate(booking.waiver_signed_at.slice(0, 10), locale, { short: true })}`],
  ];
  if (booking.dietary_notes) cells.push([en ? "Notes" : "Catatan", booking.dietary_notes]);
  const col = INNER / 3;
  y += 26;
  for (let i = 0; i < cells.length; i += 3) {
    let end = y;
    cells.slice(i, i + 3).forEach(([label, value], k) => {
      const x = M + k * col;
      s.text(label, x, y, { size: 7.5, color: C.muted });
      end = Math.max(end, s.paragraph(value || "-", x, y + 15, col - 14, 13, { size: 10, maxLines: 3 }));
    });
    y = end + 13;
  }

  y += 4;
  s.rule(y, M, W - M, C.borderStrong, 0.75, [3, 3]);
  y += 28;

  // Price breakdown
  s.text(en ? "Price details" : "Rincian biaya", M, y, { size: 9, font: bold });
  y += 8;
  const rows: [string, string][] = [
    [`${title} · ${guests}`, formatIDR(booking.subtotal - addonsSum)],
    ...addons.map((a): [string, string] => [`${en ? a.addon_name_en : a.addon_name_id} × ${a.qty}`, formatIDR(a.price_snapshot * a.qty)]),
  ];
  if (booking.discount_amount > 0) {
    rows.push([`${en ? "Promo discount" : "Diskon promo"}${booking.promo_code ? ` (${booking.promo_code})` : ""}`, `-${formatIDR(booking.discount_amount)}`]);
  }
  if (booking.voucher_discount) {
    rows.push([`Gift voucher${booking.voucher_code ? ` (${booking.voucher_code})` : ""}`, `-${formatIDR(booking.voucher_discount)}`]);
  }
  rows.forEach(([label, value], i) => {
    if (i > 0) s.rule(y);
    s.text(label, M, y + 15, { color: C.muted });
    s.text(value, W - M, y + 15, { align: "right" });
    y += 24;
  });
  s.rule(y, M, W - M, C.ink, 0.75);
  s.text("Total", M, y + 19, { size: 11, font: bold });
  s.text(formatIDR(booking.total_amount), W - M, y + 19, { size: 11, font: bold, align: "right" });
  y += 50;

  // Packing list and balance, side by side
  s.text(t.faq.checklistTitle, M, y, { size: 9, font: bold });
  let ly = y + 18;
  for (const item of t.faq.checklist) {
    s.box(M, ly - 7, 7, 7, 1.5, { stroke: C.borderStrong });
    ly = s.paragraph(item, M + 14, ly, INNER * 0.55 - 14, 13, { size: 9, color: C.muted }) + 5;
  }

  const bx = M + INNER * 0.6;
  const bw = INNER * 0.4;
  const account = remaining > 0 && settings.bank_account_number
    ? wrap(`${settings.bank_name} ${settings.bank_account_number} · ${settings.bank_account_holder}`, regular, 7.5, bw - 24, 3)
    : [];
  s.box(bx, y - 10, bw, 66 + account.length * 11, 6, { fill: C.warm });
  s.text(en ? "Received" : "Sudah diterima", bx + 12, y + 8, { color: C.muted });
  s.text(formatIDR(booking.paid_amount), bx + bw - 12, y + 8, { align: "right" });
  s.rule(y + 17, bx + 12, bx + bw - 12);
  s.text(en ? "Balance due" : "Sisa pelunasan", bx + 12, y + 32, { color: C.muted });
  s.text(formatIDR(remaining), bx + bw - 12, y + 32, { align: "right" });
  account.forEach((line, i) => s.text(line, bx + 12, y + 50 + i * 11, { size: 7.5, color: C.muted }));

  // Footer
  s.rule(H - 42);
  s.text("Truckventure Overland Bandung", M, H - 28, { size: 7.5, color: C.faint });
  if (settings.wa_admin_number) s.text(`WhatsApp ${formatWa(settings.wa_admin_number)}`, W - M, H - 28, { size: 7.5, color: C.faint, align: "right" });

  return Buffer.from(await doc.save());
}
