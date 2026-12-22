"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  ClipboardCheck,
  Inbox,
  KeyRound,
  LogOut,
  Megaphone,
  Printer,
  Settings2,
  Truck,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { useAdmin, type AdminActions, type OverviewData } from "@/components/admin/useAdmin";
import { BookingsTab } from "@/components/admin/BookingsTab";
import { CrewTab } from "@/components/admin/CrewTab";
import { FleetTab } from "@/components/admin/FleetTab";
import { CmsTab } from "@/components/admin/CmsTab";
import { GrowthTab } from "@/components/admin/GrowthTab";
import { FinanceTab } from "@/components/admin/FinanceTab";
import { AccountPanel } from "@/components/admin/AccountPanel";
import { formatIDR } from "@/lib/i18n";
import type { SiteSettings, UserRole } from "@/lib/types";

type AdminTab = "bookings" | "checklists" | "fleet" | "cms" | "growth" | "finance";

const TABS: { id: AdminTab; label: string; short: string; icon: LucideIcon; roles: UserRole[] }[] = [
  { id: "bookings", label: "Booking", short: "Booking", icon: Inbox, roles: ["owner", "admin_cs"] },
  { id: "checklists", label: "Jadwal trip", short: "Jadwal", icon: ClipboardCheck, roles: ["owner", "admin_cs", "crew"] },
  { id: "fleet", label: "Armada", short: "Armada", icon: Truck, roles: ["owner", "admin_cs"] },
  { id: "growth", label: "Promosi & ulasan", short: "Promosi", icon: Megaphone, roles: ["owner", "admin_cs"] },
  { id: "cms", label: "Harga & pengaturan", short: "Setelan", icon: Settings2, roles: ["owner", "admin_cs"] },
  { id: "finance", label: "Keuangan", short: "Keuangan", icon: Wallet, roles: ["owner"] },
];

const ROLE_LABEL: Record<UserRole, string> = { owner: "Pemilik", admin_cs: "Admin", crew: "Kru" };

export default function AdminPage() {
  const { loading, data, toast, actions } = useAdmin();

  if (loading) {
    return (
      <div className="mx-auto max-w-md px-5 py-24">
        <div className="tv-skeleton h-72" />
      </div>
    );
  }
  if (!data) return <Login actions={actions} />;
  return <Shell data={data} actions={actions} toast={toast} />;
}

function Login({ actions }: { actions: AdminActions }) {
  const [email, setEmail] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const go = async (e: string, p: string) => {
    setBusy(true);
    setError("");
    const err = await actions.login(e, p);
    if (err) setError(err);
    setBusy(false);
  };

  return (
    <div className="flex min-h-[100svh] items-center justify-center px-5 py-12">
      <div className="w-full max-w-[24rem]">
        <Link href="/" className="inline-block">
          <BrandMark />
        </Link>
        <h1 className="mt-10 text-[28px] font-medium tracking-[-0.025em] text-[var(--tv-ink)]">Panel staf</h1>
        <p className="tv-meta mt-1">Masuk dengan email staf dan PIN.</p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            go(email, pin);
          }}
          className="mt-8 space-y-5"
        >
          <label className="block">
            <span className="tv-label">Email</span>
            <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className="tv-input" />
          </label>
          <label className="block">
            <span className="tv-label">PIN</span>
            <input
              type="password"
              required
              inputMode="numeric"
              autoComplete="current-password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              className="tv-input tv-num tracking-[0.3em]"
            />
          </label>
          {error && <p role="alert" className="text-[14px] text-[var(--tv-danger)]">{error}</p>}
          <button type="submit" disabled={busy} className="tv-btn tv-btn-primary tv-btn-block">
            {busy ? "…" : "Masuk"}
          </button>
        </form>

      </div>
    </div>
  );
}

function Shell({ data, actions, toast }: { data: OverviewData; actions: AdminActions; toast: string }) {
  const role = data.user.role;
  const tabs = TABS.filter((t) => t.roles.includes(role));
  const [tab, setTab] = useState<AdminTab>(tabs[0].id);
  const [account, setAccount] = useState(false);

  useEffect(() => {
    if (!tabs.some((t) => t.id === tab)) setTab(tabs[0].id);
  }, [role, tab, tabs]);

  const waiting = data.bookings.filter((b) => b.status === "waiting_verification").length;
  const badge = (id: AdminTab) => (id === "bookings" && waiting ? waiting : 0);

  const openAccount = () => {
    setAccount(true);
    window.scrollTo({ top: 0 });
  };

  const select = (id: AdminTab) => {
    setTab(id);
    setAccount(false);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="min-h-[100svh] md:grid md:grid-cols-[15.5rem_1fr]">
      {/* Sidebar (desktop) */}
      <aside className="hidden border-r border-[var(--tv-border)] md:block">
        <div className="sticky top-0 flex h-[100svh] flex-col px-5 py-6">
          <Link href="/" aria-label="Ke website" className="inline-flex min-h-[44px] items-center">
            <BrandMark compact />
          </Link>
          <nav className="mt-10 space-y-1" aria-label="Admin">
            {tabs.map((t) => {
              const on = t.id === tab && !account;
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => select(t.id)}
                  aria-current={on ? "page" : undefined}
                  className={`flex min-h-[44px] w-full items-center gap-3 rounded-[8px] px-3 text-left text-[14px] transition-colors ${
                    on ? "bg-[var(--tv-surface)] font-medium text-[var(--tv-ink)] ring-1 ring-[var(--tv-border)]" : "text-[var(--tv-ink-muted)] hover:text-[var(--tv-ink)]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.6} />
                  <span className="flex-1">{t.label}</span>
                  {badge(t.id) > 0 && (
                    <span className="tv-num rounded-full bg-[var(--tv-terracotta)] px-1.5 text-[11px] leading-[18px] text-white">{badge(t.id)}</span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="mt-auto space-y-3 border-t border-[var(--tv-border)] pt-5">
            <a
              href="/admin/manifest"
              target="_blank"
              rel="noreferrer"
              className="flex min-h-[44px] items-center gap-2 text-[13px] text-[var(--tv-ink-muted)] hover:text-[var(--tv-ink)]"
            >
              <Printer className="h-4 w-4" strokeWidth={1.6} /> Manifest hari ini
            </a>
            {data.calendar_feed_url && (
              <a href={data.calendar_feed_url} className="flex min-h-[44px] items-center gap-2 text-[13px] text-[var(--tv-ink-muted)] hover:text-[var(--tv-ink)]">
                <CalendarDays className="h-4 w-4" strokeWidth={1.6} /> Sinkron kalender (.ics)
              </a>
            )}
            <div>
              <p className="truncate text-[14px] font-medium text-[var(--tv-ink)]">{data.user.full_name}</p>
              <p className="text-[12px] text-[var(--tv-ink-muted)]">{ROLE_LABEL[role]}</p>
            </div>
            <button
              type="button"
              onClick={openAccount}
              aria-current={account ? "page" : undefined}
              className={`flex min-h-[44px] items-center gap-2 text-[13px] hover:text-[var(--tv-ink)] ${
                account ? "font-medium text-[var(--tv-ink)]" : "text-[var(--tv-ink-muted)]"
              }`}
            >
              <KeyRound className="h-4 w-4" strokeWidth={1.6} /> Akun & PIN
              {data.user.needs_pin_change && <span className="h-2 w-2 rounded-full bg-[var(--tv-terracotta)]" aria-label="perlu diganti" />}
            </button>
            <button type="button" onClick={actions.logout} className="flex min-h-[44px] items-center gap-2 text-[13px] text-[var(--tv-ink-muted)] hover:text-[var(--tv-ink)]">
              <LogOut className="h-4 w-4" strokeWidth={1.6} /> Keluar
            </button>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        {/* Top bar (mobile) */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[var(--tv-border)] bg-[var(--tv-canvas)]/95 px-4 backdrop-blur-md md:hidden">
          <Link href="/" aria-label="Ke website" className="inline-flex min-h-[44px] items-center">
            <BrandMark compact />
          </Link>
          <div className="flex items-center gap-1">
            <span className="text-right leading-tight">
              <span className="block max-w-[8.5rem] truncate text-[13px] font-medium text-[var(--tv-ink)]">{data.user.full_name.split(" (")[0]}</span>
              <span className="block text-[11px] text-[var(--tv-ink-muted)]">{ROLE_LABEL[role]}</span>
            </span>
            <button
              type="button"
              onClick={openAccount}
              aria-label="Akun & PIN"
              className="relative inline-flex h-11 w-11 items-center justify-center text-[var(--tv-ink-muted)]"
            >
              <KeyRound className="h-4 w-4" />
              {data.user.needs_pin_change && <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[var(--tv-terracotta)]" />}
            </button>
            <button type="button" onClick={actions.logout} aria-label="Keluar" className="inline-flex h-11 w-11 items-center justify-center text-[var(--tv-ink-muted)]">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className={`mx-auto max-w-[68rem] px-4 pt-6 md:px-10 md:pb-16 md:pt-10 ${tabs.length > 1 ? "pb-28" : "pb-12"}`}>
          {data.user.needs_pin_change && !account && (
            <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-[var(--tv-radius)] bg-[#F6E9DF] px-4 py-3">
              <p className="text-[14px] text-[var(--tv-ink)]">Anda masih memakai PIN bawaan. Ganti dulu sebelum website dipakai tamu.</p>
              <button type="button" onClick={openAccount} className="tv-btn tv-btn-primary tv-btn-sm">
                Ganti PIN
              </button>
            </div>
          )}
          {role === "owner" && data.settings && !account && tab !== "cms" && <SetupNotice settings={data.settings} onOpen={() => select("cms")} />}
          {account ? (
            <AccountPanel data={data} actions={actions} />
          ) : (
            <>
              {role !== "crew" && tab === "bookings" && <Overview data={data} />}
              {tab === "bookings" && <BookingsTab data={data} actions={actions} />}
              {tab === "checklists" && <CrewTab data={data} actions={actions} />}
              {tab === "fleet" && <FleetTab data={data} actions={actions} />}
              {tab === "cms" && <CmsTab data={data} actions={actions} />}
              {tab === "growth" && <GrowthTab data={data} actions={actions} />}
              {tab === "finance" && data.finance && <FinanceTab data={data} actions={actions} />}
            </>
          )}
        </main>

        {/* Bottom tab bar (mobile) */}
        {tabs.length > 1 && (
          <nav
            className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--tv-border)] bg-[var(--tv-canvas)]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
            aria-label="Admin"
          >
            <div className="grid" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
              {tabs.map((t) => {
                const on = t.id === tab && !account;
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => select(t.id)}
                    aria-current={on ? "page" : undefined}
                    className={`relative flex min-h-[58px] flex-col items-center justify-center gap-1 text-[11px] ${
                      on ? "text-[var(--tv-ink)]" : "text-[var(--tv-ink-faint)]"
                    }`}
                  >
                    {on && <span className="absolute inset-x-4 top-0 h-px bg-[var(--tv-ink)]" />}
                    <Icon className="h-[18px] w-[18px]" strokeWidth={on ? 1.9 : 1.5} />
                    {t.short}
                    {badge(t.id) > 0 && (
                      <span className="tv-num absolute right-[calc(50%-20px)] top-2 rounded-full bg-[var(--tv-terracotta)] px-1 text-[10px] leading-[15px] text-white">
                        {badge(t.id)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </div>

      {/* Toast */}
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex justify-center px-5 transition-all duration-300 md:bottom-8 ${
          toast ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
        }`}
      >
        {toast && <span className="rounded-full bg-[var(--tv-ink)] px-5 py-3 text-[14px] text-[var(--tv-canvas)] shadow-[0_10px_30px_rgba(22,26,24,0.18)]">{toast}</span>}
      </div>
    </div>
  );
}

function Overview({ data }: { data: OverviewData }) {
  const waiting = data.bookings.filter((b) => b.status === "waiting_verification").length;
  const pending = data.bookings.filter((b) => b.status === "pending_payment").length;
  const confirmed = data.bookings.filter((b) => b.status === "dp_confirmed" || b.status === "paid").length;
  const items: [string, string, boolean][] = [
    ["Perlu verifikasi", String(waiting), waiting > 0],
    ["Menunggu bayar", String(pending), false],
    ["Trip terkonfirmasi", String(confirmed), false],
  ];
  if (data.finance) items.push(["Profit bersih", formatIDR(data.finance.net_profit), false]);

  return (
    <dl className="mb-12 grid grid-cols-2 overflow-hidden rounded-[var(--tv-radius)] bg-[var(--tv-surface)] ring-1 ring-[var(--tv-border)] lg:grid-cols-4">
      {items.map(([k, v, hot], i) => (
        <div
          key={k}
          className={`px-4 py-4 md:px-5 ${i % 2 === 1 ? "border-l border-[var(--tv-border)]" : ""} ${i >= 2 ? "border-t border-[var(--tv-border)] lg:border-t-0" : ""} ${
            i === 2 ? "lg:border-l" : ""
          }`}
        >
          <dt className="text-[12px] text-[var(--tv-ink-muted)]">{k}</dt>
          <dd className={`tv-num mt-1 text-[20px] font-medium tracking-[-0.01em] md:text-[24px] ${hot ? "text-[var(--tv-terracotta)]" : "text-[var(--tv-ink)]"}`}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Guests cannot pay or reach the team until these are filled in. */
function SetupNotice({ settings, onOpen }: { settings: SiteSettings; onOpen: () => void }) {
  const missing = [
    !settings.bank_account_number && "nomor rekening",
    !settings.wa_admin_number && "nomor WhatsApp admin",
    !settings.meeting_point_maps_url && "link Google Maps titik kumpul",
  ].filter(Boolean);
  if (!missing.length) return null;
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-[var(--tv-radius)] bg-[#F6E9DF] px-4 py-3">
      <p className="text-[14px] text-[var(--tv-ink)]">Belum diisi: {missing.join(", ")}.</p>
      <button type="button" onClick={onOpen} className="tv-btn tv-btn-primary tv-btn-sm">
        Isi sekarang
      </button>
    </div>
  );
}
