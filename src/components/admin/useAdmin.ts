"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  AuditLog,
  Booking,
  CorporateInquiry,
  FieldNote,
  GiftVoucher,
  Package,
  Payment,
  Promo,
  ReferralPartner,
  Review,
  SiteSettings,
  TripChecklist,
  TripExpense,
  UserRole,
  Vehicle,
  VehicleBlock,
  WaitlistLead,
} from "@/lib/types";

export interface AdminUser {
  id: string;
  role: UserRole;
  full_name: string;
  /** Still on the seed's default PIN */
  needs_pin_change?: boolean;
}

export interface OverviewData {
  user: AdminUser;
  bookings: Booking[];
  payments?: Payment[];
  packages: Package[];
  vehicles: Vehicle[];
  vehicle_blocks?: VehicleBlock[];
  checklists: TripChecklist[];
  promos?: Promo[];
  waitlist_leads?: WaitlistLead[];
  corporate_inquiries?: CorporateInquiry[];
  crew_members?: { id: string; full_name: string; role: string; email?: string; needs_pin_change?: boolean }[];
  settings?: SiteSettings | null;
  meeting_point?: { name: string; maps_url: string };
  calendar_feed_url?: string;
  referral_partners?: (ReferralPartner & { bookings_count: number; total_commission: number })[];
  gift_vouchers?: GiftVoucher[];
  reviews?: Review[];
  field_notes?: FieldNote[];
  finance?: {
    revenue: number;
    total_expenses: number;
    net_profit: number;
    expenses: TripExpense[];
  } | null;
  audit_logs?: AuditLog[];
}

type Json = Record<string, unknown>;

/**
 * All admin data + mutations in one place. Payloads are identical to the previous
 * single-file panel so API routes, RBAC checks and tests stay untouched.
 */
export function useAdmin() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<OverviewData | null>(null);
  const [toast, setToast] = useState("");

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2600);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/overview");
      if (res.status === 401) setData(null);
      else if (res.ok) setData(await res.json());
    } catch {
      // Signal drops in the field: keep showing what we have
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    // New bookings and receipts show up without reloading the page
    const visible = () => document.visibilityState === "visible" && refresh();
    const timer = setInterval(visible, 60_000);
    document.addEventListener("visibilitychange", visible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [refresh]);

  async function send(url: string, method: string, body: Json | null, okMsg?: string, errMsg?: string) {
    const res = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    }).catch(() => null);
    if (!res) {
      showToast("Koneksi terputus. Perubahan belum tersimpan.");
      return false;
    }
    if (res.ok) {
      if (okMsg) showToast(okMsg);
      await refresh();
      return true;
    }
    const err = await res.json().catch(() => ({}));
    showToast((err as { error?: string }).error || errMsg || "Gagal menyimpan.");
    return false;
  }

  const actions = {
    async login(email: string, pin: string): Promise<string | null> {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, pin }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        return (json as { error?: string }).error || "Login gagal.";
      }
      setLoading(true);
      await refresh();
      return null;
    },
    async changePin(payload: { current_pin: string; new_pin: string; user_id?: string }): Promise<string | null> {
      const res = await fetch("/api/admin/auth", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        return (json as { error?: string }).error || "Gagal menyimpan PIN.";
      }
      showToast("PIN disimpan.");
      await refresh();
      return null;
    },
    async logout() {
      await fetch("/api/admin/auth", { method: "DELETE" });
      setData(null);
    },
    async createManualBooking(payload: Json): Promise<string | null> {
      const res = await fetch("/api/admin/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string; booking?: { booking_code: string } };
      if (!res.ok) return json.error || "Gagal membuat booking.";
      showToast(`Booking ${json.booking?.booking_code ?? ""} dibuat.`);
      await refresh();
      return null;
    },
    updateBooking: (payload: Json) =>
      send("/api/admin/bookings", "PATCH", payload, "Booking diperbarui.", "Gagal menyimpan booking."),
    async toggleChecklist(bookingId: string, itemKey: string, checked: boolean) {
      try {
        localStorage.setItem(`tv_chk_${bookingId}_${itemKey}`, String(checked));
      } catch {
        // offline cache best-effort
      }
      // Optimistic update so crew get instant feedback in the field
      setData((d) =>
        d
          ? {
              ...d,
              checklists: d.checklists.map((c) =>
                c.booking_id === bookingId
                  ? { ...c, items_json: c.items_json.map((i) => (i.key === itemKey ? { ...i, checked } : i)) }
                  : c
              ),
            }
          : d
      );
      return send("/api/admin/checklists", "PATCH", { booking_id: bookingId, item_key: itemKey, checked });
    },
    createBlock: (form: Json) => send("/api/admin/blocks", "POST", form, "Tanggal armada diblokir."),
    deleteBlock: (id: string) =>
      send(`/api/admin/blocks?id=${encodeURIComponent(id)}`, "DELETE", null, "Tanggal dibuka lagi."),
    updateVehicleKm: (vehicle_id: string, last_km: number, next_service_date: string) =>
      send("/api/admin/blocks", "PATCH", { vehicle_id, last_km, next_service_date }, "Log servis armada disimpan."),
    updateVehicle: (vehicle_id: string, patch: { plate_number?: string; capacity?: number }) =>
      send("/api/admin/blocks", "PATCH", { vehicle_id, ...patch }, "Data mobil disimpan."),
    addExpense: (form: Json) => send("/api/admin/finance", "POST", form, "Biaya trip dicatat."),
    savePackagePrice: (pkg: Package, weekday: number, weekend: number, price_unit = pkg.price_unit ?? "pax") =>
      send(
        "/api/admin/cms",
        "PATCH",
        { type: "package", id: pkg.id, base_price_weekday: weekday, base_price_weekend: weekend, price_unit },
        `Harga ${pkg.title_id} diperbarui.`
      ),
    createPromo: (form: Json) => send("/api/admin/cms", "PATCH", { type: "promo", ...form }, "Kode promo ditambahkan."),
    saveSettings: (settings: SiteSettings) =>
      send("/api/admin/cms", "PATCH", { type: "settings", ...settings }, "Pengaturan disimpan."),
    addReferralPartner: (form: Json) =>
      send("/api/admin/phase2", "POST", { type: "referral_partner", ...form }, "Partner referral ditambahkan."),
    moderateReview: (id: string, status: "approved" | "rejected") =>
      send(
        "/api/admin/phase2",
        "PATCH",
        { type: "moderate_review", id, status },
        status === "approved" ? "Ulasan ditampilkan di beranda." : "Ulasan ditolak."
      ),
    updateVoucherStatus: (id: string, status: "active" | "expired") =>
      send("/api/admin/phase2", "PATCH", { type: "voucher_status", id, status }, "Status gift voucher diperbarui."),
    publishFieldNote: (form: Json) =>
      send("/api/admin/phase2", "POST", { type: "field_note", ...form }, "Artikel dipublikasikan."),
    markWaitlistNotified: (id: string) =>
      send("/api/admin/phase2", "PATCH", { type: "waitlist_notified", id }, "Daftar tunggu ditandai sudah dikabari."),
    updateCorporateStatus: (id: string, status: string) =>
      send("/api/admin/phase2", "PATCH", { type: "corporate_status", id, status }, "Status permintaan diperbarui."),
  };

  return { loading, data, toast, showToast, actions };
}

export type AdminActions = ReturnType<typeof useAdmin>["actions"];
