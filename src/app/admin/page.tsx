"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Calendar,
  CalendarOff,
  CheckSquare,
  Download,
  Eye,
  LogOut,
  MessageCircle,
  Plus,
  Settings,
  Shield,
  Sparkles,
  Trash2,
  Truck,
  Wallet,
  X,
} from "lucide-react";
import { formatIDR, getDict } from "@/lib/i18n";
import { buildAdminWaTemplate, buildWaLink } from "@/lib/whatsapp";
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

interface AdminUser {
  id: string;
  role: UserRole;
  full_name: string;
}

interface OverviewData {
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
  crew_members?: { id: string; full_name: string; role: string }[];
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

type AdminTab = "bookings" | "fleet" | "checklists" | "cms" | "growth" | "finance";

export default function AdminPage() {
  const t = getDict("id");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<OverviewData | null>(null);
  const [tab, setTab] = useState<AdminTab>("bookings");

  // Login form
  const [email, setEmail] = useState("owner@truckventure.id");
  const [pin, setPin] = useState("1425");
  const [authError, setAuthError] = useState("");

  // Modal proof preview
  const [proofModalUrl, setProofModalUrl] = useState<string | null>(null);

  // Forms inside admin tabs
  const [blockForm, setBlockForm] = useState({
    vehicle_id: "veh-hilux-01",
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date().toISOString().slice(0, 10),
    reason: "service",
    notes: "",
  });

  const [expenseForm, setExpenseForm] = useState({
    booking_id: "",
    category: "fuel",
    amount: "",
    notes: "",
  });

  const [promoForm, setPromoForm] = useState({
    code: "",
    discount_type: "percent",
    value: "10",
    weekday_only: true,
  });

  const [settingsDraft, setSettingsDraft] = useState<SiteSettings | null>(null);
  const [partnerForm, setPartnerForm] = useState({
    code: "",
    partner_name: "",
    category: "villa",
    commission_type: "percent",
    commission_value: "10",
  });
  const [noteForm, setNoteForm] = useState({
    title_id: "",
    title_en: "",
    location_label: "Bandung Highlands",
    excerpt_id: "",
    body_id: "",
  });
  const [toast, setToast] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2800);
  };

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview");
      if (res.status === 401) {
        setData(null);
      } else if (res.ok) {
        const json: OverviewData = await res.json();
        setData(json);
        if (json.settings) setSettingsDraft(json.settings);
        if (json.user.role === "crew") {
          setTab("checklists");
        }
        if (json.bookings?.[0] && !expenseForm.booking_id) {
          setExpenseForm((f) => ({ ...f, booking_id: json.bookings[0].id }));
        }
      }
    } finally {
      setLoading(false);
    }
  }, [expenseForm.booking_id]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  async function loginWith(targetEmail: string, targetPin: string) {
    setAuthError("");
    const res = await fetch("/api/admin/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: targetEmail, pin: targetPin }),
    });
    if (!res.ok) {
      const json = await res.json();
      setAuthError(json.error || "Login gagal.");
      return;
    }
    await fetchOverview();
  }

  async function handleLogout() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setData(null);
  }

  async function updateBooking(payload: Record<string, unknown>) {
    const res = await fetch("/api/admin/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      showToast("Booking diperbarui.");
      await fetchOverview();
    } else {
      const err = await res.json();
      showToast(err.error || "Gagal update booking.");
    }
  }

  async function toggleChecklist(bookingId: string, itemKey: string, checked: boolean) {
    // Cache offline locally
    try {
      localStorage.setItem(`tv_chk_${bookingId}_${itemKey}`, String(checked));
    } catch {
      // ignore storage quota
    }
    const res = await fetch("/api/admin/checklists", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ booking_id: bookingId, item_key: itemKey, checked }),
    });
    if (res.ok) {
      await fetchOverview();
    }
  }

  async function createBlock(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/blocks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(blockForm),
    });
    if (res.ok) {
      showToast("Tanggal armada diblokir.");
      await fetchOverview();
    }
  }

  async function deleteBlock(id: string) {
    const res = await fetch(`/api/admin/blocks?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      showToast("Block date dihapus.");
      await fetchOverview();
    }
  }

  async function updateVehicleKm(vehicleId: string, lastKm: number, nextServiceDate: string) {
    const res = await fetch("/api/admin/blocks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        vehicle_id: vehicleId,
        last_km: lastKm,
        next_service_date: nextServiceDate,
      }),
    });
    if (res.ok) {
      showToast("Log servis armada disimpan.");
      await fetchOverview();
    }
  }

  async function addExpense(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/finance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...expenseForm,
        amount: Number(expenseForm.amount),
      }),
    });
    if (res.ok) {
      setExpenseForm((f) => ({ ...f, amount: "", notes: "" }));
      showToast("Biaya trip dicatat.");
      await fetchOverview();
    }
  }

  async function savePackagePrice(pkg: Package, weekday: number, weekend: number) {
    const res = await fetch("/api/admin/cms", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "package",
        id: pkg.id,
        base_price_weekday: weekday,
        base_price_weekend: weekend,
      }),
    });
    if (res.ok) {
      showToast(`Harga ${pkg.title_id} diperbarui.`);
      await fetchOverview();
    }
  }

  async function createPromo(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/cms", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "promo",
        ...promoForm,
        value: Number(promoForm.value),
      }),
    });
    if (res.ok) {
      setPromoForm({ code: "", discount_type: "percent", value: "10", weekday_only: true });
      showToast("Kode promo ditambahkan.");
      await fetchOverview();
    }
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!settingsDraft) return;
    const res = await fetch("/api/admin/cms", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "settings", ...settingsDraft }),
    });
    if (res.ok) {
      showToast("Pengaturan Pixel, Rekening & WA disimpan.");
      await fetchOverview();
    }
  }

  async function addReferralPartner(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/phase2", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "referral_partner",
        ...partnerForm,
        commission_value: Number(partnerForm.commission_value),
      }),
    });
    if (res.ok) {
      setPartnerForm({ code: "", partner_name: "", category: "villa", commission_type: "percent", commission_value: "10" });
      showToast("Partner referral ditambahkan.");
      await fetchOverview();
    }
  }

  async function moderateReview(id: string, status: "approved" | "rejected") {
    const res = await fetch("/api/admin/phase2", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "moderate_review", id, status }),
    });
    if (res.ok) {
      showToast(status === "approved" ? "Review ditampilkan di Home." : "Review ditolak.");
      await fetchOverview();
    }
  }

  async function updateVoucherStatus(id: string, status: "active" | "expired") {
    const res = await fetch("/api/admin/phase2", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "voucher_status", id, status }),
    });
    if (res.ok) {
      showToast("Status Gift Voucher diperbarui.");
      await fetchOverview();
    }
  }

  async function publishFieldNote(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/phase2", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "field_note", ...noteForm }),
    });
    if (res.ok) {
      setNoteForm({ title_id: "", title_en: "", location_label: "Bandung Highlands", excerpt_id: "", body_id: "" });
      showToast("Artikel Field Notes dipublikasikan.");
      await fetchOverview();
    }
  }

  async function markWaitlistNotified(id: string) {
    const res = await fetch("/api/admin/phase2", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "waitlist_notified", id }),
    });
    if (res.ok) {
      showToast("Waitlist ditandai sudah dikabari.");
      await fetchOverview();
    }
  }

  async function updateCorporateStatus(id: string, status: string) {
    const res = await fetch("/api/admin/phase2", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "corporate_status", id, status }),
    });
    if (res.ok) {
      showToast("Status corporate inquiry diperbarui.");
      await fetchOverview();
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center font-code text-xs text-[var(--tv-olive)]">
        Loading Panel Admin Truckventure...
      </div>
    );
  }

  // LOGIN SCREEN
  if (!data) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-surface)] p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <img src="/brand/logo_e_outro.png" alt="Logo" className="h-10 w-10 object-contain" />
            <div>
              <p className="font-code text-[10px] uppercase tracking-[0.2em] text-[var(--tv-olive)]">
                RBAC STAFF PORTAL
              </p>
              <h1 className="font-editorial text-3xl text-[var(--tv-ink)]">Panel Admin</h1>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              loginWith(email, pin);
            }}
            className="mt-6 space-y-4"
          >
            <label className="block">
              <span className="text-xs font-medium">Email Staff</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium">PIN Akses</span>
              <input
                type="password"
                required
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 font-code text-sm"
              />
            </label>
            {authError && <p className="text-xs text-[var(--tv-danger)]">{authError}</p>}
            <button
              type="submit"
              className="btn-tactile w-full rounded-sm bg-[var(--tv-ink)] py-2.5 text-sm font-medium text-white hover:bg-[var(--tv-terracotta)]"
            >
              Masuk Panel Admin
            </button>
          </form>

          <div className="mt-6 border-t border-[var(--tv-border)] pt-4">
            <p className="font-code text-[10px] uppercase tracking-wider text-[var(--tv-olive)]">
              Demo Mode — Uji Cepat 3 Role RBAC:
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => loginWith("owner@truckventure.id", "1425")}
                className="rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-2 py-2 font-code text-[11px] hover:border-[var(--tv-ink)]"
              >
                Owner
              </button>
              <button
                type="button"
                onClick={() => loginWith("cs@truckventure.id", "2026")}
                className="rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-2 py-2 font-code text-[11px] hover:border-[var(--tv-ink)]"
              >
                Admin CS
              </button>
              <button
                type="button"
                onClick={() => loginWith("crew@truckventure.id", "4400")}
                className="rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-2 py-2 font-code text-[11px] hover:border-[var(--tv-ink)]"
              >
                Driver/Kru
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const role = data.user.role;
  const isOwner = role === "owner";
  const isCrew = role === "crew";

  const waitingCount = data.bookings.filter((b) => b.status === "waiting_verification").length;
  const activeCount = data.bookings.filter((b) =>
    ["dp_confirmed", "paid"].includes(b.status)
  ).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--tv-border)] pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 font-code text-[11px] uppercase tracking-wider text-[var(--tv-terracotta)]">
            <Shield className="h-3.5 w-3.5" /> ROLE: {role.toUpperCase()}
          </span>
          <h1 className="font-editorial text-3xl text-[var(--tv-ink)]">{data.user.full_name}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {toast && (
            <span className="rounded-sm bg-[var(--tv-olive)] px-3 py-1.5 font-code text-xs text-white">
              {toast}
            </span>
          )}
          {data.calendar_feed_url && (
            <a
              href={data.calendar_feed_url}
              className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--tv-olive)] bg-[var(--tv-surface-warm)] px-3 py-2 font-code text-xs text-[var(--tv-ink)] hover:bg-[var(--tv-olive)] hover:text-white"
            >
              <Calendar className="h-3.5 w-3.5" /> Sync Kalender (.ics)
            </a>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--tv-border-strong)] px-3.5 py-2 text-xs font-medium text-[var(--tv-ink)] hover:bg-[var(--tv-surface-warm)]"
          >
            <LogOut className="h-3.5 w-3.5" /> Keluar
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-4">
          <span className="font-code text-[10px] uppercase text-[var(--tv-olive)]">
            {isCrew ? "Trip Ditugaskan" : "Total Booking"}
          </span>
          <p className="mt-1 font-code text-2xl font-semibold text-[var(--tv-ink)]">
            {data.bookings.length}
          </p>
        </div>

        {!isCrew && (
          <div className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-4">
            <span className="font-code text-[10px] uppercase text-[var(--tv-terracotta)]">
              Menunggu Verifikasi Transfer
            </span>
            <p className="mt-1 font-code text-2xl font-semibold text-[var(--tv-terracotta)]">
              {waitingCount}
            </p>
          </div>
        )}

        <div className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-4">
          <span className="font-code text-[10px] uppercase text-[var(--tv-olive)]">
            Trip Terkonfirmasi
          </span>
          <p className="mt-1 font-code text-2xl font-semibold text-[var(--tv-ink)]">
            {activeCount}
          </p>
        </div>

        {isOwner && data.finance && (
          <div className="rounded-sm border border-[var(--tv-ink)] bg-[var(--tv-ink)] p-4 text-[var(--tv-canvas)]">
            <span className="font-code text-[10px] uppercase text-[var(--tv-sand)]">
              Estimasi Profit Bersih (Owner)
            </span>
            <p className="mt-1 font-code text-2xl font-semibold">
              {formatIDR(data.finance.net_profit)}
            </p>
          </div>
        )}
      </div>

      {/* Navigation Tabs (Filtered by RBAC) */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-[var(--tv-border)] pb-3">
        {!isCrew && (
          <button
            type="button"
            onClick={() => setTab("bookings")}
            className={`rounded-sm px-3.5 py-2 font-code text-xs ${
              tab === "bookings"
                ? "bg-[var(--tv-ink)] text-white"
                : "border border-[var(--tv-border)] bg-[var(--tv-surface)]"
            }`}
          >
            Booking &amp; Verifikasi
          </button>
        )}
        <button
          type="button"
          onClick={() => setTab("checklists")}
          className={`inline-flex items-center gap-1.5 rounded-sm px-3.5 py-2 font-code text-xs ${
            tab === "checklists"
              ? "bg-[var(--tv-ink)] text-white"
              : "border border-[var(--tv-border)] bg-[var(--tv-surface)]"
          }`}
        >
          <CheckSquare className="h-3.5 w-3.5" /> Jadwal &amp; Checklist Kru
        </button>
        {!isCrew && (
          <>
            <button
              type="button"
              onClick={() => setTab("fleet")}
              className={`inline-flex items-center gap-1.5 rounded-sm px-3.5 py-2 font-code text-xs ${
                tab === "fleet"
                  ? "bg-[var(--tv-ink)] text-white"
                  : "border border-[var(--tv-border)] bg-[var(--tv-surface)]"
              }`}
            >
              <Truck className="h-3.5 w-3.5" /> Armada &amp; Block Date
            </button>
            <button
              type="button"
              onClick={() => setTab("cms")}
              className={`inline-flex items-center gap-1.5 rounded-sm px-3.5 py-2 font-code text-xs ${
                tab === "cms"
                  ? "bg-[var(--tv-ink)] text-white"
                  : "border border-[var(--tv-border)] bg-[var(--tv-surface)]"
              }`}
            >
              <Settings className="h-3.5 w-3.5" /> CMS, Promo &amp; Pixel
            </button>
            <button
              type="button"
              onClick={() => setTab("growth")}
              className={`inline-flex items-center gap-1.5 rounded-sm px-3.5 py-2 font-code text-xs ${
                tab === "growth"
                  ? "bg-[var(--tv-ink)] text-white"
                  : "border border-[var(--tv-border)] bg-[var(--tv-surface)]"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" /> Referral, Voucher, Review &amp; Blog
            </button>
          </>
        )}
        {isOwner && (
          <button
            type="button"
            onClick={() => setTab("finance")}
            className={`inline-flex items-center gap-1.5 rounded-sm px-3.5 py-2 font-code text-xs ${
              tab === "finance"
                ? "bg-[var(--tv-ink)] text-white"
                : "border border-[var(--tv-border)] bg-[var(--tv-surface)]"
            }`}
          >
            <Wallet className="h-3.5 w-3.5" /> Keuangan, Profit &amp; Audit
          </button>
        )}
      </div>

      {/* TAB 1: BOOKINGS & MANUAL TRANSFER VERIFICATION */}
      {tab === "bookings" && !isCrew && (
        <div className="mt-6 space-y-4">
          {data.bookings.map((b) => {
            const pkg = data.packages.find((p) => p.id === b.package_id);
            const veh = data.vehicles.find((v) => v.id === b.vehicle_id);
            const crew = data.crew_members?.find((c) => c.id === b.crew_id);
            const latestPayment = data.payments?.find((p) => p.booking_id === b.id);

            return (
              <div
                key={b.id}
                className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 font-code text-xs">
                      <span className="font-semibold text-[var(--tv-terracotta)]">
                        {b.booking_code}
                      </span>
                      <span className="text-[var(--tv-olive)]">· {b.trip_date}</span>
                      <span className="rounded-sm bg-[var(--tv-surface-warm)] px-2 py-0.5 text-[10px] uppercase">
                        {t.statusLabels[b.status]}
                      </span>
                    </div>
                    <h3 className="mt-1 font-editorial text-2xl text-[var(--tv-ink)]">
                      {b.customer_name} — {pkg?.title_id}
                    </h3>
                    <p className="text-xs text-[var(--tv-ink-muted)]">
                      {veh?.short_name} · {b.pax_count} pax · WA {b.customer_phone} · Total{" "}
                      <strong className="font-code">{formatIDR(b.total_amount)}</strong> (Paid:{" "}
                      {formatIDR(b.paid_amount)})
                    </p>
                    {b.reschedule_requested_date && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 font-code text-xs text-[var(--tv-terracotta)]">
                        <span>
                          Permintaan Reschedule ke {b.reschedule_requested_date}: {b.reschedule_reason}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateBooking({
                              booking_id: b.id,
                              trip_date: b.reschedule_requested_date,
                            })
                          }
                          className="rounded-sm bg-[var(--tv-terracotta)] px-2 py-0.5 text-[10px] text-white"
                        >
                          Setujui Reschedule
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {latestPayment?.proof_image_url && (
                      <button
                        type="button"
                        onClick={() => setProofModalUrl(latestPayment.proof_image_url)}
                        className="inline-flex items-center gap-1 rounded-sm border border-[var(--tv-border-strong)] px-3 py-1.5 font-code text-xs hover:bg-[var(--tv-surface-warm)]"
                      >
                        <Eye className="h-3.5 w-3.5" /> Lihat Bukti
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => updateBooking({ booking_id: b.id, status: "dp_confirmed" })}
                      className="rounded-sm bg-[var(--tv-olive)] px-3 py-1.5 font-code text-xs text-white"
                    >
                      DP Verified
                    </button>
                    <button
                      type="button"
                      onClick={() => updateBooking({ booking_id: b.id, status: "paid" })}
                      className="rounded-sm bg-[var(--tv-ink)] px-3 py-1.5 font-code text-xs text-white"
                    >
                      Lunas
                    </button>
                    <button
                      type="button"
                      onClick={() => updateBooking({ booking_id: b.id, status: "cancelled" })}
                      className="rounded-sm border border-[var(--tv-danger)] px-3 py-1.5 font-code text-xs text-[var(--tv-danger)]"
                    >
                      Batal
                    </button>
                  </div>
                </div>

                {/* Assign Crew + GDrive URL */}
                <div className="mt-4 grid gap-3 border-t border-[var(--tv-border)] pt-4 sm:grid-cols-2">
                  <label className="block text-xs">
                    <span className="font-code text-[10px] uppercase text-[var(--tv-olive)]">
                      Assign Driver / Guide
                    </span>
                    <select
                      value={b.crew_id || ""}
                      onChange={(e) =>
                        updateBooking({ booking_id: b.id, crew_id: e.target.value || null })
                      }
                      className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-2.5 py-1.5 text-xs"
                    >
                      <option value="">-- Belum ditugaskan --</option>
                      {data.crew_members?.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.full_name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block text-xs">
                    <span className="font-code text-[10px] uppercase text-[var(--tv-olive)]">
                      Link Google Drive Dokumentasi
                    </span>
                    <input
                      type="url"
                      defaultValue={b.gdrive_doc_url || ""}
                      placeholder="https://drive.google.com/..."
                      onBlur={(e) => {
                        if (e.target.value !== (b.gdrive_doc_url || "")) {
                          updateBooking({ booking_id: b.id, gdrive_doc_url: e.target.value });
                        }
                      }}
                      className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-2.5 py-1.5 text-xs"
                    />
                  </label>
                </div>

                {/* 4 One-Click WhatsApp Templates */}
                {pkg && veh && data.settings && (
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--tv-border)] pt-3">
                    <span className="inline-flex items-center gap-1 font-code text-[10px] uppercase text-[var(--tv-olive)]">
                      <MessageCircle className="h-3.5 w-3.5" /> WA 1-Klik:
                    </span>
                    {(
                      [
                        ["confirm_payment", "Konfirmasi DP/Lunas"],
                        ["balance_h2", "Pengingat Pelunasan (H-2)"],
                        ["briefing_h1", "Briefing & Maps (H-1)"],
                        ["thankyou_h1", "Terima Kasih + Foto (H+1)"],
                      ] as const
                    ).map(([tplType, label]) => (
                      <a
                        key={tplType}
                        href={buildAdminWaTemplate({
                          type: tplType,
                          booking: b,
                          pkg,
                          vehicle: veh,
                          crewName: crew?.full_name,
                          settings: data.settings!,
                        })}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-2.5 py-1 text-[11px] hover:border-[var(--tv-ink)]"
                      >
                        {label}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: CREW SCHEDULE & DIGITAL PRE-TRIP CHECKLIST */}
      {tab === "checklists" && (
        <div className="mt-6 space-y-5">
          {data.bookings.map((b) => {
            const checklist = data.checklists.find((c) => c.booking_id === b.id);
            const pkg = data.packages.find((p) => p.id === b.package_id);
            const veh = data.vehicles.find((v) => v.id === b.vehicle_id);
            return (
              <div
                key={b.id}
                className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-5"
              >
                <div className="flex flex-wrap justify-between gap-2 border-b border-[var(--tv-border)] pb-3">
                  <div>
                    <p className="font-code text-xs text-[var(--tv-terracotta)]">
                      {b.booking_code} · {b.trip_date} · {veh?.name}
                    </p>
                    <h3 className="font-editorial text-2xl text-[var(--tv-ink)]">
                      {b.customer_name} ({b.pax_count} pax) — {pkg?.title_id}
                    </h3>
                    <p className="mt-1 text-xs text-[var(--tv-ink-muted)]">
                      WA Tamu: {b.customer_phone} · Kontak Darurat: {b.emergency_contact}
                      {b.dietary_notes ? ` · Alergi/Catatan: ${b.dietary_notes}` : ""}
                    </p>
                  </div>
                  {data.meeting_point && (
                    <a
                      href={data.meeting_point.maps_url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-code text-xs text-[var(--tv-olive)] underline"
                    >
                      Pin Meeting Point →
                    </a>
                  )}
                </div>

                {checklist && (
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {checklist.items_json.map((item) => (
                      <label
                        key={item.key}
                        className="flex cursor-pointer items-center gap-2.5 rounded-sm border border-[var(--tv-border)] bg-[var(--tv-canvas)] px-3 py-2 text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={item.checked}
                          onChange={(e) => toggleChecklist(b.id, item.key, e.target.checked)}
                          className="h-4 w-4 accent-[var(--tv-olive)]"
                        />
                        <span className={item.checked ? "line-through opacity-65" : ""}>
                          {item.label_id}
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: FLEET MAINTENANCE & BLOCK DATE */}
      {tab === "fleet" && !isCrew && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <h2 className="font-editorial text-2xl">Log Maintenance Armada</h2>
            {data.vehicles.map((v) => (
              <div
                key={v.id}
                className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <p className="font-editorial text-xl">{v.name}</p>
                  <span className="font-code text-xs text-[var(--tv-olive)]">{v.plate_number}</span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <label>
                    <span className="block font-code text-[10px] text-[var(--tv-olive)]">
                      Odometer (KM)
                    </span>
                    <input
                      type="number"
                      defaultValue={v.last_km}
                      onBlur={(e) => updateVehicleKm(v.id, Number(e.target.value), v.next_service_date)}
                      className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-2.5 py-1.5 font-code"
                    />
                  </label>
                  <label>
                    <span className="block font-code text-[10px] text-[var(--tv-olive)]">
                      Jadwal Servis Berikutnya
                    </span>
                    <input
                      type="date"
                      defaultValue={v.next_service_date}
                      onBlur={(e) => updateVehicleKm(v.id, v.last_km, e.target.value)}
                      className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-2.5 py-1.5 font-code"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-4 lg:col-span-6">
            <h2 className="flex items-center gap-2 font-editorial text-2xl">
              <CalendarOff className="h-5 w-5 text-[var(--tv-terracotta)]" /> Block Date Armada
            </h2>
            <form
              onSubmit={createBlock}
              className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-4 space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={blockForm.vehicle_id}
                  onChange={(e) => setBlockForm({ ...blockForm, vehicle_id: e.target.value })}
                  className="rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-2.5 py-2"
                >
                  {data.vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.short_name}
                    </option>
                  ))}
                </select>
                <select
                  value={blockForm.reason}
                  onChange={(e) => setBlockForm({ ...blockForm, reason: e.target.value })}
                  className="rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-2.5 py-2"
                >
                  <option value="service">Servis Berkala</option>
                  <option value="offline_charter">Charter Offline WA</option>
                  <option value="other">Lainnya</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  required
                  value={blockForm.start_date}
                  onChange={(e) =>
                    setBlockForm({ ...blockForm, start_date: e.target.value, end_date: e.target.value })
                  }
                  className="rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-2.5 py-2 font-code"
                />
                <input
                  type="date"
                  required
                  value={blockForm.end_date}
                  onChange={(e) => setBlockForm({ ...blockForm, end_date: e.target.value })}
                  className="rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-2.5 py-2 font-code"
                />
              </div>
              <input
                type="text"
                placeholder="Catatan block date..."
                value={blockForm.notes}
                onChange={(e) => setBlockForm({ ...blockForm, notes: e.target.value })}
                className="w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-2.5 py-2"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-sm bg-[var(--tv-ink)] px-4 py-2 font-medium text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Blokir Tanggal
              </button>
            </form>

            <div className="space-y-2">
              {data.vehicle_blocks?.map((blk) => {
                const veh = data.vehicles.find((v) => v.id === blk.vehicle_id);
                return (
                  <div
                    key={blk.id}
                    className="flex items-center justify-between rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-code font-semibold">
                        {veh?.short_name} · {blk.start_date} s.d. {blk.end_date} ({blk.reason})
                      </p>
                      {blk.notes && <p className="text-[var(--tv-ink-muted)]">{blk.notes}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteBlock(blk.id)}
                      className="text-[var(--tv-danger)] hover:underline"
                      aria-label="Hapus block"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CMS PACKAGES, PROMOS & TRACKING/BANK SETTINGS */}
      {tab === "cms" && !isCrew && (
        <div className="mt-6 space-y-8">
          <div>
            <h2 className="font-editorial text-2xl">Harga Paket Trip (Weekday &amp; Weekend)</h2>
            <div className="mt-3 grid gap-4 md:grid-cols-2">
              {data.packages.map((pkg) => (
                <div
                  key={pkg.id}
                  className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-4 text-xs space-y-2.5"
                >
                  <p className="font-editorial text-xl text-[var(--tv-ink)]">{pkg.title_id}</p>
                  <div className="grid grid-cols-2 gap-3">
                    <label>
                      <span className="font-code text-[10px] text-[var(--tv-olive)]">Weekday (IDR)</span>
                      <input
                        type="number"
                        defaultValue={pkg.base_price_weekday}
                        onBlur={(e) =>
                          savePackagePrice(pkg, Number(e.target.value), pkg.base_price_weekend)
                        }
                        className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-2.5 py-1.5 font-code"
                      />
                    </label>
                    <label>
                      <span className="font-code text-[10px] text-[var(--tv-olive)]">Weekend (IDR)</span>
                      <input
                        type="number"
                        defaultValue={pkg.base_price_weekend}
                        onBlur={(e) =>
                          savePackagePrice(pkg, pkg.base_price_weekday, Number(e.target.value))
                        }
                        className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-2.5 py-1.5 font-code"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Promos */}
            <div className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-5 space-y-4">
              <h2 className="font-editorial text-2xl">Kode Voucher Promo</h2>
              <form onSubmit={createPromo} className="grid grid-cols-3 gap-2 text-xs">
                <input
                  required
                  placeholder="KODE"
                  value={promoForm.code}
                  onChange={(e) => setPromoForm({ ...promoForm, code: e.target.value.toUpperCase() })}
                  className="rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-2.5 py-2 font-code uppercase"
                />
                <input
                  required
                  type="number"
                  placeholder="Nilai"
                  value={promoForm.value}
                  onChange={(e) => setPromoForm({ ...promoForm, value: e.target.value })}
                  className="rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-2.5 py-2 font-code"
                />
                <button
                  type="submit"
                  className="rounded-sm bg-[var(--tv-ink)] px-3 py-2 text-white"
                >
                  + Promo
                </button>
              </form>
              <div className="space-y-2 text-xs">
                {data.promos?.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-sm bg-[var(--tv-canvas)] px-3 py-2 font-code"
                  >
                    <span>
                      {p.code} ({p.discount_type === "percent" ? `${p.value}%` : formatIDR(p.value)})
                    </span>
                    <span className="text-[var(--tv-olive)]">
                      {p.used_count}/{p.max_uses} used
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Settings: Pixel, GA4, Bank, WA */}
            {settingsDraft && (
              <form
                onSubmit={saveSettings}
                className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-5 space-y-3 text-xs"
              >
                <h2 className="font-editorial text-2xl">Pengaturan Tracking, Bank &amp; WA</h2>
                <div className="grid grid-cols-2 gap-3">
                  <label>
                    <span>Rekening Bank</span>
                    <input
                      value={settingsDraft.bank_account_number}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, bank_account_number: e.target.value })
                      }
                      className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-2.5 py-1.5 font-code"
                    />
                  </label>
                  <label>
                    <span>No. WA Admin CS</span>
                    <input
                      value={settingsDraft.wa_admin_number}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, wa_admin_number: e.target.value })
                      }
                      className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-2.5 py-1.5 font-code"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <label>
                    <span>Meta Pixel ID</span>
                    <input
                      value={settingsDraft.meta_pixel_id}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, meta_pixel_id: e.target.value })
                      }
                      className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-2 py-1.5 font-code"
                    />
                  </label>
                  <label>
                    <span>TikTok Pixel ID</span>
                    <input
                      value={settingsDraft.tiktok_pixel_id}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, tiktok_pixel_id: e.target.value })
                      }
                      className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-2 py-1.5 font-code"
                    />
                  </label>
                  <label>
                    <span>GA4 ID</span>
                    <input
                      value={settingsDraft.ga4_id}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, ga4_id: e.target.value })
                      }
                      className="mt-1 w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-2 py-1.5 font-code"
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  className="rounded-sm bg-[var(--tv-ink)] px-4 py-2 font-medium text-white"
                >
                  Simpan Pengaturan
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* TAB 4B: PHASE 2 GROWTH — REFERRAL, GIFT VOUCHER, REVIEW MODERATION & FIELD NOTES */}
      {tab === "growth" && !isCrew && (
        <div className="mt-6 space-y-8">
          {/* Referral Partners */}
          <div className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-5 space-y-4">
            <h2 className="font-editorial text-2xl">Partner Referral Lokal &amp; Komisi Otomatis</h2>
            <form onSubmit={addReferralPartner} className="grid gap-2 text-xs sm:grid-cols-5">
              <input
                required
                placeholder="KODE (mis. VILLADAGO)"
                value={partnerForm.code}
                onChange={(e) => setPartnerForm({ ...partnerForm, code: e.target.value.toUpperCase() })}
                className="rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-2.5 py-2 font-code uppercase"
              />
              <input
                required
                placeholder="Nama Hotel / Villa / Kafe"
                value={partnerForm.partner_name}
                onChange={(e) => setPartnerForm({ ...partnerForm, partner_name: e.target.value })}
                className="rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-2.5 py-2"
              />
              <select
                value={partnerForm.category}
                onChange={(e) => setPartnerForm({ ...partnerForm, category: e.target.value })}
                className="rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-2.5 py-2"
              >
                <option value="villa">Villa</option>
                <option value="hotel">Hotel</option>
                <option value="cafe">Kafe</option>
                <option value="creator">Kreator</option>
              </select>
              <input
                required
                type="number"
                placeholder="Komisi (%)"
                value={partnerForm.commission_value}
                onChange={(e) => setPartnerForm({ ...partnerForm, commission_value: e.target.value })}
                className="rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-2.5 py-2 font-code"
              />
              <button type="submit" className="rounded-sm bg-[var(--tv-ink)] px-3 py-2 text-white">
                + Partner
              </button>
            </form>

            <div className="space-y-2 text-xs">
              {data.referral_partners?.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[var(--tv-border)] bg-[var(--tv-canvas)] px-3.5 py-2.5"
                >
                  <div>
                    <span className="font-code font-semibold text-[var(--tv-terracotta)]">{p.code}</span>{" "}
                    · {p.partner_name} ({p.category}) —{" "}
                    <span className="font-code">
                      {p.commission_type === "percent" ? `${p.commission_value}%` : formatIDR(p.commission_value)}
                    </span>
                  </div>
                  <div className="font-code text-[11px] text-[var(--tv-olive)]">
                    {p.bookings_count} booking · Komisi: <strong>{formatIDR(p.total_commission)}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Gift Vouchers */}
            <div className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-5 space-y-3">
              <h2 className="font-editorial text-2xl">Digital Gift Vouchers</h2>
              <div className="space-y-2 text-xs">
                {data.gift_vouchers?.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between gap-2 rounded-sm border border-[var(--tv-border)] bg-[var(--tv-canvas)] p-3"
                  >
                    <div>
                      <p className="font-code font-semibold">{v.code} · {formatIDR(v.value_amount)}</p>
                      <p className="text-[var(--tv-ink-muted)]">
                        Untuk {v.recipient_name} · Status: <strong>{v.status}</strong>
                      </p>
                    </div>
                    {v.status === "pending_payment" && (
                      <button
                        type="button"
                        onClick={() => updateVoucherStatus(v.id, "active")}
                        className="rounded-sm bg-[var(--tv-olive)] px-3 py-1.5 font-code text-[11px] text-white"
                      >
                        Aktifkan
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* 1-Click Review Moderation */}
            <div className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-5 space-y-3">
              <h2 className="font-editorial text-2xl">Moderasi Review Alumni (1-Klik)</h2>
              <div className="space-y-2.5 text-xs">
                {data.reviews?.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-canvas)] p-3"
                  >
                    <div className="flex items-center justify-between font-code text-[11px]">
                      <span>{r.author_name} · {"★".repeat(r.rating)}</span>
                      <span className="uppercase text-[var(--tv-olive)]">{r.status}</span>
                    </div>
                    <p className="mt-1 text-[var(--tv-ink-muted)]">“{r.quote_id}”</p>
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => moderateReview(r.id, "approved")}
                        className="rounded-sm bg-[var(--tv-olive)] px-2.5 py-1 font-code text-[10px] text-white"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => moderateReview(r.id, "rejected")}
                        className="rounded-sm border border-[var(--tv-danger)] px-2.5 py-1 font-code text-[10px] text-[var(--tv-danger)]"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Field Notes CMS */}
          <form
            onSubmit={publishFieldNote}
            className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-5 space-y-3 text-xs"
          >
            <h2 className="font-editorial text-2xl">Publikasi Field Notes / Mini Blog Bilingual</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                required
                placeholder="Judul (ID)"
                value={noteForm.title_id}
                onChange={(e) => setNoteForm({ ...noteForm, title_id: e.target.value })}
                className="rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2"
              />
              <input
                placeholder="Title (EN)"
                value={noteForm.title_en}
                onChange={(e) => setNoteForm({ ...noteForm, title_en: e.target.value })}
                className="rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2"
              />
              <input
                placeholder="Lokasi (mis. Rancabali 1.425 MDPL)"
                value={noteForm.location_label}
                onChange={(e) => setNoteForm({ ...noteForm, location_label: e.target.value })}
                className="rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2"
              />
            </div>
            <input
              required
              placeholder="Ringkasan singkat (Excerpt)"
              value={noteForm.excerpt_id}
              onChange={(e) => setNoteForm({ ...noteForm, excerpt_id: e.target.value })}
              className="w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2"
            />
            <textarea
              required
              rows={3}
              placeholder="Isi artikel Field Notes..."
              value={noteForm.body_id}
              onChange={(e) => setNoteForm({ ...noteForm, body_id: e.target.value })}
              className="w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2"
            />
            <button type="submit" className="rounded-sm bg-[var(--tv-ink)] px-4 py-2 font-medium text-white">
              Publikasikan ke /field-notes
            </button>
          </form>

          {/* Waitlist Leads & Corporate Inquiries */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-5 space-y-3">
              <h2 className="font-editorial text-2xl">Corporate &amp; Gathering Leads</h2>
              <div className="space-y-2.5 text-xs">
                {data.corporate_inquiries?.length ? (
                  data.corporate_inquiries.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-canvas)] p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between font-code text-[11px]">
                        <span className="font-semibold text-[var(--tv-ink)]">
                          {c.company_name} ({c.estimated_pax} pax)
                        </span>
                        <span className="uppercase text-[var(--tv-terracotta)]">{c.status}</span>
                      </div>
                      <p className="text-[var(--tv-ink-muted)]">
                        PIC: {c.contact_name} · {c.phone} · Rencana: {c.preferred_date || "-"}
                      </p>
                      {c.notes && <p className="text-[var(--tv-ink-muted)]">{c.notes}</p>}
                      <div className="flex flex-wrap gap-2 pt-1">
                        <a
                          href={buildWaLink(
                            c.phone,
                            `Halo Kak ${c.contact_name} (${c.company_name}), terima kasih sudah menghubungi TRUCKVENTURE untuk rencana outing ${c.estimated_pax} pax. Ini estimasi paket multi-unit kami...`
                          )}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-sm bg-[var(--tv-olive)] px-2.5 py-1 font-code text-[10px] text-white"
                        >
                          WA Follow-Up
                        </a>
                        <button
                          type="button"
                          onClick={() => updateCorporateStatus(c.id, "quoted")}
                          className="rounded-sm border border-[var(--tv-border-strong)] px-2.5 py-1 font-code text-[10px]"
                        >
                          Tandai Quoted
                        </button>
                        <button
                          type="button"
                          onClick={() => updateCorporateStatus(c.id, "confirmed")}
                          className="rounded-sm bg-[var(--tv-ink)] px-2.5 py-1 font-code text-[10px] text-white"
                        >
                          Confirmed
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-[var(--tv-ink-muted)]">Belum ada permintaan corporate.</p>
                )}
              </div>
            </div>

            <div className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-5 space-y-3">
              <h2 className="font-editorial text-2xl">Waiting List Tanggal Penuh</h2>
              <div className="space-y-2.5 text-xs">
                {data.waitlist_leads?.length ? (
                  data.waitlist_leads.map((w) => (
                    <div
                      key={w.id}
                      className="flex items-center justify-between gap-2 rounded-sm border border-[var(--tv-border)] bg-[var(--tv-canvas)] p-3"
                    >
                      <div>
                        <p className="font-code font-semibold">
                          {w.desired_date} · {w.customer_name}
                        </p>
                        <p className="text-[var(--tv-ink-muted)]">
                          WA: {w.customer_phone} · {w.notified ? "Sudah dikabari" : "Menunggu slot"}
                        </p>
                      </div>
                      <div className="flex gap-1.5">
                        <a
                          href={buildWaLink(
                            w.customer_phone,
                            `Halo Kak ${w.customer_name}! Kabar baik — slot armada TRUCKVENTURE untuk tanggal ${w.desired_date} baru saja terbuka. Mau langsung kami kunci?`
                          )}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-sm bg-[var(--tv-olive)] px-2.5 py-1 font-code text-[10px] text-white"
                        >
                          Kabari WA
                        </a>
                        {!w.notified && (
                          <button
                            type="button"
                            onClick={() => markWaitlistNotified(w.id)}
                            className="rounded-sm border border-[var(--tv-border-strong)] px-2 py-1 font-code text-[10px]"
                          >
                            Done
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-[var(--tv-ink-muted)]">Belum ada antrean waiting list.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: OWNER FINANCE, EXPENSES, CSV EXPORT & AUDIT LOGS */}
      {tab === "finance" && isOwner && data.finance && (
        <div className="mt-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-sm border border-[var(--tv-ink)] bg-[var(--tv-surface)] p-5">
            <div className="flex flex-wrap gap-8 font-code text-xs">
              <div>
                <span className="block text-[var(--tv-olive)]">OMZET TERVERIFIKASI</span>
                <span className="text-lg font-semibold">{formatIDR(data.finance.revenue)}</span>
              </div>
              <div>
                <span className="block text-[var(--tv-olive)]">TOTAL BIAYA TRIP</span>
                <span className="text-lg font-semibold text-[var(--tv-danger)]">
                  -{formatIDR(data.finance.total_expenses)}
                </span>
              </div>
              <div>
                <span className="block text-[var(--tv-olive)]">ESTIMASI PROFIT BERSIH</span>
                <span className="text-lg font-semibold text-[var(--tv-success)]">
                  {formatIDR(data.finance.net_profit)}
                </span>
              </div>
            </div>
            <a
              href="/api/admin/finance?format=csv"
              className="btn-tactile inline-flex items-center gap-2 rounded-sm bg-[var(--tv-ink)] px-4 py-2.5 text-xs font-medium text-white hover:bg-[var(--tv-terracotta)]"
            >
              <Download className="h-4 w-4" /> Export CSV Rekap
            </a>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <form
              onSubmit={addExpense}
              className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-5 space-y-3 text-xs"
            >
              <h2 className="font-editorial text-2xl">Catat Biaya Operasional Trip</h2>
              <select
                value={expenseForm.booking_id}
                onChange={(e) => setExpenseForm({ ...expenseForm, booking_id: e.target.value })}
                className="w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2"
              >
                {data.bookings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.booking_code} — {b.customer_name} ({b.trip_date})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={expenseForm.category}
                  onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                  className="rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2"
                >
                  <option value="fuel">BBM</option>
                  <option value="crew_fee">Fee Kru</option>
                  <option value="food">Logistik Makan</option>
                  <option value="ticket">Tiket Kawasan</option>
                  <option value="other">Lainnya</option>
                </select>
                <input
                  required
                  type="number"
                  placeholder="Nominal (Rp)"
                  value={expenseForm.amount}
                  onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                  className="rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2 font-code"
                />
              </div>
              <input
                type="text"
                placeholder="Catatan (mis. Dexlite full tank Hilux)"
                value={expenseForm.notes}
                onChange={(e) => setExpenseForm({ ...expenseForm, notes: e.target.value })}
                className="w-full rounded-sm border border-[var(--tv-border-strong)] bg-[var(--tv-canvas)] px-3 py-2"
              />
              <button
                type="submit"
                className="rounded-sm bg-[var(--tv-ink)] px-4 py-2 font-medium text-white"
              >
                + Catat Biaya
              </button>
            </form>

            <div className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-surface)] p-5">
              <h2 className="font-editorial text-2xl">Audit Log Aktivitas</h2>
              <div className="mt-3 max-h-64 space-y-2 overflow-y-auto font-code text-[11px]">
                {data.audit_logs?.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-sm border border-[var(--tv-border)] bg-[var(--tv-canvas)] px-3 py-2"
                  >
                    <span className="text-[var(--tv-terracotta)]">{log.action}</span> ·{" "}
                    {log.actor_name} · {log.entity_id}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Preview Bukti Transfer */}
      {proofModalUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setProofModalUrl(null)}
        >
          <div
            className="max-w-lg rounded-sm bg-[var(--tv-surface)] p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3">
              <span className="font-code text-xs uppercase text-[var(--tv-olive)]">
                Preview Bukti Transfer
              </span>
              <button type="button" onClick={() => setProofModalUrl(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={proofModalUrl}
              alt="Bukti Transfer"
              className="max-h-[70vh] w-full rounded-sm object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
