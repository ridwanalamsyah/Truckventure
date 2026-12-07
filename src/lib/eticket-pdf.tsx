import React from "react";
import { Document, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { formatIDR, getDict } from "./i18n";
import type { Booking, BookingAddonItem, Locale, Package, SiteSettings, Vehicle } from "./types";

const styles = StyleSheet.create({
  page: {
    backgroundColor: "#F8F6F1",
    color: "#161A18",
    padding: 36,
    fontFamily: "Helvetica",
    fontSize: 10,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    borderBottomWidth: 1.5,
    borderBottomColor: "#161A18",
    paddingBottom: 14,
    marginBottom: 18,
  },
  brandTitle: {
    fontFamily: "Times-Roman",
    fontSize: 22,
    letterSpacing: 1,
    color: "#161A18",
  },
  brandSub: {
    fontSize: 9,
    color: "#4E5B52",
    marginTop: 2,
    letterSpacing: 1.5,
  },
  codeBox: {
    alignItems: "flex-end",
  },
  codeLabel: {
    fontSize: 8,
    color: "#4E5B52",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  codeValue: {
    fontFamily: "Courier-Bold",
    fontSize: 14,
    color: "#C87A4B",
    marginTop: 2,
  },
  statusBadge: {
    marginTop: 4,
    backgroundColor: "#161A18",
    color: "#F8F6F1",
    paddingHorizontal: 8,
    paddingVertical: 3,
    fontSize: 8,
    letterSpacing: 0.8,
  },
  section: {
    marginBottom: 14,
    padding: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E4DFD3",
  },
  sectionTitle: {
    fontSize: 8,
    color: "#4E5B52",
    textTransform: "uppercase",
    letterSpacing: 1.2,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#E4DFD3",
    paddingBottom: 4,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 5,
  },
  label: {
    color: "#4A524D",
    fontSize: 9,
  },
  value: {
    color: "#161A18",
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
  },
  mono: {
    fontFamily: "Courier",
    fontSize: 9,
    color: "#161A18",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#161A18",
    paddingTop: 8,
    marginTop: 6,
  },
  totalLabel: {
    fontFamily: "Times-Bold",
    fontSize: 12,
    color: "#161A18",
  },
  totalValue: {
    fontFamily: "Courier-Bold",
    fontSize: 12,
    color: "#C87A4B",
  },
  footer: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#E4DFD3",
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: "#4E5B52",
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

function EticketDocument(data: EticketPdfData) {
  const { booking, pkg, vehicle, addons, crewName, settings, locale } = data;
  const t = getDict(locale);
  const title = locale === "en" ? pkg.title_en : pkg.title_id;
  const remaining = Math.max(0, booking.total_amount - booking.paid_amount);

  return (
    <Document title={`TRUCKVENTURE E-Ticket ${booking.booking_code}`}>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brandTitle}>TRUCKVENTURE</Text>
            <Text style={styles.brandSub}>OVERLAND BANDUNG · BEYOND THE PAVED.</Text>
            <Text style={{ fontSize: 8, color: "#4A524D", marginTop: 3 }}>
              {settings.meeting_point_coords} · INVOICE &amp; E-TICKET
            </Text>
          </View>
          <View style={styles.codeBox}>
            <Text style={styles.codeLabel}>{locale === "en" ? "Booking Code" : "Kode Booking"}</Text>
            <Text style={styles.codeValue}>{booking.booking_code}</Text>
            <Text style={styles.statusBadge}>{t.statusLabels[booking.status].toUpperCase()}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {locale === "en" ? "Expedition Details" : "Detail Ekspedisi"}
          </Text>
          <View style={styles.row}>
            <Text style={styles.label}>{locale === "en" ? "Package" : "Paket Trip"}</Text>
            <Text style={styles.value}>{title}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{locale === "en" ? "Departure Date" : "Tanggal Keberangkatan"}</Text>
            <Text style={styles.mono}>{booking.trip_date}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{locale === "en" ? "Private Vehicle" : "Armada Privat"}</Text>
            <Text style={styles.value}>
              {vehicle.name} ({vehicle.plate_number})
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{locale === "en" ? "Guests" : "Jumlah Peserta"}</Text>
            <Text style={styles.value}>{booking.pax_count} pax (Private 4x4)</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{locale === "en" ? "Driver / Guide" : "Driver / Guide"}</Text>
            <Text style={styles.value}>{crewName || t.checkBooking.notAssignedYet}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Meeting Point</Text>
            <Text style={styles.value}>{settings.meeting_point_name}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {locale === "en" ? "Guest & Safety Info" : "Data Tamu & Keselamatan"}
          </Text>
          <View style={styles.row}>
            <Text style={styles.label}>{locale === "en" ? "Lead Guest" : "Nama Pemesan"}</Text>
            <Text style={styles.value}>{booking.customer_name}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>WhatsApp</Text>
            <Text style={styles.mono}>{booking.customer_phone}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{locale === "en" ? "Emergency Contact" : "Kontak Darurat"}</Text>
            <Text style={styles.value}>{booking.emergency_contact}</Text>
          </View>
          {booking.dietary_notes ? (
            <View style={styles.row}>
              <Text style={styles.label}>{locale === "en" ? "Dietary Notes" : "Catatan Makanan"}</Text>
              <Text style={styles.value}>{booking.dietary_notes}</Text>
            </View>
          ) : null}
          <View style={styles.row}>
            <Text style={styles.label}>Digital Waiver</Text>
            <Text style={styles.mono}>
              Signed ({booking.waiver_signed_at.slice(0, 10)})
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {locale === "en" ? "Invoice Summary" : "Ringkasan Invoice"}
          </Text>
          <View style={styles.row}>
            <Text style={styles.label}>{title}</Text>
            <Text style={styles.mono}>{formatIDR(booking.subtotal - addons.reduce((s, a) => s + a.price_snapshot * a.qty, 0))}</Text>
          </View>
          {addons.map((item) => (
            <View style={styles.row} key={item.id}>
              <Text style={styles.label}>
                + {locale === "en" ? item.addon_name_en : item.addon_name_id} (x{item.qty})
              </Text>
              <Text style={styles.mono}>{formatIDR(item.price_snapshot * item.qty)}</Text>
            </View>
          ))}
          {booking.discount_amount > 0 ? (
            <View style={styles.row}>
              <Text style={styles.label}>
                {locale === "en" ? "Promo Discount" : "Diskon Promo"} ({booking.promo_code})
              </Text>
              <Text style={styles.mono}>-{formatIDR(booking.discount_amount)}</Text>
            </View>
          ) : null}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>{locale === "en" ? "Total Amount" : "Total Biaya"}</Text>
            <Text style={styles.totalValue}>{formatIDR(booking.total_amount)}</Text>
          </View>
          <View style={{ ...styles.row, marginTop: 6 }}>
            <Text style={styles.label}>{locale === "en" ? "Paid Verified" : "Sudah Dibayar"}</Text>
            <Text style={styles.mono}>{formatIDR(booking.paid_amount)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{locale === "en" ? "Remaining Balance" : "Sisa Pelunasan"}</Text>
            <Text style={styles.mono}>{formatIDR(remaining)}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {locale === "en" ? "Guest Packing Checklist" : "Checklist Bawaan Tamu"}
          </Text>
          {t.faq.checklist.map((item, i) => (
            <Text key={i} style={{ fontSize: 9, color: "#161A18", marginBottom: 3 }}>
              [ ] {item}
            </Text>
          ))}
        </View>

        <View style={styles.footer}>
          <Text>TRUCKVENTURE · Overland Bandung · WA +{settings.wa_admin_number}</Text>
          <Text>
            {settings.bank_name} {settings.bank_account_number}
          </Text>
        </View>
      </Page>
    </Document>
  );
}

export async function renderEticketPdfBuffer(data: EticketPdfData): Promise<Buffer> {
  return renderToBuffer(EticketDocument(data));
}
