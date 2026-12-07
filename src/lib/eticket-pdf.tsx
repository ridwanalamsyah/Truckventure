import fs from "node:fs";
import path from "node:path";
import React from "react";
import { Document, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { formatIDR, formatTripDate, getDict, localizeDuration } from "./i18n";
import type { Booking, BookingAddonItem, Locale, Package, SiteSettings, Vehicle } from "./types";

const C = {
  canvas: "#F8F6F1",
  surface: "#FFFFFF",
  warm: "#F2EFE8",
  ink: "#161A18",
  muted: "#5A625D",
  faint: "#8A908B",
  terracotta: "#C87A4B",
  border: "#E6E1D6",
  borderStrong: "#D2CBBC",
};

const styles = StyleSheet.create({
  page: {
    backgroundColor: C.canvas,
    color: C.ink,
    paddingTop: 44,
    paddingBottom: 56,
    paddingHorizontal: 48,
    fontFamily: "Helvetica",
    fontSize: 9.5,
    lineHeight: 1.45,
  },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  brandRow: { flexDirection: "row", alignItems: "center" },
  logo: { width: 30, height: 28, marginRight: 9 },
  brandName: { fontFamily: "Helvetica-Bold", fontSize: 10.5, letterSpacing: 1.6 },
  brandSub: { fontSize: 6.8, letterSpacing: 2, color: C.terracotta, marginTop: 2 },
  docType: { fontSize: 8, color: C.muted, textAlign: "right" },
  code: { fontFamily: "Helvetica-Bold", fontSize: 15, textAlign: "right", marginTop: 3, letterSpacing: 0.4 },
  status: {
    marginTop: 6,
    alignSelf: "flex-end",
    borderWidth: 0.75,
    borderColor: C.ink,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusText: { fontSize: 7.5, color: C.ink, lineHeight: 1 },
  hero: { marginTop: 34, paddingBottom: 18, borderBottomWidth: 0.75, borderBottomColor: C.ink },
  eyebrow: { fontSize: 8, color: C.muted },
  title: { fontFamily: "Helvetica", fontSize: 24, letterSpacing: -0.6, marginTop: 6, lineHeight: 1.1 },
  heroSub: { fontSize: 10, color: C.muted, marginTop: 6 },
  grid: { flexDirection: "row", flexWrap: "wrap", marginTop: 6 },
  cell: { width: "33.33%", paddingTop: 14, paddingRight: 12 },
  cellLabel: { fontSize: 7.5, color: C.muted },
  cellValue: { fontSize: 10, marginTop: 3 },
  perf: {
    marginTop: 24,
    marginBottom: 22,
    borderTopWidth: 0.75,
    borderTopColor: C.borderStrong,
    borderStyle: "dashed",
  },
  sectionTitle: { fontFamily: "Helvetica-Bold", fontSize: 9, marginBottom: 6 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
    borderTopWidth: 0.5,
    borderTopColor: C.border,
  },
  rowFirst: { borderTopWidth: 0 },
  label: { color: C.muted, fontSize: 9.5 },
  value: { fontSize: 9.5, textAlign: "right" },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 8,
    marginTop: 2,
    borderTopWidth: 0.75,
    borderTopColor: C.ink,
  },
  totalLabel: { fontFamily: "Helvetica-Bold", fontSize: 11 },
  totalValue: { fontFamily: "Helvetica-Bold", fontSize: 11 },
  cols: { flexDirection: "row", marginTop: 26 },
  colLeft: { width: "58%", paddingRight: 24 },
  colRight: { width: "42%" },
  balanceBox: { backgroundColor: C.warm, borderRadius: 6, padding: 12 },
  check: { flexDirection: "row", marginBottom: 5 },
  checkBox: {
    width: 7,
    height: 7,
    borderWidth: 0.75,
    borderColor: C.borderStrong,
    borderRadius: 1.5,
    marginRight: 7,
    marginTop: 2.5,
  },
  footer: {
    position: "absolute",
    left: 48,
    right: 48,
    bottom: 28,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 7.5,
    color: C.faint,
    borderTopWidth: 0.5,
    borderTopColor: C.border,
    paddingTop: 8,
  },
});

export interface EticketPdfData {
  booking: Booking;
  pkg: Package;
  vehicle: Vehicle;
  addons: BookingAddonItem[];
  crewName: string | null;
  settings: SiteSettings;
  locale: Locale;
}

function logoPath(): string | null {
  try {
    const p = path.join(process.cwd(), "public", "brand", "logo_e_mark.png");
    return fs.existsSync(p) ? p : null;
  } catch {
    return null;
  }
}

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.cell}>
      <Text style={styles.cellLabel}>{label}</Text>
      <Text style={styles.cellValue}>{value}</Text>
    </View>
  );
}

function Row({ label, value, first }: { label: string; value: string; first?: boolean }) {
  return (
    <View style={first ? [styles.row, styles.rowFirst] : styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

function EticketDocument(data: EticketPdfData) {
  const { booking, pkg, vehicle, addons, crewName, settings, locale } = data;
  const t = getDict(locale);
  const en = locale === "en";
  const title = en ? pkg.title_en : pkg.title_id;
  const remaining = Math.max(0, booking.total_amount - booking.paid_amount);
  const addonsSum = addons.reduce((s, a) => s + a.price_snapshot * a.qty, 0);
  const logo = logoPath();

  return (
    <Document title={`TRUCKVENTURE ${booking.booking_code}`} author="Truckventure Overland Bandung">
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.brandRow}>
            {logo ? <Image src={logo} style={styles.logo} /> : null}
            <View>
              <Text style={styles.brandName}>TRUCKVENTURE</Text>
              <Text style={styles.brandSub}>OVERLAND · BANDUNG</Text>
            </View>
          </View>
          <View>
            <Text style={styles.docType}>Invoice & E-Ticket</Text>
            <Text style={styles.code}>{booking.booking_code}</Text>
            <View style={styles.status}>
              <Text style={styles.statusText}>{t.statusLabels[booking.status]}</Text>
            </View>
          </View>
        </View>

        <View style={styles.hero}>
          <Text style={styles.eyebrow}>{en ? "Private 4x4 expedition" : "Ekspedisi privat 4x4"}</Text>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.heroSub}>
            {formatTripDate(booking.trip_date, locale)} · {localizeDuration(pkg.duration_label, locale)}
          </Text>
        </View>

        <View style={styles.grid}>
          <Cell label={en ? "Lead guest" : "Pemesan"} value={booking.customer_name} />
          <Cell
            label={en ? "Guests" : "Peserta"}
            value={
              (booking.participants?.length ?? 0) > 1
                ? `${booking.pax_count} ${en ? "guests" : "orang"}: ${booking.participants!.map((p) => p.name).join(", ")}`
                : `${booking.pax_count} ${en ? "guests" : "orang"}`
            }
          />
          <Cell label={en ? "Vehicle" : "Unit"} value={`${vehicle.name} · ${vehicle.plate_number}`} />
          <Cell label="Driver / Guide" value={crewName || t.checkBooking.notAssignedYet} />
          <Cell label="Meeting point" value={settings.meeting_point_name} />
          <Cell label={en ? "Coordinates" : "Koordinat"} value={settings.meeting_point_coords} />
          <Cell label="WhatsApp" value={booking.customer_phone} />
          <Cell label={en ? "Emergency contact" : "Kontak darurat"} value={booking.emergency_contact} />
          <Cell
            label="Digital waiver"
            value={`${en ? "Signed" : "Ditandatangani"} ${booking.waiver_signed_at.slice(0, 10)}`}
          />
          {booking.dietary_notes ? (
            <Cell label={en ? "Dietary notes" : "Catatan makanan"} value={booking.dietary_notes} />
          ) : null}
        </View>

        <View style={styles.perf} />

        <View>
          <Text style={styles.sectionTitle}>{en ? "Invoice" : "Rincian biaya"}</Text>
          <Row first label={`${title} · ${booking.pax_count} ${en ? "guests" : "orang"}`} value={formatIDR(booking.subtotal - addonsSum)} />
          {addons.map((item) => (
            <Row
              key={item.id}
              label={`${en ? item.addon_name_en : item.addon_name_id} × ${item.qty}`}
              value={formatIDR(item.price_snapshot * item.qty)}
            />
          ))}
          {booking.discount_amount > 0 ? (
            <Row
              label={`${en ? "Promo discount" : "Diskon promo"}${booking.promo_code ? ` (${booking.promo_code})` : ""}`}
              value={`−${formatIDR(booking.discount_amount)}`}
            />
          ) : null}
          {booking.voucher_discount ? (
            <Row
              label={`Gift voucher${booking.voucher_code ? ` (${booking.voucher_code})` : ""}`}
              value={`−${formatIDR(booking.voucher_discount)}`}
            />
          ) : null}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>{formatIDR(booking.total_amount)}</Text>
          </View>
        </View>

        <View style={styles.cols}>
          <View style={styles.colLeft}>
            <Text style={styles.sectionTitle}>{t.faq.checklistTitle}</Text>
            {t.faq.checklist.map((item, i) => (
              <View key={i} style={styles.check}>
                <View style={styles.checkBox} />
                <Text style={{ fontSize: 9, color: C.muted, flex: 1 }}>{item}</Text>
              </View>
            ))}
          </View>
          <View style={styles.colRight}>
            <View style={styles.balanceBox}>
              <Row first label={en ? "Verified paid" : "Sudah dibayar"} value={formatIDR(booking.paid_amount)} />
              <Row label={en ? "Balance due" : "Sisa pelunasan"} value={formatIDR(remaining)} />
              <Text style={{ fontSize: 7.5, color: C.muted, marginTop: 6 }}>
                {settings.bank_name} {settings.bank_account_number} · {settings.bank_account_holder}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.footer} fixed>
          <Text>Truckventure Overland Bandung · Beyond the Paved.</Text>
          <Text>WA +{settings.wa_admin_number}</Text>
        </View>
      </Page>
    </Document>
  );
}

function escapePdfText(s: string): string {
  return s
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function buildFallbackPdfBuffer(data: EticketPdfData): Buffer {
  const { booking, pkg, vehicle, crewName, settings, locale } = data;
  const title = locale === "en" ? pkg.title_en : pkg.title_id;
  const remaining = Math.max(0, booking.total_amount - booking.paid_amount);

  const lines = [
    "TRUCKVENTURE - OVERLAND BANDUNG (Beyond the Paved.)",
    `INVOICE & E-TICKET  |  ${booking.booking_code}  |  STATUS: ${booking.status.toUpperCase()}`,
    "------------------------------------------------------------------------",
    `Package          : ${title}`,
    `Departure Date   : ${booking.trip_date}`,
    `Private Vehicle  : ${vehicle.name} (${vehicle.plate_number})`,
    `Guests           : ${booking.pax_count} pax (Private 4x4)`,
    `Driver / Guide   : ${crewName || "Confirmed on D-1 via WhatsApp"}`,
    `Meeting Point    : ${settings.meeting_point_name}`,
    "------------------------------------------------------------------------",
    `Lead Guest       : ${booking.customer_name}`,
    `WhatsApp         : ${booking.customer_phone}`,
    `Emergency Contact: ${booking.emergency_contact}`,
    `Digital Waiver   : Signed (${booking.waiver_signed_at.slice(0, 10)})`,
    "------------------------------------------------------------------------",
    `Total Amount     : ${formatIDR(booking.total_amount)}`,
    `Paid Verified    : ${formatIDR(booking.paid_amount)}`,
    `Remaining Balance: ${formatIDR(remaining)}`,
    "------------------------------------------------------------------------",
    `Bank Transfer    : ${settings.bank_name} ${settings.bank_account_number} (${settings.bank_account_holder})`,
    `Admin WhatsApp   : +${settings.wa_admin_number}`,
  ];

  const streamOps = [
    "BT",
    "/F1 11 Tf",
    "48 770 Td",
    "18 TL",
    ...lines.map((line, i) => `${i === 0 ? "" : "T* "}(${escapePdfText(line)}) Tj`),
    "ET",
  ].join("\n");

  const objects: string[] = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj",
    "4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Courier >> endobj",
    `5 0 obj << /Length ${Buffer.byteLength(streamOps, "utf-8")} >> stream\n${streamOps}\nendstream endobj`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf-8"));
    pdf += `${obj}\n`;
  }
  const xrefPos = Buffer.byteLength(pdf, "utf-8");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return Buffer.from(pdf, "utf-8");
}

export async function renderEticketPdfBuffer(data: EticketPdfData): Promise<Buffer> {
  try {
    return await renderToBuffer(EticketDocument(data));
  } catch {
    return buildFallbackPdfBuffer(data);
  }
}
